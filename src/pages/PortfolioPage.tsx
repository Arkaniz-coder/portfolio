import type { ReactNode } from "react";
import AnimateOnScroll, { StaggerContainer, StaggerItem } from "@/components/AnimateOnScroll";
import { motion } from "framer-motion";
import { Target, Palette, FolderOpen, Smartphone, ExternalLink, Gamepad2, Coins, Users, FlaskConical, Quote, type LucideIcon } from "lucide-react";
import portfolioMockup from "@/assets/portfolio-mockup.jpg";
import levelaunchMockup from "@/assets/levelaunch-mockup.jpg";

interface Objective {
  icon: LucideIcon;
  label: string;
  desc: string;
}

/* Les deux projets présentés. Chacun suit le même plan : présentation, capture du site,
   objectifs et réalisations, puis quatre caractéristiques. */
const SARAH = {
  objectives: [
    { icon: Target, label: "Visibilité", desc: "Gagner en visibilité sur Google et toucher un public plus large" },
    { icon: Palette, label: "Identité", desc: "Créer une identité visuelle épurée qui reflète son univers artistique" },
    { icon: FolderOpen, label: "Structure", desc: "Structurer un portfolio pour mettre en avant ses projets et compositions" },
    { icon: Smartphone, label: "Mobile", desc: "Offrir une expérience fluide sur tous les appareils" },
  ],
  done: [
    "Design sur-mesure épuré et professionnel",
    "SEO technique optimisé (balises, sitemap, performance)",
    "Identité visuelle cohérente avec son univers musical",
    "Architecture claire : chaque page a un objectif",
    "Responsive mobile-first",
    "Lecteur audio intégré pour ses compositions",
  ],
  tags: ["React", "Tailwind CSS", "Framer Motion", "Netlify", "SEO"],
  stats: [
    { value: "2 sem", label: "Délai de livraison" },
    { value: "Mobile-first", label: "Approche responsive" },
    { value: "SEO intégré", label: "Visible sur Google" },
    { value: "Audio", label: "Lecteur intégré" },
  ],
};

const LEVELAUNCH = {
  objectives: [
    { icon: Gamepad2, label: "Plateforme complète", desc: "Créer un espace où les créateurs indépendants publient et monétisent leurs projets sans intermédiaire" },
    { icon: Coins, label: "Parcours de paiement", desc: "Simuler le paiement avec Stripe en mode démo, avec 90 % des revenus reversés au créateur" },
    { icon: Users, label: "Expérience communauté", desc: "Permettre aux fans de soutenir, commenter et suivre les créateurs qu'ils aiment" },
    { icon: FlaskConical, label: "Tests automatisés", desc: "Garantir la fiabilité avec des tests E2E Playwright et des tests unitaires Vitest" },
  ],
  done: [
    "Interface créateur : publication de jeux et courts-métrages",
    "Système d'authentification complet via Supabase",
    "Paiement Stripe en mode démo, avec reversement 90/10",
    "Dashboard admin : gestion des projets et statistiques",
    "Tests E2E Playwright + tests unitaires Vitest",
    "Design system sombre cohérent, responsive mobile",
  ],
  tags: ["React 18", "TypeScript", "Vite", "Tailwind CSS", "Supabase", "Stripe", "Playwright", "Vitest"],
  stats: [
    { value: "Full stack", label: "Front + Back intégré" },
    { value: "Stripe", label: "Paiements simulés" },
    { value: "E2E testée", label: "Playwright + Vitest" },
    { value: "Démo live", label: "En ligne sur Workers" },
  ],
};

/** Pastille, titre et présentation d'un projet */
const ProjectIntro = ({ badge, badgeClassName, title, children }: { badge: string; badgeClassName: string; title: string; children: ReactNode }) => (
  <AnimateOnScroll>
    <div className="text-center mb-16">
      <div className="inline-flex items-center gap-2 glass-subtle px-4 py-2 rounded-full mb-6">
        <div className="w-2 h-2 rounded-full bg-primary" />
        <span className={`text-xs font-mono tracking-wider uppercase ${badgeClassName}`}>{badge}</span>
      </div>
      <h2 className="text-4xl md:text-6xl font-bold mb-4">{title}</h2>
      <p className="text-muted-foreground max-w-xl mx-auto text-lg">{children}</p>
    </div>
  </AnimateOnScroll>
);

