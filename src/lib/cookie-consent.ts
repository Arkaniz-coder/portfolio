// Le garde-fou de la mesure d'audience (analytics-gate.ts) lit ce choix et écoute ces événements.
const COOKIE_KEY = "cookie_consent";
const COOKIE_EXPIRY_DAYS = 365;

export type CookieChoice = "accepted" | "refused" | null;

/** Choix enregistré du visiteur, ou null s'il n'a pas encore répondu. */
export function getCookieConsent(): CookieChoice {
  try {
    const raw = localStorage.getItem(COOKIE_KEY);
    if (raw === "accepted" || raw === "refused") return raw;
  } catch {
    /* stockage local indisponible (navigation privée stricte, par exemple) */
  }
  return null;
}

/** Enregistre le choix du visiteur. */
export function saveCookieConsent(choice: "accepted" | "refused") {
  try {
    localStorage.setItem(COOKIE_KEY, choice);
    // Le choix est aussi copié dans le cookie « cookie_consent », décrit dans la politique de confidentialité.
    // Le site, lui, ne lit que le stockage local.
    const expires = new Date(
      Date.now() + COOKIE_EXPIRY_DAYS * 24 * 60 * 60 * 1000
    ).toUTCString();
    document.cookie = `${COOKIE_KEY}=${choice}; expires=${expires}; path=/; SameSite=Lax`;
  } catch {
    /* stockage indisponible : le bandeau reviendra à la prochaine visite */
  }
}

/** Annonce le choix au reste du site (mesure d'audience). */
export function dispatchConsentEvent(choice: "accepted" | "refused") {
  window.dispatchEvent(
    new CustomEvent("cookie-consent-change", { detail: choice })
  );
}

/** Efface le choix et fait réapparaître le bandeau (lien « Gérer les cookies »). */
export function resetCookieConsent() {
  try {
    localStorage.removeItem(COOKIE_KEY);
    document.cookie = `${COOKIE_KEY}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
  } catch {
    /* stockage indisponible : rien à effacer */
  }
  window.dispatchEvent(new CustomEvent("cookie-consent-reset"));
}
