import levelaunchMockup from "@/assets/levelaunch-mockup.jpg";
import portfolioMockup from "@/assets/portfolio-mockup.jpg";

/* Tous les textes de l'accueil sont regroupés ici. */

export const WHATSAPP = "https://wa.me/33744882821";

/** Fichiers de l'accueil, servis par le site lui-même (dossier public/atelier). */
export const MEDIA = {
  loop: "/atelier/accueil-boucle.mp4",
  poster: "/atelier/accueil.webp",
  dive: "/atelier/plongee.mp4",
  diveBack: "/atelier/plongee-retour.mp4",
  model: "/atelier/ordinateur.glb",
} as const;

export interface Project {
  title: string;
  kind: string;
  href: string;
  /** capture du projet ; absente pour la carte d'invitation */
  image?: string;
  alt?: string;
  /** texte de la carte d'invitation, affichée comme un écran */
  call?: string[];
}

export const CONTENT = {
  // Titre de la page pour les moteurs de recherche et les lecteurs d'écran. L'accueil n'affiche pas de grand
  // titre : c'est le moniteur qui porte le message. Ce texte compte donc pour le référencement.
  seoTitle: "Arkaniz, développeur web freelance",

  brand: "Arkaniz",
  role: ["Développeur web", "freelance"],
  corner: ["Développeur web freelance.", "Création et refonte de sites vitrines", "et de landing pages sur mesure."],

  loaderStart: "Démarrage ...",
  loader: "Chargement de l'atelier ...",

  // Le moniteur de l'accueil porte le message : qui, quoi, puis l'invitation à défiler.
  // Quatre lignes au plus, 21 caractères au plus par ligne (au-delà, le texte sort de l'écran filmé).
  boot: ["> arkaniz", "> développeur web", "> créons votre site", "> défilez pour entrer"],

  // Phrase de présentation, lue d'un trait par les lecteurs d'écran.
  statement: "Arkaniz transforme votre idée en site web pensé pour vos clients.",

  stepsLabel: "Comment ça marche",
  // Les quatre étapes de la méthode. Le mot géant doit tenir dans la demi-largeur de l'écran :
  // cinq lettres au plus. Le texte tient sur deux lignes.
  steps: [
    { word: "Brief", copy: ["On échange sur votre vision,", "vos objectifs et votre audience."] },
    { word: "Pixel", copy: ["Je dessine l'interface. Vous validez", "le design avant le développement."] },
    { word: "Code", copy: ["Je code votre site avec des technologies", "modernes, en soignant la performance."] },
    { word: "Livré", copy: ["Tests, mise en ligne et documentation.", "Vous êtes autonome dès le premier jour."] },
  ],
  nextStep: "Étape suivante",
  lastStep: "Voir les réalisations",

  // ce qu'affiche l'écran de l'ordinateur 3D au fil des étapes
  screen: {
    load: ["> CHARGER BRIEF", "> PRÊT", "DSK PROJET_01  LECTURE OK"],
    logo: ["ARKANIZ", "MAQUETTE VALIDÉE  v1.0"],
    coin: "1UP  BUILD OK",
  },
  floppy: ["ARKANIZ", "PROJET_01", "BRIEF  OK"],

  showcaseTitle: "Réalisations",
  marquee: ["React", "TypeScript", "Tailwind", "Supabase", "PostgreSQL", "Vitest", "Playwright"],
  projects: [
    {
      title: "LeveLaunch",
      kind: "Projet personnel, démo en ligne",
      image: levelaunchMockup,
      alt: "Capture de la plateforme LeveLaunch",
      href: "https://levelaunch.arkaniz.workers.dev/",
    },
    {
      title: "Sarah Rebai",
      kind: "Site portfolio, artiste musicale",
      image: portfolioMockup,
      alt: "Capture du site portfolio de Sarah Rebai",
      href: "https://sarahrebai.netlify.app/",
    },
    {
      title: "Votre projet ?",
      kind: "Écrire sur WhatsApp",
      call: ["Le prochain,", "c'est le vôtre ?"],
      href: WHATSAPP,
    },
  ] as Project[],
  // affiche placée au centre à l'arrivée
  firstProject: 1,

  footer: {
    copyright: "© 2026 Arkaniz",
    pages: [
      { label: "Portfolio", to: "/portfolio" },
      { label: "FAQ", to: "/faq" },
      { label: "Mentions légales", to: "/mentions-legales" },
      { label: "CGV", to: "/cgv" },
      { label: "Confidentialité", to: "/confidentialite" },
    ],
    cookies: "Gérer les cookies",
  },
};

/* Mesures prises sur le modèle 3D, dans son repère d'origine (largeur 0,72 · hauteur 0,60). */
export const GLASS = {
  origin: [-0.0294, 0.3885, 0.0031] as const, // centre de la vitre
  tilt: 0.199, // inclinaison vers l'arrière, en radians
  w: 0.43, // image affichée (la vitre visible fait 0,483 × 0,288)
  h: 0.252,
  lift: 0.0035, // l'image flotte juste au-dessus du verre
  // bombé du verre au-dessus du plan incliné, ajusté sur 425 points relevés (écart moyen 0,2 mm)
  depth: (u: number, v: number) =>
    0.09586 + 0.00808 * u - 0.01664 * v - 0.46823 * u * u - 0.85217 * v * v - 0.00199 * u * v,
};
export const COIN_SLOT = { x: -0.03, y: 0.588, z: -0.02, tilt: -0.185 }; // bande lisse à l'avant du dessus
export const DRIVE = { x: 0.205, y: 0.054, mouth: 0.43 }; // lecteur de disquette, en façade

/* Poses de l'ordinateur selon l'avancement P de la méthode (une unité par écran). */
export const POSES = [
  { p: 0, ry: -0.78, rx: 0.16, y: 0, s: 0.94 },
  { p: 1, ry: -0.55, rx: 0.2, y: 0, s: 1 },
  { p: 2, ry: 0.38, rx: 0.12, y: 0, s: 1 },
  { p: 3, ry: -0.22, rx: 0.42, y: -0.02, s: 1 },
  { p: 4.6, ry: -1.05, rx: 0.18, y: 0.2, s: 0.96 },
];
