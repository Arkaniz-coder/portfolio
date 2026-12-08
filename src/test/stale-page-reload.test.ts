import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { orReloadOnce } from "@/lib/stale-page-reload";

const page = { default: "contenu de la page" };
const missingFile = () => Promise.reject(new Error("fichier introuvable"));
// Le site répond-il ? « online » : oui (le fichier manque parce que le site a changé) ; « offline » : la connexion est tombée.
const online = () => Promise.resolve(true);
const offline = () => Promise.resolve(false);

// Où en est une promesse, une fois les tâches en cours terminées.
const stateOf = async (promise: Promise<unknown>) => {
  let state = "en attente";
  promise.then(
    () => {
      state = "tenue";
    },
    () => {
      state = "rompue";
    },
  );
  for (let i = 0; i < 5; i++) await Promise.resolve();
  return state;
};

// Un chargement de page : le script du site repart de zéro. Seule la mémoire de session du navigateur
// passe d'un chargement au suivant.
const loadPage = async (): Promise<typeof orReloadOnce> => {
  vi.resetModules();
  return (await import("@/lib/stale-page-reload")).orReloadOnce;
};

describe("fichier de page introuvable après une mise à jour du site", () => {
  let guard: typeof orReloadOnce;
  let reloads = 0;
  const reload = () => {
    reloads += 1;
  };

  beforeEach(async () => {
    vi.useFakeTimers();
    sessionStorage.clear();
    reloads = 0;
    guard = await loadPage();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("rend la page quand son fichier se charge, sans rien recharger", async () => {
    await expect(guard(() => Promise.resolve(page), reload, online)()).resolves.toBe(page);
    expect(reloads).toBe(0);
  });

  it("recharge le site quand le fichier manque, et n'affiche rien d'autre en attendant", async () => {
    expect(await stateOf(guard(missingFile, reload, online)())).toBe("en attente");
    expect(reloads).toBe(1);
  });

  it("recharge une seule fois quand plusieurs fichiers manquent en même temps, sans afficher d'erreur en attendant", async () => {
    const loadings = [guard(missingFile, reload, online)(), guard(missingFile, reload, online)(), guard(missingFile, reload, online)()];
    expect(await Promise.all(loadings.map(stateOf))).toEqual(["en attente", "en attente", "en attente"]);
    expect(reloads).toBe(1);
  });

  it("ne recharge pas en boucle : si le fichier manque encore une fois le site rechargé, l'erreur est rendue", async () => {
    await stateOf(guard(missingFile, reload, online)());
    vi.advanceTimersByTime(5_000);
    const afterReload = await loadPage();
    await expect(afterReload(missingFile, reload, online)()).rejects.toThrow("fichier introuvable");
    expect(reloads).toBe(1);
  });

  it("recharge de nouveau quand la panne revient bien plus tard", async () => {
    await stateOf(guard(missingFile, reload, online)());
    vi.advanceTimersByTime(10 * 60_000);
    const afterReload = await loadPage();
    await stateOf(afterReload(missingFile, reload, online)());
    expect(reloads).toBe(2);
  });

  it("ne recharge pas si le navigateur ne peut rien mémoriser, faute de pouvoir éviter une boucle", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("mémoire de session indisponible");
    });
    await expect(guard(missingFile, reload, online)()).rejects.toThrow("fichier introuvable");
    expect(reloads).toBe(0);
  });

  it("ne recharge pas sans connexion : l'erreur est rendue, et le message du site s'affiche au lieu de la page d'erreur du navigateur", async () => {
    await expect(guard(missingFile, reload, offline)()).rejects.toThrow("fichier introuvable");
    expect(reloads).toBe(0);
  });

  it("garde le rechargement en réserve tant que la connexion manque : il a lieu dès qu'elle revient", async () => {
    await expect(guard(missingFile, reload, offline)()).rejects.toThrow("fichier introuvable");
    expect(await stateOf(guard(missingFile, reload, online)())).toBe("en attente");
    expect(reloads).toBe(1);
  });

  it("n'interroge le site qu'une fois quand plusieurs fichiers manquent en même temps", async () => {
    let questions = 0;
    const asked = () => {
      questions += 1;
      return Promise.resolve(true);
    };
    await Promise.all([guard(missingFile, reload, asked)(), guard(missingFile, reload, asked)(), guard(missingFile, reload, asked)()].map(stateOf));
    expect(questions).toBe(1);
    expect(reloads).toBe(1);
  });

  it("demande au site lui-même s'il répond : une réponse, même d'erreur, suffit pour recharger", async () => {
    const fetched = vi.fn(() => Promise.resolve(new Response(null, { status: 404 })));
    vi.stubGlobal("fetch", fetched);
    expect(await stateOf(guard(missingFile, reload)())).toBe("en attente");
    expect(fetched).toHaveBeenCalledWith(window.location.href, expect.objectContaining({ method: "HEAD", cache: "no-store" }));
    await vi.waitFor(() => expect(reloads).toBe(1));
    vi.unstubAllGlobals();
  });

  it("tient le site pour injoignable quand la demande n'aboutit pas", async () => {
    vi.stubGlobal("fetch", vi.fn(() => Promise.reject(new TypeError("Failed to fetch"))));
    await expect(guard(missingFile, reload)()).rejects.toThrow("fichier introuvable");
    expect(reloads).toBe(0);
    vi.unstubAllGlobals();
  });
});
