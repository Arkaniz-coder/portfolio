import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";

type AnimationType = "fadeUp" | "fadeDown" | "fadeLeft" | "fadeRight" | "scaleIn" | "blurIn";

// Un bloc apparaît dès que son bord supérieur est entré de 12 % dans la fenêtre, quelle que soit sa hauteur.
// (Exiger une part visible du bloc, comme « 20 % », peut ne jamais arriver pour un bloc plus haut que l'écran :
//  il resterait invisible.)
const REVEAL: IntersectionObserverInit = { threshold: 0, rootMargin: "0px 0px -12% 0px" };

const animationStyles: Record<AnimationType, { hidden: React.CSSProperties; visible: React.CSSProperties }> = {
  fadeUp: {
    hidden: { opacity: 0, transform: "translateY(40px)" },
    visible: { opacity: 1, transform: "translateY(0)" },
  },
  fadeDown: {
    hidden: { opacity: 0, transform: "translateY(-40px)" },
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
  blurIn: {
    hidden: { opacity: 0, filter: "blur(10px)" },
    visible: { opacity: 1, filter: "blur(0px)" },
  },
};

interface AnimateOnScrollProps {
  children: ReactNode;
  animation?: AnimationType;
  delay?: number;
  duration?: number;
  className?: string;
  once?: boolean;
}

const AnimateOnScroll = ({
  children,
  animation = "fadeUp",
  delay = 0,
  duration = 0.6,
  className = "",
  once = true,
}: AnimateOnScrollProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setIsVisible(false);
        }
      },
      REVEAL,
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [once]);

  const styles = animationStyles[animation];

  return (
    <div
      ref={ref}
      className={className}
      style={{
        ...(isVisible ? styles.visible : styles.hidden),
        transition: `opacity ${duration}s cubic-bezier(0.25, 0.1, 0.25, 1) ${delay}s, transform ${duration}s cubic-bezier(0.25, 0.1, 0.25, 1) ${delay}s, filter ${duration}s cubic-bezier(0.25, 0.1, 0.25, 1) ${delay}s`,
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

// Groupe d'éléments (StaggerItem) qui apparaissent une fois le groupe à l'écran.
export const StaggerContainer = ({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      REVEAL,
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Les éléments restent les enfants directs du groupe, apparus ou non : la grille ou l'espacement donnés par
  // « className » s'appliquent dès le départ, et rien ne se déplace dans la page au moment de l'apparition.
  return (
    <StaggerReady.Provider value={isVisible}>
      <div ref={ref} className={className}>
        {children}
      </div>
    </StaggerReady.Provider>
  );
};

// « index » retarde l'élément de 0,1 s par rang, pour une apparition en cascade.
export const StaggerItem = ({
  children,
  className = "",
  index = 0,
}: {
  children: ReactNode;
  className?: string;
  index?: number;
}) => {
  const ready = useContext(StaggerReady);

  return (
    <div
      className={className}
      style={{
        opacity: 0,
        transform: "translateY(30px)",
        // Le délai est écrit dans le raccourci : posé à part (animationDelay), il serait remis à zéro
        // au moment où « animation » change.
        animation: ready ? `fade-up 0.5s cubic-bezier(0.25, 0.1, 0.25, 1) ${index * 0.1}s forwards` : "none",
      }}
    >
      {children}
    </div>
  );
};
