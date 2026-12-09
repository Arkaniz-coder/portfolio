import gsap from "gsap";

/* Registre de ce qu'un module de l'accueil pose : écouteurs, minuteries, fonctions appelées à chaque image.
   Tout est noté pour être retiré d'un seul geste (end), quand on quitte la page. */
export function createScope() {
  const undo: Array<() => void> = [];
  const timers = new Set<number>();
  const scope = {
    over: false,
    add(fn: () => void) {
      undo.push(fn);
    },
    // E est le type d'événement attendu par le gestionnaire (MouseEvent, WheelEvent…).
    on<E extends Event>(target: EventTarget, type: string, handler: (event: E) => void, options?: AddEventListenerOptions) {
      const listener = handler as EventListener;
      target.addEventListener(type, listener, options);
      undo.push(() => target.removeEventListener(type, listener, options));
    },
    later(fn: () => void, ms: number) {
      const id = window.setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
    },
    tick(fn: gsap.TickerCallback) {
      gsap.ticker.add(fn);
      undo.push(() => gsap.ticker.remove(fn));
    },
    end() {
      scope.over = true;
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
      undo.reverse().forEach((fn) => fn());
      undo.length = 0;
    },
  };
  return scope;
}

export type Scope = ReturnType<typeof createScope>;
