import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

type AnimationType = "fadeUp" | "fadeLeft" | "fadeRight" | "scaleIn";

// Un bloc apparaît dès que son bord supérieur est entré de 12 % dans la fenêtre, quelle que soit sa hauteur.
// (Exiger une part visible du bloc, comme « 20 % », peut ne jamais arriver pour un bloc plus haut que l'écran :
//  il resterait invisible.)
const REVEAL: IntersectionObserverInit = { threshold: 0, rootMargin: "0px 0px -12% 0px" };

const EASE = "cubic-bezier(0.25, 0.1, 0.25, 1)";

const animationStyles: Record<AnimationType, { hidden: CSSProperties; visible: CSSProperties }> = {
  fadeUp: {
    hidden: { opacity: 0, transform: "translateY(40px)" },
    visible: { opacity: 1, transform: "translateY(0)" },
  },
  fadeLeft: {
    hidden: { opacity: 0, transform: "translateX(-40px)" },
    visible: { opacity: 1, transform: "translateX(0)" },
  },
  fadeRight: {
    hidden: { opacity: 0, transform: "translateX(40px)" },
    visible: { opacity: 1, transform: "translateX(0)" },
  },
  scaleIn: {
    hidden: { opacity: 0, transform: "scale(0.9)" },
    visible: { opacity: 1, transform: "scale(1)" },
  },
};

/** Vrai dès que l'élément est entré dans la fenêtre ; il le reste ensuite. */
function useRevealed() {
  const ref = useRef<HTMLDivElement>(null);
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      setRevealed(true);
      observer.disconnect();
    }, REVEAL);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, revealed] as const;
}

interface AnimateOnScrollProps {
  children: ReactNode;
  animation?: AnimationType;
  /** retard de l'apparition, en secondes */
  delay?: number;
}

const AnimateOnScroll = ({ children, animation = "fadeUp", delay = 0 }: AnimateOnScrollProps) => {
  const [ref, revealed] = useRevealed();
  const styles = animationStyles[animation];

  // « reveal » : à l'impression, le bloc sort même s'il n'est jamais passé à l'écran (src/index.css, partie 9).
  return (
    <div
      ref={ref}
      className="reveal"
      style={{
        ...(revealed ? styles.visible : styles.hidden),
        transition: `opacity 0.6s ${EASE} ${delay}s, transform 0.6s ${EASE} ${delay}s`,
        willChange: "opacity, transform",
      }}
    >
      {children}
    </div>
  );
};

export default AnimateOnScroll;

// Vrai dès que le groupe est à l'écran : ses éléments lancent alors leur apparition.
// (Un StaggerItem posé hors d'un groupe apparaît tout de suite.)
const StaggerReady = createContext(true);

// Groupe d'éléments (StaggerItem) qui apparaissent ensemble, une fois le groupe à l'écran.
export const StaggerContainer = ({ children, className = "" }: { children: ReactNode; className?: string }) => {
  const [ref, revealed] = useRevealed();

  // Les éléments restent les enfants directs du groupe, apparus ou non : la grille ou l'espacement donnés par
  // « className » s'appliquent dès le départ, et rien ne se déplace dans la page au moment de l'apparition.
  return (
    <StaggerReady.Provider value={revealed}>
      <div ref={ref} className={className}>
        {children}
      </div>
    </StaggerReady.Provider>
  );
};

export const StaggerItem = ({ children }: { children: ReactNode }) => {
  const ready = useContext(StaggerReady);

  return (
    <div
      className="reveal"
      style={{
        opacity: 0,
        transform: "translateY(30px)",
        animation: ready ? `fade-up 0.5s ${EASE} forwards` : "none",
      }}
    >
      {children}
    </div>
  );
};
