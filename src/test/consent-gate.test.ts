import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { installAnalyticsGate } from "@/lib/analytics-gate";

const GTM_SCRIPT = 'script[src^="https://www.googletagmanager.com/gtm.js"]';
const root = process.cwd();

type TaggedWindow = Window & {
  dataLayer?: unknown[];
  google_tag_manager?: Record<string, unknown>;
} & Record<string, unknown>;
const win = window as unknown as TaggedWindow;

const injectedScripts = () =>
  Array.from(document.head.querySelectorAll<HTMLScriptElement>(GTM_SCRIPT)).map((script) => script.src);

const cookieNames = () =>
  document.cookie
    .split(";")
    .map((cookie) => cookie.split("=")[0].trim())
    .filter(Boolean)
    .sort();

// La page a fini de charger, puis le délai d'attente du garde-fou s'écoule.
const finishPageLoad = () => {
  window.dispatchEvent(new Event("load"));
  vi.advanceTimersByTime(2100);
};

const choose = (choice: "accepted" | "refused") =>
  window.dispatchEvent(new CustomEvent("cookie-consent-change", { detail: choice }));

describe("chargement de Google Tag Manager selon le consentement", () => {
  let uninstall: () => void = () => {};

  // Simule une page encore en cours de chargement, puis installe le garde-fou.
  const install = (consent: string | null = null) => {
    if (consent) localStorage.setItem("cookie_consent", consent);
    vi.spyOn(document, "readyState", "get").mockReturnValue("loading");
    uninstall = installAnalyticsGate();
  };

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
  });

  afterEach(() => {
    uninstall();
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.head.querySelectorAll(GTM_SCRIPT).forEach((script) => script.remove());
    cookieNames().forEach((name) => {
      document.cookie = name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
    });
    delete win.dataLayer;
    delete win.google_tag_manager;
    delete win["ga-disable-G-TEST"];
  });

  it("ne charge rien tant que le visiteur n'a pas choisi", () => {
    install(null);
    finishPageLoad();
    expect(injectedScripts()).toEqual([]);
  });

  it("ne charge rien après un refus", () => {
    install("refused");
    finishPageLoad();
    expect(injectedScripts()).toEqual([]);
  });

  it("charge GTM une seule fois après une acceptation enregistrée", () => {
    install("accepted");
    finishPageLoad();
    expect(injectedScripts()).toEqual(["https://www.googletagmanager.com/gtm.js?id=GTM-N3WTXSRG"]);
  });

  it("attend la fin du chargement de la page avant de charger GTM", () => {
    install("accepted");
    vi.advanceTimersByTime(5000);
    expect(injectedScripts()).toEqual([]);
  });

  it("fonctionne aussi quand la page est déjà chargée à l'installation", () => {
    localStorage.setItem("cookie_consent", "accepted");
    vi.spyOn(document, "readyState", "get").mockReturnValue("complete");
    uninstall = installAnalyticsGate();
    vi.advanceTimersByTime(2100);
    expect(injectedScripts()).toHaveLength(1);
  });

  it("charge GTM dès le clic sur « Accepter », sans doublon", () => {
    install(null);
    finishPageLoad();
    choose("accepted");
    choose("accepted");
    expect(injectedScripts()).toHaveLength(1);
  });

  it("ne charge rien au clic sur « Refuser »", () => {
    install(null);
    finishPageLoad();
    choose("refused");
    expect(injectedScripts()).toEqual([]);
  });

  it("supprime uniquement les cookies analytiques quand le visiteur refuse", () => {
    ["_ga=1", "_ga_ABC123=2", "_gid=3", "cookie_consent=accepted", "autre=4"].forEach((cookie) => {
      document.cookie = cookie + "; path=/";
    });
    install("accepted");
    finishPageLoad();
    choose("refused");
    expect(cookieNames()).toEqual(["autre", "cookie_consent"]);
  });

  it("coupe la mesure déjà chargée quand le visiteur retire son accord, et la rétablit s'il accepte de nouveau", () => {
    install("accepted");
    finishPageLoad();
    win.google_tag_manager = { "GTM-N3WTXSRG": {}, "G-TEST": {} };

    choose("refused");
    expect(win["ga-disable-G-TEST"]).toBe(true);

    choose("accepted");
    expect(win["ga-disable-G-TEST"]).toBe(false);
    expect(injectedScripts()).toHaveLength(1);
  });

  it("ne plante pas si le stockage local est indisponible", () => {
    install("accepted");
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("localStorage indisponible");
    });
    expect(() => finishPageLoad()).not.toThrow();
    expect(injectedScripts()).toEqual([]);
  });
});

describe("page d'entrée : aucun script en ligne", () => {
  const html = readFileSync(resolve(root, "index.html"), "utf8");

  it("ne contient ni script ni style en ligne, que la protection du site refuserait", () => {
    const scripts = html.match(/<script\b[^>]*>/g) ?? [];
    expect(scripts.length).toBeGreaterThan(0);
    scripts.forEach((tag) => expect(tag).toMatch(/\ssrc=/));
    expect(html).not.toMatch(/<style\b/);
    expect(html).not.toMatch(/\sstyle=/);
    expect(html).not.toMatch(/\son[a-z]+=/);
  });

  it("ne charge pas GTM directement : seul le garde-fou le fait, après accord", () => {
    expect(html).not.toMatch(/googletagmanager/);
    expect(readFileSync(resolve(root, "src/lib/analytics-gate.ts"), "utf8").match(/googletagmanager\.com\/gtm\.js/g)).toHaveLength(1);
    expect(readFileSync(resolve(root, "src/main.tsx"), "utf8")).toMatch(/installAnalyticsGate\(\)/);
  });
});
