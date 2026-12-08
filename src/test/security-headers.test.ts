// @vitest-environment node
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const file = readFileSync(resolve(root, "public/_headers"), "utf8");

// Lit le fichier Netlify : un chemin en début de ligne, puis ses en-têtes en retrait.
function parseHeaders(text: string) {
  const rules: Record<string, Record<string, string>> = {};
  let current = "";
  text.split(/\r?\n/).forEach((line) => {
    if (!line.trim() || line.trim().startsWith("#")) return;
    if (!/^\s/.test(line)) {
      current = line.trim();
      rules[current] = {};
      return;
    }
    const split = line.indexOf(":");
    rules[current][line.slice(0, split).trim().toLowerCase()] = line.slice(split + 1).trim();
  });
  return rules;
}

const rules = parseHeaders(file);
const everywhere = rules["/*"] ?? {};

// Découpe la politique en directives : { "script-src": ["'self'", …], … }
const csp = Object.fromEntries(
  (everywhere["content-security-policy"] ?? "")
    .split(";")
    .map((part) => part.trim().split(/\s+/))
    .filter((words) => words[0])
    .map(([name, ...values]) => [name, values]),
) as Record<string, string[]>;

describe("en-têtes de sécurité du site (public/_headers)", () => {
  it("n'autorise par défaut que les fichiers du site", () => {
    expect(csp["default-src"]).toEqual(["'self'"]);
    expect(csp["object-src"]).toEqual(["'none'"]);
    expect(csp["base-uri"]).toEqual(["'self'"]);
    expect(csp["form-action"]).toEqual(["'none'"]);
  });

  it("refuse tout script en ligne et toute évaluation de code", () => {
    expect(csp["script-src"]).not.toContain("'unsafe-inline'");
    expect(csp["script-src"]).not.toContain("'unsafe-eval'");
    expect(csp["script-src-attr"]).toEqual(["'none'"]);
  });

  it("n'accepte qu'un seul hôte tiers pour les scripts : la mesure d'audience", () => {
    const hosts = csp["script-src"].filter((value) => value.startsWith("http"));
    expect(hosts).toEqual(["https://www.googletagmanager.com"]);
  });

  it("refuse les styles en ligne", () => {
    expect(csp["style-src"]).toEqual(["'self'"]);
  });

  it("ne charge images, polices et vidéos que depuis le site", () => {
    expect(csp["img-src"]).not.toContain("https:");
    expect(csp["img-src"]).not.toContain("*");
    expect(csp["font-src"]).toEqual(["'self'"]);
    expect(csp["media-src"]).toEqual(["'self'"]);
  });

  it("n'utilise aucun joker global ni adresse non chiffrée", () => {
    Object.values(csp)
      .flat()
      .forEach((value) => {
        expect(value).not.toBe("*");
        expect(value).not.toMatch(/^http:/);
      });
    expect(csp).toHaveProperty("upgrade-insecure-requests");
  });

  it("interdit l'affichage du site dans une page tierce", () => {
    expect(csp["frame-ancestors"]).toEqual(["'none'"]);
    expect(everywhere["x-frame-options"]).toBe("DENY");
  });

  it("impose HTTPS pendant au moins un an, sous-domaines compris", () => {
    const hsts = everywhere["strict-transport-security"];
    expect(Number(hsts.match(/max-age=(\d+)/)?.[1])).toBeGreaterThanOrEqual(31536000);
    expect(hsts).toContain("includeSubDomains");
  });

  it("pose les autres protections du navigateur", () => {
    expect(everywhere["x-content-type-options"]).toBe("nosniff");
    expect(everywhere["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(everywhere["cross-origin-opener-policy"]).toBe("same-origin");
    expect(everywhere["cross-origin-resource-policy"]).toBe("same-origin");
    ["camera", "microphone", "geolocation", "payment", "usb"].forEach((feature) => {
      expect(everywhere["permissions-policy"]).toContain(feature + "=()");
    });
  });
});

// Ce qu'une adresse reçoit chez Netlify : les en-têtes de toutes les règles qui lui correspondent, additionnés.
function headersFor(allRules: Record<string, Record<string, string>>, address: string) {
  const received: Record<string, string[]> = {};
  Object.entries(allRules).forEach(([pattern, headers]) => {
    const applies = pattern.endsWith("*") ? address.startsWith(pattern.slice(0, -1)) : address === pattern;
    if (applies) Object.entries(headers).forEach(([name, value]) => (received[name] ??= []).push(value));
  });
  return received;
}

describe("chaque adresse du site reçoit toutes les protections", () => {
  const PROTECTIONS = [
    "content-security-policy",
    "strict-transport-security",
    "x-content-type-options",
    "x-frame-options",
    "referrer-policy",
    "permissions-policy",
    "cross-origin-opener-policy",
    "cross-origin-resource-policy",
  ];

  // Les pages du site, des adresses qui n'existent pas, et chaque sorte de fichier.
  const ADDRESSES = [
    "/",
    "/portfolio",
    "/faq",
    "/mentions-legales",
    "/cgv",
    "/confidentialite",
    "/adresse-inconnue",
    "/une/adresse/plus/loin",
    "/assets/index-abc123.js",
    "/fonts/sometype-mono-var.woff2",
    "/atelier/plongee.mp4",
    "/.well-known/security.txt",
    "/robots.txt",
  ];

  it.each(ADDRESSES)("%s", (address) => {
    const received = headersFor(rules, address);
    PROTECTIONS.forEach((name) => {
      // Une seule valeur : répété par une règle plus précise, l'en-tête arriverait en double
      // et le navigateur l'ignorerait ou le lirait de travers.
      expect(received[name] ?? [], `${name} sur ${address}`).toHaveLength(1);
    });
  });
});

describe("adresses sans fichier (public/_redirects)", () => {
  const redirects = readFileSync(resolve(root, "public/_redirects"), "utf8")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"))
    .map((line) => line.split(/\s+/));

  it("servent la page du site : une adresse inconnue reçoit donc les mêmes protections et la page « introuvable »", () => {
    expect(redirects).toContainEqual(["/*", "/index.html", "200"]);
  });

  it("ne renvoient jamais le visiteur vers un autre site", () => {
    redirects.forEach(([from, to]) => {
      expect(to, `destination de ${from}`).toMatch(/^\/(?!\/)/);
    });
  });
});

// Une adresse sans fichier reçoit la page du site à la place. Si une règle disait au navigateur de garder ce qu'il
// reçoit à cette adresse, il garderait cette mauvaise réponse sous le nom du fichier absent, et le vrai fichier
// ne lui parviendrait plus le jour où il existerait. Les fichiers de /assets y sont les plus exposés : ils changent
// de nom à chaque mise à jour du site, et un onglet resté ouvert en demande donc d'anciens.
describe("durée de garde par le navigateur (Cache-Control)", () => {
  const kept = Object.entries(rules)
    .filter(([, headers]) => "cache-control" in headers)
    .map(([pattern]) => pattern);

  it("n'est donnée qu'à des fichiers qui existent, nommés un par un", () => {
    expect(kept.length).toBeGreaterThan(0);
    kept.forEach((pattern) => {
      expect(pattern, "règle posée sur un dossier entier").not.toContain("*");
      expect(existsSync(resolve(root, "public" + pattern)), `fichier ${pattern}`).toBe(true);
    });
  });

  it.each(["/assets/PagePerdue-abc123.js", "/fonts/perdue.woff2", "/atelier/perdue.mp4", "/adresse-inconnue"])(
    "rien n'est gardé sous une adresse sans fichier : %s",
    (address) => {
      expect(headersFor(rules, address)["cache-control"]).toBeUndefined();
    },
  );
});

describe("contact de sécurité (security.txt)", () => {
  const path = resolve(root, "public/.well-known/security.txt");

  it("existe, donne un contact et n'est pas périmé", () => {
    expect(existsSync(path)).toBe(true);
    const text = readFileSync(path, "utf8");
    expect(text).toMatch(/^Contact: https:\/\//m);
    const expires = text.match(/^Expires: (.+)$/m)?.[1] ?? "";
    // Ce test échoue quand la date est dépassée : il suffit alors de la repousser d'un an.
    expect(new Date(expires).getTime()).toBeGreaterThan(Date.now());
  });
});
