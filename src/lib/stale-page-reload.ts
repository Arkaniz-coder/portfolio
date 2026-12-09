// Chaque page a son propre fichier, dont le nom change à chaque mise à jour du site. Un onglet ouvert avant
// la mise à jour demande donc un fichier qui n'existe plus, et la page resterait vide.
// On recharge alors le site une fois : le visiteur reçoit la nouvelle version, à l'adresse qu'il demandait.
// Même remède quand la feuille de style manque au démarrage (startSite).
const LAST_RELOAD_KEY = "page_rechargee_le";
// Pas plus d'un rechargement automatique par minute : si le fichier manque encore juste après,
// l'erreur suit son cours (un message s'affiche) au lieu de recharger sans fin.
const QUIET_PERIOD_MS = 60_000;

// Vrai si un rechargement automatique est permis maintenant ; il est alors noté, pour ne pas recommencer aussitôt.
function claimReload(): boolean {
  try {
    const lastReload = Number(sessionStorage.getItem(LAST_RELOAD_KEY) ?? 0);
    if (Date.now() - lastReload < QUIET_PERIOD_MS) return false;
    sessionStorage.setItem(LAST_RELOAD_KEY, String(Date.now()));
    return true;
  } catch {
    // Sans mémoire de session, rien ne permettrait d'éviter une boucle : on ne recharge pas.
    return false;
  }
}

// Vrai dès qu'un rechargement est demandé, jusqu'à ce qu'il remplace la page. Une mise à jour du site renomme
// tous les fichiers à la fois : il en manque donc souvent plusieurs au même moment, et un seul doit recharger.
let reloading = false;

// Le site répond-il ? Un fichier manque aussi quand la connexion est tombée (train, tunnel) : recharger
// remplacerait alors le site par la page d'erreur du navigateur. Toute réponse suffit, même d'erreur ;
// sans réponse au bout de cinq secondes, le site est tenu pour injoignable.
const PROBE_TIMEOUT_MS = 5_000;
function siteAnswers(): Promise<boolean> {
  const giveUp = new AbortController();
  const timer = setTimeout(() => giveUp.abort(), PROBE_TIMEOUT_MS);
  return fetch(window.location.href, { method: "HEAD", cache: "no-store", signal: giveUp.signal })
    .then(
      () => true,
      () => false,
    )
    .finally(() => clearTimeout(timer));
}

// La question en cours, partagée : plusieurs fichiers manquants au même moment n'interrogent le site qu'une fois.
let asking: Promise<boolean> | undefined;

/**
 * Recharge le site une fois, si le site répond et qu'aucun rechargement automatique n'a eu lieu depuis une minute.
 * Rend vrai si le rechargement est lancé (ou l'était déjà) ; faux sinon, et c'est alors à l'appelant de montrer
 * un message.
 */
export async function reloadOnce(
  reload: () => void = () => window.location.reload(),
  reachable: () => Promise<boolean> = siteAnswers,
): Promise<boolean> {
  if (reloading) return true;
  asking ??= reachable().finally(() => {
    asking = undefined;
  });
  if (!(await asking)) return false;
  // Un autre fichier manquant a pu demander le rechargement pendant l'attente de la réponse.
  if (reloading) return true;
  if (!claimReload()) return false;
  reloading = true;
  reload();
  return true;
}

/**
 * Entoure le chargement d'une page (`() => import("./pages/…")`) : s'il échoue, le site est rechargé une fois.
 * Si l'échec se répète juste après, ou si le site ne répond pas (hors connexion), l'erreur est rendue telle quelle :
 * le message « Cette page n'a pas pu s'afficher » prend alors le relais.
 */
export function orReloadOnce<M>(
  load: () => Promise<M>,
  reload: () => void = () => window.location.reload(),
  reachable: () => Promise<boolean> = siteAnswers,
): () => Promise<M> {
  return () =>
    load().catch(async (error: unknown) => {
      if (!(await reloadOnce(reload, reachable))) throw error;
      // Le site se recharge : la promesse reste en attente, pour que rien d'autre ne s'affiche d'ici là.
      return new Promise<M>(() => {});
    });
}

/** Vrai si la feuille de style du site s'est appliquée : elle définit les couleurs de la page (--background). */
const siteStylesApplied = () => getComputedStyle(document.documentElement).getPropertyValue("--background").trim() !== "";

/**
 * Démarre le site (`mount`) si sa feuille de style est là. Sans elle, le site serait illisible : il n'est pas
 * affiché, et la page est rechargée une fois (le fichier a pu manquer un instant, pendant une mise à jour).
 * Si le rechargement n'a pas lieu, le message de secours d'index.html, lisible même sans style, reste à l'écran.
 */
export async function startSite(
  mount: () => void,
  reload: () => void = () => window.location.reload(),
  reachable: () => Promise<boolean> = siteAnswers,
): Promise<void> {
  if (siteStylesApplied()) {
    mount();
    return;
  }
  await reloadOnce(reload, reachable);
}
