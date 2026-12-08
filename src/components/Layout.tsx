import { Outlet, useLocation } from "react-router-dom";
import Header from "./Header";
import GrainOverlay from "./GrainOverlay";
import Footer from "./Footer";
import ScrollProgress from "./ScrollProgress";
import ContactPopup from "./ContactPopup";
import { useEffect, useState, useRef } from "react";

/* Cadre des pages intérieures (portfolio, FAQ, pages légales). L'accueil a sa propre mise en page.
   Le curseur, le bandeau cookies et le code Konami sont posés une fois pour tout le site, dans App.
   Le pied de page, la barre de lecture et la fenêtre de contact arrivent avec le site, pas dans des fichiers
   à part : une page intérieure ne dépend ainsi que d'un seul fichier, le sien. */
const Layout = () => {
  const location = useLocation();
  const [contactOpen, setContactOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  // Chaque nouvelle page s'ouvre en haut.
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [location.pathname]);

  // Apparition du contenu à chaque changement de page.
  useEffect(() => {
    const el = mainRef.current;
    if (!el) return;
    el.style.animation = "none";
    void el.offsetHeight; // fait repartir l'animation de zéro
    el.style.animation = "page-enter 0.4s cubic-bezier(0.25, 0.1, 0.25, 1) forwards";
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <GrainOverlay />
      <ScrollProgress />
      <Header />
      {/* overflow-x-clip : un bloc qui attend son apparition, décalé sur le côté, ne doit pas élargir la page sur mobile. */}
      <main
        ref={mainRef}
        key={location.pathname}
        className="overflow-x-clip"
        style={{ animation: "page-enter 0.4s cubic-bezier(0.25, 0.1, 0.25, 1) forwards" }}
      >
        <Outlet />
      </main>
      <Footer />

      {/* Bouton de contact, toujours à portée de main */}
      <div
        className="fixed bottom-6 right-6 z-50"
        style={{ animation: "contact-pop-in 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 1s both" }}
      >
        <button
          onClick={() => setContactOpen(!contactOpen)}
          className="flex items-center gap-2 bg-primary text-primary-foreground px-5 py-3 rounded-full font-mono shadow-[0_4px_20px_rgba(0,0,0,0.5)] hover:scale-105 transition-transform duration-300 text-sm font-semibold tracking-wider uppercase"
          aria-label="Contact"
        >
          {contactOpen ? (
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
          ) : (
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/></svg>
          )}
          <span className="hidden sm:inline">Contact</span>
        </button>
      </div>

      {/* Fenêtre de contact */}
      {contactOpen && <ContactPopup onClose={() => setContactOpen(false)} />}
    </div>
  );
};

export default Layout;
