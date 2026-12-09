import gsap from "gsap";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { jumpToTop } from "@/lib/scroll";
import { startCarousel } from "./carousel";
import { CONTENT, MEDIA } from "./content";
import { clamp, smooth } from "./math";
import { createScope, type Scope } from "./scope";

/* Moteur de l'accueil. React dessine la page une fois ; ce fichier l'anime ensuite sans rien redessiner :
   il lit les éléments marqués « data-at » et ne change que leurs styles.
   1. défilement   2. décodage binaire   3. chargement
   4. accueil : plongée dans l'écran, menée par le défilement   5. méthode   6. réalisations   7. démarrage
   Tout ce que le moteur pose est noté dans un registre (scope.ts) : startAtelier renvoie la fonction
   qui défait tout, appelée quand on quitte la page. Une erreur pendant le démarrage ou le défilement est
   signalée à la page (onFail), qui affiche alors un message au lieu de laisser un écran noir. */

gsap.registerPlugin(ScrollTrigger, ScrambleTextPlugin);
ScrollTrigger.config({ ignoreMobileResize: true });

/** Ce que le moteur partage avec l'ordinateur 3D. */
export interface Stage {
  /** avancement de la méthode : 0 quand elle touche le haut de l'écran, puis 1 par écran */
  P: number;
  /** hauteur d'un écran de méthode, en pixels */
  unit: number;
  mobile: boolean;
  /** la scène est à l'écran */
  visible: boolean;
  /** le visiteur a demandé moins de mouvement */
  calm: boolean;
}

interface Scroller {
  readonly scroll: number;
  stop(): void;
  start(): void;
  scrollTo(y: number, immediate?: boolean): void;
}

const BINARY = { chars: "01", tweenLength: false };
const easeInOutQuart = (x: number) => (x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2);

// Le chargement complet ne joue qu'une fois par visite : en revenant d'une autre page, un fondu suffit.
let loaderPlayed = false;

