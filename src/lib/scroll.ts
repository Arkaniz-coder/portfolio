/**
 * Remonte tout en haut de la page, sans défilement doux.
 * « instant » est écrit en toutes lettres : sans lui, le navigateur appliquerait le défilement doux des pages
 * intérieures. Certains navigateurs anciens ne connaissent pas ce mot et refusent l'appel : on remonte alors
 * avec la forme simple, plutôt que de laisser l'erreur interrompre l'affichage de la page.
 */
export function jumpToTop() {
  try {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  } catch {
    window.scrollTo(0, 0);
  }
}
