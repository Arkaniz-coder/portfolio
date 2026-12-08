/* Petits outils de calcul partagés par le moteur, le carrousel et l'ordinateur 3D. */

/** Ramène une valeur entre deux bornes (0 et 1 par défaut). */
export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value));

/** Progression adoucie au départ et à l'arrivée, entre 0 et 1. */
export const smooth = (t: number) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};

/** Valeur intermédiaire entre a et b. */
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
