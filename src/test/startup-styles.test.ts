import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { startSite } from "@/lib/stale-page-reload";

// Le site répond-il ? « online » : oui ; « offline » : la connexion est tombée.
const online = () => Promise.resolve(true);
const offline = () => Promise.resolve(false);

// Un chargement de page : le script du site repart de zéro, seule la mémoire de session passe d'un chargement à l'autre.
const loadPage = async (): Promise<typeof startSite> => {
  vi.resetModules();
  return (await import("@/lib/stale-page-reload")).startSite;
};

// La feuille de style du site définit les couleurs de la page : sa présence se lit sur la variable --background.
const withStylesheet = () => document.documentElement.style.setProperty("--background", "0 0% 6.3%");
const withoutStylesheet = () => document.documentElement.style.removeProperty("--background");

describe("feuille de style du site absente au démarrage", () => {
  let mounted = 0;
  let reloads = 0;
  const mount = () => {
    mounted += 1;
  };
  const reload = () => {
    reloads += 1;
  };

  beforeEach(() => {
    sessionStorage.clear();
    mounted = 0;
    reloads = 0;
  });

  afterEach(() => {
    withoutStylesheet();
  });

  it("affiche le site quand sa feuille de style est là, sans rien recharger", async () => {
    withStylesheet();
    await (await loadPage())(mount, reload, online);
    expect(mounted).toBe(1);
    expect(reloads).toBe(0);
  });

  it("sans feuille de style, n'affiche pas un site illisible et recharge une fois", async () => {
    withoutStylesheet();
    await (await loadPage())(mount, reload, online);
    expect(mounted).toBe(0);
    expect(reloads).toBe(1);
  });

  it("si elle manque encore après le rechargement, ne recharge pas en boucle : le message de secours reste", async () => {
    withoutStylesheet();
    await (await loadPage())(mount, reload, online);
    await (await loadPage())(mount, reload, online);
    expect(mounted).toBe(0);
    expect(reloads).toBe(1);
  });

  it("sans connexion, ne recharge pas : la page d'erreur du navigateur remplacerait le message", async () => {
    withoutStylesheet();
    await (await loadPage())(mount, reload, offline);
    expect(mounted).toBe(0);
    expect(reloads).toBe(0);
  });
});
