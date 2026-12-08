import { clamp } from "./math";

/* Carrousel des réalisations : une rangée d'affiches que l'on fait glisser, à la souris, au doigt,
   à la molette ou au clavier. L'affiche choisie revient au centre comme tirée par un ressort. */

interface CarouselOptions {
  /** affiche placée au centre à l'arrivée */
  initial: number;
  /** mouvement réduit : l'affiche choisie se place sans glissade */
  calm: boolean;
}

const ATTRACTION = 0.015; // force du rappel vers l'affiche choisie
const FRICTION = 0.25; // part de l'élan perdue à chaque image
const THRESHOLD = 10; // pixels parcourus avant qu'un appui devienne un glissement
const FRAME = 1000 / 60; // les réglages ci-dessus valent pour 60 images par seconde
const WHEEL_PAUSE = 500; // millisecondes entre deux affiches à la molette

export function startCarousel(el: HTMLElement, { initial, calm }: CarouselOptions): () => void {
  const slider = el.querySelector<HTMLElement>('[data-at="slider"]');
  const cells = slider ? (Array.from(slider.children) as HTMLElement[]) : [];
  if (!slider || !cells.length) return () => {};

  const undo: Array<() => void> = [];
  // E est le type d'événement attendu par le gestionnaire (PointerEvent, WheelEvent…).
  const on = <E extends Event>(target: EventTarget, type: string, handler: (event: E) => void, options?: AddEventListenerOptions) => {
    const listener = handler as EventListener;
    target.addEventListener(type, listener, options);
    undo.push(() => target.removeEventListener(type, listener, options));
  };

  let targets: number[] = []; // centre de chaque affiche, mesuré depuis le bord gauche de la rangée
  let width = 0; // largeur visible du carrousel
  let selected = clamp(initial, 0, cells.length - 1);
  let x = 0; // position de la rangée : l'affiche i est au centre quand x vaut −targets[i]
  let velocity = 0; // en pixels par image
  let frame = 0;
  let lastTime = 0;
  let resting = 0;

  // appui en cours (souris ou doigt)
  let pointer: { id: number; startX: number; startAt: number } | null = null;
  let dragging = false;
  let moved = false; // l'appui en cours, ou le dernier, a fait glisser la rangée
  let dragX = 0;
  let previousDragX: number | undefined;
  let dragMoveTime = 0;

  function measure() {
    width = el.clientWidth;
    targets = cells.map((cell) => cell.offsetLeft + cell.offsetWidth / 2);
  }

  /* Les affiches rétrécissent et pivotent en s'éloignant du centre : à une largeur d'écran, moitié de taille et 45°. */
  function render() {
    slider.style.transform = `translate3d(${(x + width / 2).toFixed(2)}px, 0, 0)`;
    const w = window.innerWidth;
    cells.forEach((cell, i) => {
      const d = clamp((targets[i] + x) / w, -1, 1);
      cell.style.transform = `scale(${(1 - 0.5 * Math.abs(d)).toFixed(4)}) perspective(${w}px) rotateY(${(45 * d).toFixed(3)}deg)`;
    });
  }

  function mark() {
    cells.forEach((cell, i) => cell.toggleAttribute("data-selected", i === selected));
  }

  function settle() {
    x = -targets[selected];
    velocity = 0;
    render();
  }

  function animate() {
    if (frame) return;
    lastTime = performance.now();
    resting = 0;
    frame = requestAnimationFrame(step);
  }

  function step(now: number) {
    frame = 0;
    // temps écoulé, compté en images à 60 par seconde : le mouvement est le même sur un écran plus rapide
    const elapsed = clamp((now - lastTime) / FRAME, 0.25, 6);
    lastTime = now;
    const before = x;

    if (pointer) {
      // sous le doigt, la rangée suit exactement ; on retient son élan pour le moment où on la lâche
      x = dragX;
      velocity = ((x - before) / elapsed) * (1 - FRICTION);
    } else {
      for (let left = elapsed; left > 0; left -= 1) {
        const part = Math.min(left, 1);
        velocity += (-targets[selected] - x) * ATTRACTION * part;
        x += velocity * part;
        velocity *= Math.pow(1 - FRICTION, part);
      }
    }
    render();

    // immobile depuis trois images : on s'arrête, calé au centre
    resting = !pointer && Math.round(x * 100) === Math.round(before * 100) ? resting + 1 : 0;
    if (resting > 2) {
      settle();
      return;
    }
    frame = requestAnimationFrame(step);
  }

  function select(index: number) {
    if (index < 0 || index >= cells.length) return;
    selected = index;
    mark();
    if (calm) settle();
    else animate();
  }

  /* Glissement */
  const nearest = (position: number) =>
    targets.reduce((best, target, i) => (Math.abs(position - target) < Math.abs(position - targets[best]) ? i : best), 0);

  // un geste vif, même court, fait passer à l'affiche voisine
  function boost() {
    if (previousDragX === undefined || performance.now() - dragMoveTime > 100) return 0;
    const distance = -dragX - targets[selected];
    const delta = previousDragX - dragX;
    if (distance > 0 && delta > 0) return 1;
    if (distance < 0 && delta < 0) return -1;
    return 0;
  }

  function onMove(event: PointerEvent) {
    if (!pointer || event.pointerId !== pointer.id) return;
    const move = event.pageX - pointer.startX;
    if (!dragging) {
      if (Math.abs(move) <= THRESHOLD) return;
      dragging = true;
      moved = true;
      pointer.startAt = x;
      el.setAttribute("data-dragging", "");
      animate();
    }
    previousDragX = dragX;
    let next = pointer.startAt + move;
    // au-delà de la première et de la dernière affiche, la rangée résiste : elle ne suit le geste qu'à moitié
    const firstBound = Math.max(-targets[0], pointer.startAt);
    if (next > firstBound) next = (next + firstBound) * 0.5;
    const lastBound = Math.min(-targets[targets.length - 1], pointer.startAt);
    if (next < lastBound) next = (next + lastBound) * 0.5;
    dragX = next;
    dragMoveTime = performance.now();
  }

  function release() {
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onUp);
    pointer = null;
    el.removeAttribute("data-dragging");
  }

  function onUp(event: PointerEvent) {
    if (!pointer || event.pointerId !== pointer.id) return;
    release();
    if (!dragging) return; // simple clic : c'est l'événement « click » qui le traite
    dragging = false;
    // là où la rangée s'arrêterait d'elle-même, on choisit l'affiche la plus proche
    let index = nearest(-(x + velocity / FRICTION));
    if (index === selected) index += boost();
    select(clamp(index, 0, cells.length - 1));
    animate();
  }

  on(el, "pointerdown", (event: PointerEvent) => {
    if (pointer || event.button !== 0) return;
    pointer = { id: event.pointerId, startX: event.pageX, startAt: x };
    dragging = false;
    moved = false;
    dragX = x; // une rangée en mouvement s'arrête sous le doigt
    previousDragX = undefined;
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  });
  undo.push(release);

  // le navigateur ne doit pas emporter l'image ou le lien pendant le glissement
  on(el, "dragstart", (event: DragEvent) => event.preventDefault());

  /* Clic : une affiche de côté passe au centre ; celle du centre ouvre son lien. Au clavier, le lien reste un lien. */
  on(el, "click", (event: MouseEvent) => {
    if (event.detail === 0) return;
    if (moved) {
      event.preventDefault(); // fin d'un glissement, pas un clic
      return;
    }
    const index = cells.indexOf((event.target as Element).closest<HTMLElement>(".cell"));
    if (index < 0 || index === selected) return;
    event.preventDefault();
    select(index);
  });

  /* Clavier : la touche Tab amène l'affiche du lien au centre ; les flèches passent d'une affiche à l'autre. */
  on(el, "focusin", (event: FocusEvent) => {
    if (pointer) return; // lien activé à la souris : le clic décide
    const box = el.parentElement;
    if (box) box.scrollLeft = 0; // le navigateur a pu décaler la section pour montrer le lien
    const index = cells.indexOf((event.target as Element).closest<HTMLElement>(".cell"));
    if (index > -1 && index !== selected) select(index);
  });
  on(el, "keydown", (event: KeyboardEvent) => {
    const direction = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    const next = cells[selected + direction];
    if (!direction || !next) return;
    event.preventDefault();
    next.focus({ preventScroll: true });
  });

  /* Molette : une affiche à la fois, toutes les 0,5 s au plus ; un cran reste en attente si la molette insiste. */
  const atEnd = (direction: number) => (direction > 0 && selected === cells.length - 1) || (direction < 0 && selected === 0);
  let switchedAt = 0;
  let queued = 0;
  let timer = 0;
  function move(direction: number) {
    switchedAt = performance.now();
    select(selected + direction);
  }
  on(
    el,
    "wheel",
    (event: WheelEvent) => {
      if (event.ctrlKey) return; // zoom de la page
      if (Math.abs(event.deltaY) < 2 || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
      const direction = Math.sign(event.deltaY);
      const busy = performance.now() - switchedAt < WHEEL_PAUSE;
      if (!busy && atEnd(direction)) return; // au bout du carrousel, la page reprend la main
      event.preventDefault();
      event.stopPropagation();
      if (!busy) {
        move(direction);
        return;
      }
      queued = direction;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const waiting = queued;
        queued = 0;
        if (waiting && !atEnd(waiting)) move(waiting);
      }, WHEEL_PAUSE - (performance.now() - switchedAt));
    },
    { passive: false },
  );
  undo.push(() => window.clearTimeout(timer));

  on(window, "resize", () => {
    measure();
    if (!pointer) settle();
  });

  measure();
  mark();
  settle();

  return () => {
    cancelAnimationFrame(frame);
    undo.forEach((fn) => fn());
    slider.style.transform = "";
    cells.forEach((cell) => {
      cell.style.transform = "";
      cell.removeAttribute("data-selected");
    });
  };
}
