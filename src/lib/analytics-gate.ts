import { getCookieConsent } from "./cookie-consent";

// Mesure d'audience : Google Tag Manager n'est chargé que si le visiteur a accepté les cookies analytiques.
// C'est le seul endroit du site qui charge un script tiers.
const GTM_ID = "GTM-N3WTXSRG";
const GTM_URL = "https://www.googletagmanager.com/gtm.js?id=" + GTM_ID;
const ANALYTICS_COOKIE = /^(_ga|_gid|_gat)/;
const LOAD_DELAY_MS = 2000;

type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  google_tag_manager?: Record<string, unknown>;
} & Record<string, unknown>;

/**
 * Installe le garde-fou. À appeler une seule fois, au démarrage du site.
 * Renvoie une fonction qui retire les écouteurs (utile aux tests).
 */
export function installAnalyticsGate(): () => void {
  const win = window as unknown as AnalyticsWindow;
  let loaded = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  // Une fois le conteneur chargé, on ne peut plus le retirer de la page : ce drapeau, lu par Google Analytics
  // avant chaque envoi, coupe la mesure pour le reste de la visite quand le visiteur retire son accord.
  const setMeasurementDisabled = (disabled: boolean) => {
    Object.keys(win.google_tag_manager ?? {})
      .filter((id) => id.startsWith("G-"))
      .forEach((id) => {
        win["ga-disable-" + id] = disabled;
      });
  };

  const loadGTM = () => {
    if (loaded) {
      setMeasurementDisabled(false);
      return;
    }
    loaded = true;
    win.dataLayer = win.dataLayer || [];
    win.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
    const script = document.createElement("script");
    script.async = true;
    script.src = GTM_URL;
    document.head.appendChild(script);
  };

  const clearAnalyticsCookies = () => {
    const host = location.hostname;
    const domains = ["", host, "." + host, "." + host.split(".").slice(-2).join(".")];
    document.cookie.split(";").forEach((cookie) => {
      const name = cookie.split("=")[0].trim();
      if (!ANALYTICS_COOKIE.test(name)) return;
      domains.forEach((domain) => {
        document.cookie =
          name + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + (domain ? "; domain=" + domain : "");
      });
    });
  };

  // Le conteneur attend la fin du chargement de la page, puis deux secondes : il ne retarde pas l'affichage.
  const afterPageLoad = () => {
    timer = setTimeout(() => {
      if (getCookieConsent() === "accepted") loadGTM();
    }, LOAD_DELAY_MS);
  };

  const onConsentChange = (event: Event) => {
    if ((event as CustomEvent).detail === "accepted") {
      loadGTM();
    } else {
      setMeasurementDisabled(true);
      clearAnalyticsCookies();
    }
  };

  if (document.readyState === "complete") afterPageLoad();
  else window.addEventListener("load", afterPageLoad, { once: true });
  window.addEventListener("cookie-consent-change", onConsentChange);

  return () => {
    clearTimeout(timer);
    window.removeEventListener("load", afterPageLoad);
    window.removeEventListener("cookie-consent-change", onConsentChange);
  };
}
