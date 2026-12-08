import { MessageCircle, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import AnimateOnScroll from "./AnimateOnScroll";
import EasterEggToast from "@/components/EasterEggToast";
import { useClickCount, useEasterEgg } from "@/hooks/use-easter-egg";
import { resetCookieConsent } from "@/lib/cookie-consent";

const navigation = [
  { label: "Accueil", to: "/" },
  { label: "Portfolio", to: "/portfolio" },
  { label: "FAQ", to: "/faq" },
];

const legal = [
  { label: "Mentions légales", to: "/mentions-legales" },
  { label: "CGV", to: "/cgv" },
  { label: "Confidentialité", to: "/confidentialite" },
];

/* Pied des pages intérieures : un appel à écrire, puis les liens du site. */
const Footer = () => {
  // Easter egg 3/5 : cinq clics sur le point du copyright.
  const dotEgg = useEasterEgg();
  const handleDotClick = useClickCount(5, dotEgg.trigger);

  return (
    <>
      {/* Appel à écrire, avant le pied de page */}
      <section className="py-16 sm:py-28 px-4 border-t border-border halo">
        <div className="container max-w-4xl text-center">
          <AnimateOnScroll>
            <p className="label-mono mb-4 sm:mb-6 text-center">Prêt à démarrer ?</p>
            <h2 className="text-2xl sm:text-4xl md:text-6xl font-bold mb-4 sm:mb-6">
              Donnons vie à{" "}
              <span className="inline-block text-primary">votre vision</span>
            </h2>
            <p className="text-muted-foreground mb-8 sm:mb-10 max-w-xl mx-auto text-sm sm:text-lg">
              Décrivez votre projet en quelques minutes. Je vous réponds sous 24h avec une estimation personnalisée.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 justify-center">
              <Button
                asChild
                size="lg"
                className="w-full sm:w-auto px-6 sm:px-10 py-5 sm:py-6 tracking-[0.15em] uppercase text-xs sm:text-sm font-semibold rounded-xl hover:scale-[1.02] transition-all duration-300"
              >
                <a href="https://wa.me/33744882821" target="_blank" rel="noopener noreferrer" className="flex items-center justify-center gap-2">
                  Démarrer mon projet
                  <ArrowRight className="w-4 h-4" />
                </a>
              </Button>
              <Button
                asChild
                variant="outline"
                size="lg"
                className="w-full sm:w-auto border-foreground/25 bg-transparent hover:border-primary/60 hover:bg-transparent hover:text-primary px-6 sm:px-10 py-5 sm:py-6 tracking-[0.15em] uppercase text-xs sm:text-sm font-semibold rounded-xl hover:scale-[1.02] transition-all duration-300"
              >
                <Link to="/faq">Questions fréquentes</Link>
              </Button>
            </div>
          </AnimateOnScroll>
        </div>
      </section>

      {/* Pied de page */}
      <footer className="py-12 sm:py-16 px-4 border-t border-border bg-background">
        <div className="container max-w-6xl">
          <div className="grid grid-cols-2 md:grid-cols-3 gap-8 sm:gap-12 mb-8 sm:mb-12">
            {/* Marque : toute la largeur sur mobile */}
            <div className="col-span-2 md:col-span-1">
              <Link
                to="/"
                className="inline-block mb-4 font-mono text-[1.45rem] font-bold uppercase leading-none tracking-[-0.045em] transition-colors hover:text-primary"
              >
                Arkaniz
              </Link>
              <p className="text-sm text-muted-foreground">
                Développeur web freelance. Création et refonte de sites vitrines et de landing pages sur mesure.
              </p>
            </div>

            {/* Navigation */}
            <div>
              <p className="label-mono mb-4 text-[10px] sm:text-xs">Navigation</p>
              <ul className="space-y-2">
                {navigation.map((item) => (
                  <li key={item.label}>
                    <Link
                      to={item.to}
                      className="text-sm text-muted-foreground hover:text-primary transition-colors duration-300"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Contact */}
            <div>
              <p className="label-mono mb-4 text-[10px] sm:text-xs">Contact</p>
              <ul className="space-y-3">
                <li>
                  <a
                    href="https://wa.me/33744882821"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 text-sm text-muted-foreground hover:text-primary transition-colors duration-300 group"
                  >
                    <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center group-hover:bg-primary/20 transition-colors duration-300 shrink-0">
                      <MessageCircle className="w-4 h-4 text-primary" />
                    </div>
                    WhatsApp
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Bas de page */}
          <div className="pt-6 sm:pt-8 border-t border-border flex flex-col md:flex-row justify-between items-center gap-4 font-mono uppercase tracking-[0.04em]">
            <p className="text-xs text-muted-foreground cursor-default">
              © 2026 <span className="hover:text-primary transition-colors duration-300">Arkaniz</span><span onClick={handleDotClick} className="cursor-pointer select-none hover:text-primary transition-colors duration-300">.</span> Tous droits réservés.
            </p>
            <div className="flex flex-wrap justify-center gap-4 sm:gap-6">
              {legal.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  className="text-xs text-muted-foreground hover:text-primary transition-colors duration-300"
                >
                  {item.label}
                </Link>
              ))}
              <button
                onClick={resetCookieConsent}
                className="text-xs uppercase tracking-[0.04em] text-muted-foreground hover:text-primary transition-colors duration-300"
              >
                Gérer les cookies
              </button>
            </div>
          </div>
        </div>
      </footer>

      <EasterEggToast
        show={dotEgg.show}
        emoji="🔥"
        eggNumber="3/5"
        message="Bien joué ! Tu chauffes, encore 2 à trouver..."
        onClose={dotEgg.close}
      />
    </>
  );
};

export default Footer;
