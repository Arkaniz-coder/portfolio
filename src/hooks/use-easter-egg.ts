import { useCallback, useRef, useState } from "react";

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
