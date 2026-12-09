import { useEffect, useRef } from "react";

/* Barre d'avancement de la lecture. Sa largeur est écrite directement à chaque défilement,
   sans faire redessiner le composant par React. */
const ScrollProgress = () => {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (bar.current) bar.current.style.width = `${(window.scrollY / docHeight) * 100}%`;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return <div ref={bar} className="scroll-progress" />;
};

export default ScrollProgress;
