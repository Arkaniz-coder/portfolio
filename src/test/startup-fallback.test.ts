import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { WHATSAPP } from "@/atelier/content";

const root = process.cwd();
const page = new DOMParser().parseFromString(readFileSync(resolve(root, "index.html"), "utf8"), "text/html");
const styles = readFileSync(resolve(root, "src/index.css"), "utf8");

// Le message écrit en dur dans la page, là où le site s'affiche : le site, en démarrant, le remplace.
const fallback = page.querySelector("#root .secours");
const text = (fallback?.textContent ?? "").replace(/\s+/g, " ").trim();

describe("site qui ne démarre pas (JavaScript coupé, fichier introuvable, navigateur trop ancien)", () => {
  it("laisse un message lisible à la place d'une page vide", () => {
    expect(text).toContain("Arkaniz");
    expect(text.length).toBeGreaterThan(80);
  });

  it("donne un moyen d'écrire sans passer par le site, le même que sur le site", () => {
    expect(fallback?.querySelector("a")?.getAttribute("href")).toBe(WHATSAPP);
  });

  it("dit aux visiteurs sans JavaScript ce qui manque", () => {
    expect(page.querySelector("#root noscript")?.textContent).toMatch(/JavaScript/);
  });

  it("n'emploie ni style ni script en ligne, que la protection du site refuserait", () => {
    expect(page.querySelectorAll("[style], style, script:not([src])")).toHaveLength(0);
  });

  it("reste caché tant que le site peut encore démarrer, puis apparaît de lui-même", () => {
    const rule = /\.secours\s*\{([^}]*)\}/.exec(styles)?.[1] ?? "";
    expect(rule).toMatch(/visibility:\s*hidden/);
    expect(rule).toMatch(/animation:[^;]*\ds[^;]*forwards/);
  });
});
