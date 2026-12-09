import { useState, useEffect, useCallback } from "react";
import { Link } from "react-router-dom";
import { dispatchConsentEvent, getCookieConsent, saveCookieConsent } from "@/lib/cookie-consent";

const CookieConsent = () => {
  const [visible, setVisible] = useState(false);
  const [animateOut, setAnimateOut] = useState(false);

  useEffect(() => {
    const existing = getCookieConsent();
    if (!existing) {
      // Un court délai : le bandeau n'arrive pas en même temps que la page.
      const timer = setTimeout(() => setVisible(true), 1200);
      return () => clearTimeout(timer);
    }
  }, []);

  // « Gérer les cookies », dans le pied de page, fait réapparaître le bandeau.
  useEffect(() => {
    const handleReset = () => {
      setAnimateOut(false);
      setVisible(true);
    };
    window.addEventListener("cookie-consent-reset", handleReset);
    return () =>
      window.removeEventListener("cookie-consent-reset", handleReset);
  }, []);

  const handleChoice = useCallback((choice: "accepted" | "refused") => {
    saveCookieConsent(choice);
    dispatchConsentEvent(choice);
    setAnimateOut(true);
    setTimeout(() => setVisible(false), 400);
  }, []);

  if (!visible) return null;

  return (
    // Le conteneur prend toute la largeur pour l'animation, mais laisse passer les clics : seule la carte les reçoit.
    <div
      className={`pointer-events-none fixed bottom-0 left-0 right-0 z-[60] p-4 sm:p-6 font-mono transition-all duration-300 print:hidden ${
        animateOut
          ? "translate-y-full opacity-0"
          : "translate-y-0 opacity-100"
      }`}
      style={{
        animation: animateOut ? undefined : "cookie-slide-up 0.5s cubic-bezier(0.25, 0.1, 0.25, 1) forwards",
      }}
      role="dialog"
      aria-label="Bandeau de consentement aux cookies"
    >
      {/* Une carte étroite, calée à gauche : elle ne recouvre ni le texte de l'accueil ni le bouton de contact. */}
      <div className="pointer-events-auto glass w-full sm:max-w-md rounded-xl p-5 shadow-[0_8px_40px_rgba(0,0,0,0.5)]">
        <p className="text-xs font-bold uppercase tracking-[0.06em] text-foreground mb-2">
          Cookies & confidentialité
        </p>
        <p className="text-xs text-muted-foreground leading-relaxed mb-4">
          Ce site utilise des cookies essentiels au fonctionnement et, avec
          votre accord, des cookies analytiques pour mesurer l'audience.
          Vous pouvez accepter ou refuser les cookies non essentiels.{" "}
          <Link
            to="/confidentialite"
            className="text-primary hover:underline"
          >
            En savoir plus
          </Link>
        </p>

        {/* Deux boutons de même taille : refuser est aussi simple qu'accepter. */}
        <div className="flex gap-3">
          <button
            onClick={() => handleChoice("refused")}
            className="flex-1 px-4 py-2.5 rounded-lg text-xs font-semibold tracking-wider uppercase border border-foreground/30 text-foreground hover:border-foreground/70 transition-colors duration-300"
          >
            Refuser
          </button>
          <button
            onClick={() => handleChoice("accepted")}
            className="flex-1 px-4 py-2.5 rounded-lg text-xs font-semibold tracking-wider uppercase border border-primary bg-primary text-primary-foreground hover:bg-primary/90 transition-colors duration-300"
          >
            Accepter
          </button>
        </div>
      </div>
    </div>
  );
};

export default CookieConsent;
