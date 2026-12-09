import { useCallback, useRef, useState } from "react";

/** Messages des easter eggs annoncés par EasterEggToast. Le 3/5 existe sur l'accueil et au pied des autres pages. */
export const EGG_TOASTS = {
  logo: { emoji: "🏆", eggNumber: "1/5", message: "Tu es persistant, j'aime ça ! Continue à fouiller..." },
  face: { emoji: "🎯", eggNumber: "2/5", message: "T'as l'œil ! Il en reste 3, bonne chance." },
  dot: { emoji: "🔥", eggNumber: "3/5", message: "Bien joué ! Tu chauffes, encore 2 à trouver..." },
};

export const useEasterEgg = () => {
  const [show, setShow] = useState(false);

  // Fonctions stables : un composant qui les reçoit n'est pas redessiné pour rien.
  const trigger = useCallback(() => setShow(true), []);
  const close = useCallback(() => setShow(false), []);

  return { show, trigger, close };
};

/**
 * Gestionnaire de clic qui déclenche `action` au n-ième clic.
 * Avec `within`, le compteur repart de zéro si les clics ne s'enchaînent pas dans ce délai (en millisecondes).
 */
export const useClickCount = (times: number, action: () => void, within?: number) => {
  const count = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>();

  return useCallback(() => {
    count.current += 1;
    if (within) {
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        count.current = 0;
      }, within);
    }
    if (count.current >= times) {
      count.current = 0;
      action();
    }
  }, [times, action, within]);
};
