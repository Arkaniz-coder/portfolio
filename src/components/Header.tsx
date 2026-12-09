import { useState, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { WHATSAPP } from "@/lib/contact";

const navLinks = [
  { to: "/", label: "Accueil" },
  { to: "/portfolio", label: "Portfolio" },
  { to: "/faq", label: "FAQ" },
];

/* En-tête des pages intérieures. La marque est écrite comme sur l'accueil : le nom en capitales, dans la police du site. */
const Header = () => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isActive = (path: string) => {
    if (path === "/") return location.pathname === "/";
    return location.pathname.startsWith(path);
  };

  return (
    <header
      className={`fixed top-0 z-50 w-full font-mono transition-all duration-500 print:hidden ${
        scrolled
          ? "bg-background/70 backdrop-blur-2xl border-b border-border/60 shadow-[0_4px_30px_rgba(0,0,0,0.3)]"
          : "bg-transparent border-b border-transparent"
      }`}
    >
      <div className="container flex h-20 items-center justify-between">
        <Link to="/" className="flex items-center gap-5 transition-colors hover:text-primary" aria-label="Arkaniz, retour à l'accueil">
          <span className="text-[1.45rem] font-bold uppercase leading-none tracking-[-0.045em]">Arkaniz</span>
          <span className="hidden sm:block border-l border-foreground/20 pl-5 text-[0.6rem] uppercase leading-[1.35] tracking-[0.04em] text-foreground">
            Développeur web
            <br />
            freelance
          </span>
        </Link>

        {/* Navigation sur ordinateur */}
        <nav className="hidden md:flex items-center gap-10">
          {navLinks.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              className="relative text-xs font-medium tracking-[0.15em] uppercase transition-colors group py-2"
            >
              <span
                className={
                  isActive(link.to)
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }
              >
                {link.label}
              </span>
              {isActive(link.to) && (
                <span
                  className="absolute bottom-0 left-0 right-0 h-[2px] bg-primary"
                  style={{ animation: "nav-indicator-in 0.3s ease forwards", transformOrigin: "left" }}
                />
              )}
              {/* Soulignement au survol des autres liens */}
              {!isActive(link.to) && (
                <span className="absolute bottom-0 left-0 right-0 h-[1px] bg-primary/0 group-hover:bg-primary/40 transition-all duration-300 scale-x-0 group-hover:scale-x-100 origin-left" />
              )}
            </Link>
          ))}

          <Button asChild className="text-xs tracking-[0.15em] uppercase rounded-lg hover:scale-[1.02] transition-all duration-300 px-6">
            <a href={WHATSAPP} target="_blank" rel="noopener noreferrer">Contact</a>
          </Button>
        </nav>

        {/* Bouton du menu sur mobile */}
        <button
          className="md:hidden text-foreground p-2"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label={isMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
          aria-expanded={isMenuOpen}
        >
          {isMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Navigation sur mobile */}
      {isMenuOpen && (
        <nav
          className="md:hidden border-t border-border/60 glass overflow-hidden"
          style={{ animation: "mobile-menu-open 0.3s cubic-bezier(0.25, 0.1, 0.25, 1) forwards" }}
        >
          <div className="p-6 space-y-4">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className={`block text-sm font-medium tracking-[0.15em] uppercase transition-colors py-3 border-l-2 pl-4 ${
                  isActive(link.to)
                    ? "text-primary border-primary"
                    : "text-muted-foreground hover:text-foreground border-transparent"
                }`}
                onClick={() => setIsMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <Button asChild className="w-full tracking-[0.15em] uppercase rounded-lg py-6">
              <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" onClick={() => setIsMenuOpen(false)}>
                Contact
              </a>
            </Button>
          </div>
        </nav>
      )}
    </header>
  );
};

export default Header;