/** Capture du site dans une fenêtre de navigateur ; la barre d'adresse et la capture mènent au site. */
const BrowserMockup = ({ url, image, alt, cta, background }: { url: string; image: string; alt: string; cta: string; background: string }) => (
  <AnimateOnScroll animation="scaleIn">
    <div className="relative rounded-2xl overflow-hidden border border-border shadow-2xl shadow-black/60 max-w-5xl mx-auto mb-20">
      {/* Barre de la fenêtre */}
      <div className="bg-card/80 backdrop-blur-sm border-b border-border px-4 py-3 flex items-center gap-3">
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-red-500/70" />
          <div className="w-3 h-3 rounded-full bg-yellow-500/70" />
          <div className="w-3 h-3 rounded-full bg-green-500/70" />
        </div>
        <div className="flex-1 glass-subtle rounded-lg px-4 py-1.5 text-xs text-muted-foreground font-mono truncate text-center">
          {new URL(url).host}
        </div>
        <a href={url} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-primary transition-colors">
          <ExternalLink className="w-4 h-4" />
        </a>
      </div>
      {/* Capture du site ; au survol, un voile et l'invitation à l'ouvrir */}
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className={`block relative aspect-[16/9] overflow-hidden group cursor-pointer ${background}`}
      >
        <img
          src={image}
          alt={alt}
          className="w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-700 ease-out"
        />
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all duration-500 flex items-center justify-center">
          <span className="opacity-0 group-hover:opacity-100 transition-all duration-500 translate-y-4 group-hover:translate-y-0 bg-primary text-primary-foreground px-8 py-4 rounded-xl font-mono text-sm font-semibold tracking-wider uppercase shadow-lg shadow-black/40">
            {cta}
          </span>
        </div>
      </a>
    </div>
  </AnimateOnScroll>
);