function setUp(root: HTMLElement, scope: Scope, fail: (error: unknown) => void) {
  const html = document.documentElement;
  const find = <T extends HTMLElement = HTMLElement>(name: string) => root.querySelector<T>(`[data-at="${name}"]`);
  const all = (selector: string) => Array.from(root.querySelectorAll<HTMLElement>(selector));
  // une attente interrompue ne reprend jamais : la suite d'une séquence ne s'exécute pas après le départ
  const wait = (ms: number) => new Promise<void>((resolve) => scope.later(resolve, ms));
  const pageTop = (el: Element) => el.getBoundingClientRect().top + window.scrollY;

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // sans vidéo : mouvement réduit, ou économie de données demandée par le visiteur
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;
  const lite = calm || saveData;

  const stage: Stage = { P: -1, unit: 1, mobile: false, visible: true, calm };

  const loader = find("loader");
  const home = find("home");
  const vLoop = find<HTMLVideoElement>("v-loop");
  const vDive = find<HTMLVideoElement>("v-dive");
  const vBack = find<HTMLVideoElement>("v-back");
  const bootEl = find("boot");
  const dive = find("dive");
  const shade = find("shade");
  const run = find("dive-run");
  const stageEl = find("stage");
  const about = find("about");
  const aboutText = find("about-text");
  const scene = find("scene");
  const track = find("track");
  const trackIn = find("track-in");
  const how = find("how");
  const credits = find("credits");

  /* La page : pas de barre de défilement, départ tout en haut à chaque arrivée. */
  html.classList.add("atelier-on");
  scope.add(() => html.classList.remove("atelier-on"));
  // Retour en haut sans défilement doux : pour un retour en haut, le navigateur ne recalcule pas les styles avant
  // de défiler. Il appliquerait encore le défilement doux des pages intérieures, et l'accueil s'ouvrirait là où
  // le visiteur avait laissé la page précédente.
  jumpToTop();
  // Le navigateur ne doit pas non plus replacer la page de lui-même (rechargement, bouton Précédent).
  // Ce réglage passe par ScrollTrigger : il en garde sa propre copie et la réapplique à chaque recalcul,
  // si bien qu'écrit directement dans « history », il serait effacé aussitôt.
  ScrollTrigger.clearScrollMemory("manual");
  scope.add(() => ScrollTrigger.clearScrollMemory("auto")); // les autres pages gardent le comportement habituel

  // hauteur réelle de la fenêtre : sur mobile, « 100vh » compte aussi la barre d'adresse
  const setVh = () => root.style.setProperty("--at-vh", window.innerHeight * 0.01 + "px");
  setVh();
  scope.on(window, "resize", setVh);
  scope.add(() => root.style.removeProperty("--at-vh"));

  /* --------------------------------------------------------------------------
     1. Défilement
     -------------------------------------------------------------------------- */
  function createScroller(): Scroller {
    // mouvement réduit : défilement du navigateur, mêmes commandes
    if (calm) {
      scope.add(() => {
        html.style.overflow = "";
      });
      return {
        get scroll() {
          return window.scrollY;
        },
        stop() {
          html.style.overflow = "hidden";
        },
        start() {
          html.style.overflow = "";
        },
        scrollTo(y) {
          window.scrollTo(0, y);
        },
      };
    }
    const lenis = new Lenis({ duration: 1 });
    lenis.on("scroll", ScrollTrigger.update);
    scope.tick((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    scope.add(() => {
      lenis.destroy();
      gsap.ticker.lagSmoothing(500, 33);
    });
    return {
      get scroll() {
        return lenis.scroll;
      },
      stop: () => lenis.stop(),
      start: () => lenis.start(),
      scrollTo(y, immediate) {
        if (immediate) {
          lenis.resize(); // la hauteur de la page a pu changer depuis la dernière mesure
          lenis.scrollTo(y, { immediate: true, force: true });
        } else {
          lenis.scrollTo(y, { duration: 1, easing: easeInOutQuart, force: true });
        }
      },
    };
  }

  const scroller = createScroller();
  scroller.stop(); // pas de défilement pendant le chargement

  /* Liens internes : le logo (retour tout en haut) et les boutons « Étape suivante » des panneaux. */
  function go(name: string, immediate = false) {
    const y =
      name === "top"
        ? 0
        : name === "realisations"
          ? pageTop(credits)
          : pageTop(how) + stage.unit * Number(name.slice(5)); // « step:3 » : troisième panneau
    scroller.scrollTo(y, immediate);
  }
  scope.on(root, "click", (event: MouseEvent) => {
    const link = (event.target as Element).closest?.("[data-go]");
    if (!link) return;
    if (event.ctrlKey || event.metaKey || event.shiftKey) return; // ouverture dans un autre onglet : le lien reste un lien
    event.preventDefault();
    go(link.getAttribute("data-go") ?? "top");
  });

  /* --------------------------------------------------------------------------
     2. Décodage binaire : chaque lettre clignote en 0 et 1 avant de se poser
     -------------------------------------------------------------------------- */
  const letters = new WeakMap<Element, HTMLElement[]>();
  function charsOf(el: Element) {
    let list = letters.get(el);
    if (!list) {
      list = Array.from(el.querySelectorAll<HTMLElement>(".c"));
      letters.set(el, list);
    }
    return list;
  }

  function restore(chars: HTMLElement[]) {
    gsap.killTweensOf(chars);
    chars.forEach((c) => {
      c.textContent = c.dataset.o ?? "";
    });
  }

  /* Les lettres apparaissent une à une (stagger), restent en 0/1 pendant « hold », puis se révèlent. */
  function decode(el: HTMLElement, { stagger, duration = 0.3, hold = 0.2 }: { stagger?: number; duration?: number; hold?: number } = {}) {
    const chars = charsOf(el);
    const gap = stagger ?? (parseFloat(el.dataset.decode || el.dataset.decodeScroll || "") || 0.03);
    restore(chars);
    // mouvement réduit, ou mise en page pour l'impression : le texte s'affiche tel quel, sans clignoter
    if (calm || window.matchMedia("print").matches) {
      gsap.set(chars, { opacity: 1 });
      return;
    }
    gsap.set(chars, { opacity: 0 });
    gsap.set(chars, { opacity: 1, stagger: gap });
    chars.forEach((c, i) => {
      gsap.to(c, { duration, delay: i * gap, scrambleText: { text: c.dataset.o ?? "", revealDelay: hold, ...BINARY } });
    });
  }

  function reveal(el: HTMLElement) {
    const chars = charsOf(el);
    restore(chars);
    gsap.set(chars, { opacity: 1 });
  }

  function conceal(el: HTMLElement) {
    const chars = charsOf(el);
    restore(chars);
    gsap.set(chars, { opacity: 0 });
  }

  // Impression demandée pendant un décodage : chaque lettre reprend aussitôt sa forme définitive, pour qu'aucun
  // 0 ni 1 ne parte sur le papier. L'apparition des lettres, elle, continue à l'écran.
  scope.on(window, "beforeprint", () => {
    const chars = all(".c");
    gsap.killTweensOf(chars, "scrambleText");
    chars.forEach((c) => {
      c.textContent = c.dataset.o ?? "";
    });
  });

  /* Au survol, les lettres se redécodent, chacune 20 ms après la précédente. */
  if (!calm) {
    all("[data-hover-scramble]").forEach((el) => {
      scope.on(el, "mouseenter", () => {
        charsOf(el).forEach((c, i) => {
          gsap.to(c, { duration: 0.3, delay: 0.02 * i, overwrite: "auto", scrambleText: { text: c.dataset.o ?? "", revealDelay: 0.2, ...BINARY } });
        });
      });
    });
  }

  /* Décode un élément la première fois qu'il passe au-dessus des 10 % bas de l'écran. */
  const sight = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        decode(entry.target as HTMLElement);
        sight.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -10% 0px" },
  );
  all("[data-decode-scroll]").forEach((el) => sight.observe(el));
  scope.add(() => sight.disconnect());

  /* --------------------------------------------------------------------------
     3. Chargement
     -------------------------------------------------------------------------- */
  function runLoader() {
    return new Promise<void>((resolve) => {
      const box = find("loader-box");
      const pct = find("loader-pct");
      const bar = find("loader-bar");
      const word = find("loader-word");
      const done = () => loader.setAttribute("data-done", "");

      const intro = gsap.context(() => {
        if (loaderPlayed) {
          gsap.to(loader, { autoAlpha: 0, duration: calm ? 0.01 : 0.5, ease: "power2.inOut", onComplete: done });
          resolve();
          return;
        }
        loaderPlayed = true;

        if (calm) {
          gsap.set(box, { opacity: 1 });
          gsap.delayedCall(0.2, () => {
            done();
            resolve();
          });
          return;
        }

        const count = { value: 0 };
        gsap
          .timeline()
          .to(box, { opacity: 1, duration: 0.5 }, 0)
          .to(count, { value: 100, duration: 2.2, snap: { value: 1 }, onUpdate: () => (pct.textContent = count.value + "%") }, 0.3)
          .set(bar.children, { opacity: 1, stagger: 0.075 }, 0.6)
          .to(word, { duration: 0.8, scrambleText: { text: CONTENT.loader, speed: 0.8 } }, 1.6)
          .to(box, { scale: 0.5, duration: 1.4, ease: "power4.in" }, 2.6)
          .to(loader, { autoAlpha: 0, duration: 0.8, ease: "power2.inOut", onComplete: done }, 3)
          .call(resolve, undefined, 3);
      });
      scope.add(() => intro.revert());
    });
  }

  /* --------------------------------------------------------------------------
     4. Accueil : texte de démarrage, puis plongée dans l'écran menée par le défilement
     -------------------------------------------------------------------------- */
  const captions = [home.querySelector<HTMLElement>(".home__corner"), home.querySelector<HTMLElement>(".home__rule"), bootEl]; // s'effacent dès qu'on défile
  let typing = 0;

  const usable = (video: HTMLVideoElement) => video.readyState >= 2 && Number.isFinite(video.duration) && video.duration > 1 && !video.error;
  const seek = (video: HTMLVideoElement, t: number) => {
    try {
      video.currentTime = t;
    } catch {
      /* métadonnées pas encore reçues */
    }
  };
  const show = (el: HTMLElement, visible: boolean) => {
    el.style.visibility = visible ? "visible" : "hidden";
  };
  // opacité pilotée image par image : on n'écrit dans la page que si la valeur change
  const faded = new WeakMap<HTMLElement, number>();
  function fade(el: HTMLElement, value: number) {
    const v = Math.round(clamp(value) * 1000) / 1000;
    if (faded.get(el) === v) return;
    faded.set(el, v);
    el.style.opacity = String(v);
    el.style.visibility = v === 0 ? "hidden" : "visible";
  }

  // le navigateur refuse parfois de lancer une vidéo seul (économie d'énergie, par exemple) : on s'en passe alors
  let refused = false;
  const onRefusal = (error: { name?: string }) => {
    if (error?.name === "NotAllowedError") refused = true;
  };
  const play = (video: HTMLVideoElement) => {
    video.play()?.catch(onRefusal);
  };

  /* Texte du moniteur : calé sur l'écran filmé (790, 368, 365 × 260 dans l'image 1920 × 1080), en reprenant
     le calcul de « object-fit: cover ». Corps 23 : la plus longue ligne (21 caractères et le curseur) tient dans la largeur. */
  function placeBoot() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const s = Math.max(vw / 1920, vh / 1080);
    bootEl.style.left = (vw - 1920 * s) / 2 + (790 + 30) * s + "px";
    bootEl.style.top = (vh - 1080 * s) / 2 + (368 + 40) * s + "px";
    bootEl.style.fontSize = Math.max(9, 23 * s) + "px";
  }

  /* Écrit les lignes déjà tapées, puis le curseur. Le chevron de début de ligne prend la couleur d'accent. */
  function writeBoot(lines: string[]) {
    const nodes: Array<Node | string> = [];
    lines.forEach((line, i) => {
      if (i > 0) nodes.push("\n");
      if (line.startsWith(">")) {
        const chevron = document.createElement("b");
        chevron.textContent = ">";
        nodes.push(chevron, line.slice(1));
      } else {
        nodes.push(line);
      }
    });
    const caret = document.createElement("span");
    caret.className = "caret";
    caret.textContent = "_";
    bootEl.replaceChildren(...nodes, caret);
  }

  async function typeBoot() {
    const mine = ++typing; // une nouvelle frappe annule la précédente
    const lines = CONTENT.boot;
    if (calm) {
      writeBoot(lines);
      return;
    }
    writeBoot([]);
    for (let l = 0; l < lines.length; l++) {
      for (let i = 1; i <= lines[l].length; i++) {
        await wait(34);
        if (mine !== typing) return;
        writeBoot([...lines.slice(0, l), lines[l].slice(0, i)]);
      }
      if (l < lines.length - 1) {
        await wait(260);
        if (mine !== typing) return;
        writeBoot([...lines.slice(0, l + 1), ""]);
      }
    }
  }

  /* La plongée. Rien n'avance tout seul : la position dans la page fixe l'instant visé dans la vidéo, et la vidéo
     le rejoint en lecture normale, d'autant plus vite qu'elle est en retard, puis s'arrête. Pour reculer, on lit
     la même séquence filmée à l'envers, car une vidéo ne se lit de façon fluide que vers l'avant. */
  let distance = 1; // longueur de défilement de la plongée, en pixels
  let mode: "dive" | "fade" | null = null; // « dive » : vidéo · « fade » : simple fondu (pas de vidéo disponible)
  let waitingSince = 0;
  let engaged = false; // le calque de plongée recouvre la boucle de l'accueil
  let active = vDive; // vidéo affichée : la plongée, ou son envers
  let turning = false; // changement de sens en cours
  let spoken = false; // le message de l'écran est décodé

  const measureDive = () => {
    distance = run.offsetHeight || window.innerHeight;
  };
  const length = () => vDive.duration;
  // instant affiché, compté dans le sens de la plongée
  const position = () => (active === vDive ? vDive.currentTime : length() - vBack.currentTime);

  /* Sur téléphone, une vidéo ne se charge qu'à sa première lecture : on la lance un instant, calque masqué,
     puis on l'arrête, sauf si la plongée s'en sert déjà. */
  function prime(video: HTMLVideoElement) {
    if (usable(video)) return;
    video.play()?.then(() => {
      if (!(engaged && active === video)) video.pause();
    }, onRefusal);
  }

  /* Passe à l'autre vidéo, calée sur la même image ; l'ancienne reste affichée tant que la nouvelle n'est pas prête. */
  function turn(next: HTMLVideoElement, at: number) {
    turning = true;
    active.pause();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      next.removeEventListener("seeked", finish);
      show(next, true);
      show(active, false);
      active = next;
      turning = false;
    };
    next.addEventListener("seeked", finish);
    scope.later(finish, 1200); // garde-fou
    seek(next, clamp(at, 0, next.duration));
  }

  function engage() {
    engaged = true;
    gsap.killTweensOf(dive);
    gsap.to(dive, { opacity: 1, duration: 0.3, ease: "sine.inOut", onComplete: () => vLoop.pause() });
  }

  // de retour au début : la boucle reprend sur la même image, le calque de plongée s'efface
  function release() {
    engaged = false;
    seek(vLoop, 0);
    play(vLoop);
    gsap.killTweensOf(dive);
    gsap.to(dive, { opacity: 0, duration: 0.45, ease: "sine.inOut" });
  }

  function chase(goal: number, dt: number) {
    if (!engaged) {
      if (goal < 0.03) return;
      engage();
    }
    if (turning) return;
    const now = position();
    const gap = goal - now;
    const far = Math.abs(gap);
    const halt = () => {
      if (!active.paused) active.pause();
    };
    // revenu tout au début : on rend la main à la boucle de l'accueil
    if (goal < 0.03 && now < 0.1) {
      halt();
      release();
      return;
    }
    // marge plus large à l'arrêt qu'en mouvement : la vidéo ne repart pas pour un écart infime
    if (far < (active.paused ? 0.07 : 0.02)) {
      halt();
      return;
    }
    const forward = gap > 0;
    if (forward !== (active === vDive)) {
      // cible dépassée de quelques images : on s'arrête là plutôt que de changer de vidéo
      if (far < 0.12) {
        halt();
        return;
      }
      turn(forward ? vDive : vBack, forward ? now : length() - now);
      return;
    }
    // vitesse proportionnelle au retard, plafonnée pour ne pas dépasser la cible avant la prochaine image affichée
    const step = Math.max(dt, 16) / 1000;
    const rate = Math.min(clamp(far * 2.4, 0.25, 4), far / (step * 1.5));
    if (rate < 0.07) {
      halt();
      return;
    }
    active.playbackRate = rate;
    if (active.paused) play(active);
  }

  function updateHome(_time: number, dt: number) {
    const p = clamp(scroller.scroll / distance);
    const noVideo = lite || refused;

    if (refused && mode === "dive") {
      mode = "fade";
      if (engaged) release();
    }
    if (!mode && p > 0.02) {
      if (noVideo) mode = "fade";
      else if (usable(vDive) && usable(vBack)) mode = "dive";
      else {
        if (!waitingSince) {
          waitingSince = performance.now();
          prime(vDive);
          prime(vBack);
        }
        if (performance.now() - waitingSince > 2500) mode = "fade";
      }
    }
    if (mode === "fade" && !noVideo && p === 0) {
      // la vidéo sera retentée au prochain départ
      mode = null;
      waitingSince = 0;
    }

    const plain = mode === "fade";
    fade(home, plain ? 1 - smooth(p / 0.6) : 1 - smooth((p - 0.86) / 0.14));
    captions.forEach((el) => fade(el, 1 - smooth(p / 0.1)));
    fade(shade, 1 - smooth((p - 0.03) / 0.3)); // le voile sombre de l'accueil se dissout pendant que la caméra avance

    // le message se décode quand la caméra arrive sur le verre ; il se recache si l'on remonte
    if (!spoken && p > (plain ? 0.3 : 0.8)) {
      spoken = true;
      if (plain) reveal(aboutText);
      else decode(aboutText, { stagger: 0.015, duration: 0.15, hold: 0.15 });
    } else if (spoken && p < (plain ? 0.15 : 0.7)) {
      spoken = false;
      conceal(aboutText);
    }

    if (mode === "dive") chase(clamp(p / 0.84) * (length() - 0.3), dt);
  }

  const videos = [vLoop, vDive, vBack];
  videos.forEach((video) => {
    video.muted = true; // condition pour qu'un navigateur accepte de lancer une vidéo sans geste du visiteur
    video.playsInline = true;
  });
  if (!lite) {
    // les vidéos ne reçoivent leur adresse qu'ici : en mouvement réduit ou en économie de données, rien n'est téléchargé
    videos.forEach((video) => {
      video.preload = "auto";
    });
    vLoop.src = MEDIA.loop;
    vDive.src = MEDIA.dive;
    vBack.src = MEDIA.diveBack;
    play(vLoop);
  }
  scope.add(() => {
    videos.forEach((video) => {
      video.pause();
      if (video.hasAttribute("src")) {
        video.removeAttribute("src");
        video.load(); // interrompt le téléchargement en cours
      }
    });
  });

  placeBoot();
  measureDive();
  show(vBack, false);
  scope.on(window, "resize", () => {
    placeBoot();
    measureDive();
  });

  /* Fin du chargement : le défilement s'ouvre, les textes de l'accueil se décodent, le moniteur écrit. */
  function startHome() {
    scroller.start();
    if (!lite) {
      prime(vDive);
      prime(vBack);
    }
    scope.later(() => {
      all("[data-decode]").forEach((el) => decode(el));
      scope.later(typeBoot, 700);
    }, 500);
  }

  /* --------------------------------------------------------------------------
     5. Méthode : quatre panneaux
     -------------------------------------------------------------------------- */
  const steps = CONTENT.steps.length;
  const firstPanel = how.querySelector<HTMLElement>(".panel");

  const measureMethod = () => {
    stage.unit = how.offsetHeight / 5 || window.innerHeight;
  };
  measureMethod();
  scope.on(window, "resize", measureMethod);

  // Pendant le premier écran de défilement : le message s'efface, le panneau 01 et l'ordinateur entrent.
  const range = (): ScrollTrigger.Vars => ({ trigger: how, start: "top top", end: () => "+=" + stage.unit, scrub: true, invalidateOnRefresh: true });
  const enter = (timeline: gsap.core.Timeline) =>
    timeline
      .fromTo(about, { autoAlpha: 1, filter: "blur(0em)", scale: 1 }, { autoAlpha: 0, filter: "blur(0.5em)", scale: 0.8, ease: "none", duration: 0.75 }, 0)
      .fromTo(scene, { xPercent: -100 }, { xPercent: 0, ease: "power1.out", duration: 1 }, 0);

  const media = gsap.matchMedia();
  scope.add(() => media.revert());
  media.add("(min-width: 991px)", () => {
    stage.mobile = false;
    enter(gsap.timeline({ scrollTrigger: range() }).fromTo(firstPanel, { xPercent: 110 }, { xPercent: 0, ease: "power1.out", duration: 1 }, 0));
  });
  media.add("(max-width: 990px)", () => {
    // sous 991 px : les panneaux sont rangés côte à côte dans la moitié basse, qui monte d'un bloc
    stage.mobile = true;
    enter(gsap.timeline({ scrollTrigger: range() }).fromTo(track, { yPercent: 100 }, { yPercent: 0, ease: "power1.out", duration: 1 }, 0));
    return () => {
      trackIn.style.transform = "";
    };
  });

  /* Clavier : le panneau dont un bouton reçoit le focus est amené à sa place, comme si l'on avait défilé jusqu'à
     lui. Sans cela, la touche Tab atteindrait un bouton encore hors de l'écran. Le saut est immédiat : un
     défilement doux encore en cours au Tab suivant ramènerait la page en arrière, loin de l'élément suivant.
     Un clic de souris donne aussi le focus, mais il fait son propre déplacement : seul le focus venu du clavier
     (:focus-visible) compte. */
  const fromKeyboard = (el: Element) => {
    try {
      return el.matches(":focus-visible");
    } catch {
      return true; // navigateur qui ne connaît pas :focus-visible
    }
  };
  scope.on(root, "focusin", (event: FocusEvent) => {
    const panel = (event.target as Element).closest?.(".panel");
    if (!panel?.parentElement) return;
    track.scrollLeft = 0; // le navigateur a pu faire glisser la rangée des panneaux pour montrer le bouton
    if (!fromKeyboard(event.target as Element)) return;
    go("step:" + (Array.prototype.indexOf.call(panel.parentElement.children, panel) + 1), true);
  });

  let slide = 0;
  function updateMethod(_time: number, dt: number) {
    stage.P = -how.getBoundingClientRect().top / stage.unit;
    if (!stage.mobile) return;
    // un écran de défilement = un panneau vers la gauche, avec une courte pause sur chacun
    const q = stage.P - 1;
    const segment = Math.floor(q);
    const goal = clamp(segment + smooth((q - segment - 0.18) / 0.64), 0, steps - 1);
    slide += (goal - slide) * (calm ? 1 : 1 - Math.pow(0.88, Math.min(dt, 100) / 16.7));
    trackIn.style.transform = `translate3d(${((-slide * 100) / steps).toFixed(3)}%, 0, 0)`;
  }

  const onStage = new IntersectionObserver((entries) => {
    stage.visible = entries[0].isIntersecting;
  });
  onStage.observe(stageEl);
  scope.add(() => onStage.disconnect());

  /* --------------------------------------------------------------------------
     6. Réalisations : bandeau défilant et carrousel d'affiches
     -------------------------------------------------------------------------- */
  function initMarquee() {
    if (calm) return;
    const marquee = find("marquee");
    const strip = find("marquee-strip");
    const sets = Array.from(strip.children) as HTMLElement[];
    const width = sets[0]?.offsetWidth || 1;
    const speed = window.innerWidth <= 540 ? 0.25 : window.innerWidth <= 1024 ? 0.5 : 1;

    const band = gsap.context(() => {
      // départ au milieu d'une boucle sans fin : le bandeau peut ainsi repartir en arrière aussi longtemps qu'il faut
      const loop = gsap
        .to(sets, { xPercent: -100, repeat: -1, duration: 22 * (width / window.innerWidth) * speed, ease: "none" })
        .totalProgress(0.5)
        .paused(true);
      ScrollTrigger.create({
        trigger: marquee,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => loop.paused(!self.isActive),
        onUpdate: (self) => loop.timeScale(self.direction === 1 ? 1 : -1), // le sens suit celui du défilement
      });
      gsap.fromTo(strip, { x: "10vw" }, { x: "-10vw", ease: "none", scrollTrigger: { trigger: marquee, start: "top bottom", end: "bottom top", scrub: true } });
    });
    scope.add(() => band.revert());
  }
  initMarquee();

  scope.add(startCarousel(find("carousel"), { initial: CONTENT.firstProject, calm }));

  /* --------------------------------------------------------------------------
     7. Démarrage
     -------------------------------------------------------------------------- */
  // à chaque image : une erreur est signalée à la page au lieu de se répéter en silence
  const guarded =
    (fn: gsap.TickerCallback): gsap.TickerCallback =>
    (...args) => {
      try {
        fn(...args);
      } catch (error) {
        fail(error);
      }
    };
  scope.tick(guarded(updateMethod));
  scope.tick(guarded(updateHome));

  // l'ordinateur 3D arrive à part : la page n'attend pas ses 500 Ko pour s'afficher
  let stopComputer: (() => void) | undefined;
  import("./computer")
    .then((module) => {
      if (!scope.over) stopComputer = module.startComputer(scene, stage);
    })
    .catch(() => scene.setAttribute("data-off", ""));
  scope.add(() => {
    stopComputer?.();
    scene.removeAttribute("data-off");
  });

  // posé en dernier, donc défait en premier : arrêt des animations en cours, retour des éléments à leur état d'origine
  scope.add(() => {
    typing++;
    const chars = all(".c");
    restore(chars);
    gsap.set(chars, { clearProps: "opacity" });
    gsap.killTweensOf(dive);
    [home, ...captions, shade, dive, vDive, vBack].forEach((el) => {
      el.style.opacity = "";
      el.style.visibility = "";
    });
    bootEl.replaceChildren();
    bootEl.removeAttribute("style");
  });

  // ?vue=accueil | plongee | message | 1 … 4 | realisations : saut direct, sans chargement (sert aux captures, en développement)
  const view = import.meta.env.DEV ? new URLSearchParams(window.location.search).get("vue") : null;
  if (view) {
    loader.setAttribute("data-done", "");
    all("[data-decode]").forEach(reveal);
    typeBoot();
    scroller.start();
    const y =
      view === "accueil"
        ? 0
        : view === "plongee"
          ? distance * 0.4
          : view === "message"
            ? distance + window.innerHeight * 0.2
            : view === "realisations"
              ? pageTop(credits)
              : pageTop(how) + stage.unit * (parseFloat(view) || 0);
    scroller.scrollTo(y, true);
  } else {
    // la police d'abord (1,5 s au plus), puis le chargement, puis l'accueil
    Promise.race([document.fonts.ready, wait(1500)])
      .then(() => {
        if (scope.over) return; // la page a été quittée entre-temps
        ScrollTrigger.refresh();
        return runLoader().then(startHome);
      })
      .catch(fail);
  }
}

/**
 * Démarre l'accueil dans `root`. Renvoie la fonction qui défait tout.
 * Une erreur au démarrage est levée tout de suite, après avoir défait ce qui était déjà posé ; une erreur plus
 * tardive (chargement, défilement) est confiée une seule fois à `onFail`.
 */
export function startAtelier(root: HTMLElement, onFail: (error: unknown) => void): () => void {
  const scope = createScope();
  let failed = false;
  const fail = (error: unknown) => {
    if (failed || scope.over) return;
    failed = true;
    onFail(error);
  };
  try {
    setUp(root, scope, fail);
  } catch (error) {
    scope.end();
    throw error;
  }
  return () => scope.end();
}