/** Objectifs du projet à gauche ; à droite, ce qui a été réalisé et les technologies employées */
const ProjectDetails = ({ objectives, doneTitle, done, tags }: { objectives: Objective[]; doneTitle: string; done: string[]; tags: string[] }) => (
  <div className="grid md:grid-cols-2 gap-16 items-start max-w-5xl mx-auto mb-20">
    <AnimateOnScroll animation="fadeLeft">
      <div>
        <h3 className="text-3xl font-bold mb-8">Les objectifs</h3>
        <div className="space-y-4">
          {objectives.map((obj, i) => (
            <motion.div
              key={obj.label}
              whileHover={{ x: 6 }}
              className="flex items-start gap-4 p-5 rounded-xl glass-subtle border border-border hover:border-primary/30 transition-all duration-300 group/need"
            >
              <div className="relative">
                <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 group-hover/need:scale-110 transition-all duration-300">
                  <obj.icon className="w-5 h-5 text-primary" />
                </div>
                <span className="absolute -top-2 -right-2 text-[10px] font-mono text-primary/50">{String(i + 1).padStart(2, "0")}</span>
              </div>
              <div>
                <p className="font-semibold mb-0.5">{obj.label}</p>
                <p className="text-sm text-muted-foreground">{obj.desc}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </AnimateOnScroll>

    <AnimateOnScroll animation="fadeRight">
      <div>
        <h3 className="text-3xl font-bold mb-8">{doneTitle}</h3>
        <ul className="space-y-4">
          {done.map((item) => (
            <motion.li key={item} whileHover={{ x: 4 }} className="flex items-start gap-4 group/del">
              <span className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0 text-primary text-sm font-bold group-hover/del:bg-primary group-hover/del:text-primary-foreground transition-all duration-300">
                ✓
              </span>
              <span className="text-muted-foreground pt-1 group-hover/del:text-foreground transition-colors duration-300">{item}</span>
            </motion.li>
          ))}
        </ul>

        <div className="flex flex-wrap gap-2 mt-10">
          {tags.map((tag) => (
            <span key={tag} className="glass-subtle px-3 py-1.5 rounded-lg text-xs font-mono tracking-wider text-primary/80 border border-primary/10">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </AnimateOnScroll>
  </div>
);

/** Quatre caractéristiques du projet */
const ProjectStats = ({ items }: { items: { value: string; label: string }[] }) => (
  <AnimateOnScroll>
    <StaggerContainer className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
      {items.map((stat) => (
        <StaggerItem key={stat.label}>
          <div className="h-full text-center p-6 rounded-xl glass-subtle border border-border hover:border-primary/50 transition-all duration-500 group">
            <div className="text-xl font-bold text-primary font-display mb-2 group-hover:scale-110 transition-transform duration-300">{stat.value}</div>
            <div className="text-xs text-muted-foreground uppercase tracking-wider">{stat.label}</div>
          </div>
        </StaggerItem>
      ))}
    </StaggerContainer>
  </AnimateOnScroll>
);

const PortfolioPage = () => (
  <>
    {/* En-tête : le titre à gauche, le nombre de projets à droite */}
    <section className="py-24 pt-36 px-4 border-b border-border halo-soft">
      <div className="container max-w-6xl">
        <div className="grid md:grid-cols-[1fr_auto] gap-12 items-end">
          <AnimateOnScroll animation="fadeLeft">
            <div>
              <h1 className="text-5xl md:text-7xl font-bold mb-6">
                Projets <span className="text-primary">récents</span>
              </h1>
              <p className="text-muted-foreground text-lg max-w-xl">
                Chaque projet est une aventure. Voici le premier chapitre.
              </p>
            </div>
          </AnimateOnScroll>

          <AnimateOnScroll animation="fadeRight">
            <div className="glass-subtle border border-border rounded-xl p-6 text-center min-w-[160px]">
              <div className="text-4xl font-bold text-primary font-display mb-1">2</div>
              <div className="text-xs text-muted-foreground uppercase tracking-wider">Projets réalisés</div>
            </div>
          </AnimateOnScroll>
        </div>
      </div>
    </section>

    {/* Projet phare : Sarah Rebai */}
    <section className="py-28 px-4">
      <div className="container max-w-6xl">
        <ProjectIntro badge="Projet phare • 2026" badgeClassName="text-primary/80" title="Sarah Rebai">
          Collaboration avec Sarah Rebai, artiste musicale, pour créer un site qui reflète son univers.
        </ProjectIntro>
        <BrowserMockup
          url="https://sarahrebai.netlify.app/"
          image={portfolioMockup}
          alt="Sarah Rebai — Site web portfolio"
          cta="Voir le site en ligne →"
          background="bg-[#0d0d0d]"
        />
        <ProjectDetails objectives={SARAH.objectives} doneTitle="Ce que j'ai livré" done={SARAH.done} tags={SARAH.tags} />
        <ProjectStats items={SARAH.stats} />

        {/* Le mot de la cliente */}
        <AnimateOnScroll>
          <figure className="glass-subtle rounded-2xl p-8 sm:p-10 max-w-3xl mx-auto mt-20">
            <Quote className="w-8 h-8 text-primary mb-6" aria-hidden="true" />
            <blockquote className="text-lg sm:text-xl leading-relaxed">
              Professionnel, réactif et créatif. Arkaniz a parfaitement compris ma vision et l'a traduite en un site élégant et fonctionnel. Le projet a été livré en 2 semaines, exactement comme prévu.
            </blockquote>
            <figcaption className="mt-8 flex items-center gap-4">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/10 font-mono text-sm font-bold text-primary"
                aria-hidden="true"
              >
                SR
              </span>
              <span>
                <span className="block font-mono text-sm font-bold uppercase tracking-[0.04em]">Sarah Rebai</span>
                <span className="block text-sm text-muted-foreground">Artiste musicale</span>
              </span>
            </figcaption>
          </figure>
        </AnimateOnScroll>
      </div>
    </section>

    {/* Projet personnel : LeveLaunch */}
    <section className="py-28 px-4 border-t border-border">
      <div className="container max-w-6xl">
        <ProjectIntro badge="Projet personnel • 2026" badgeClassName="text-primary/90" title="LeveLaunch">
          Plateforme de financement participatif pour créateurs de jeux vidéo et courts-métrages indépendants.
        </ProjectIntro>
        <BrowserMockup
          url="https://levelaunch.arkaniz.workers.dev/"
          image={levelaunchMockup}
          alt="LeveLaunch — Plateforme crowdfunding créateurs indépendants"
          cta="Explorer la démo →"
          background="bg-black"
        />
        <ProjectDetails objectives={LEVELAUNCH.objectives} doneTitle="Ce que j'ai construit" done={LEVELAUNCH.done} tags={LEVELAUNCH.tags} />
        <ProjectStats items={LEVELAUNCH.stats} />
      </div>
    </section>
  </>
);

export default PortfolioPage;
