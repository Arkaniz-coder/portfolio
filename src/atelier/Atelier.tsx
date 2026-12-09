import { Fragment, memo, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { resetCookieConsent } from "@/lib/cookie-consent";
import { Chars, Decoded } from "./Chars";
import { CONTENT, MEDIA } from "./content";
import { startAtelier } from "./engine";
import "./atelier.css";

/* Le balisage est dessiné une seule fois : ensuite, seul le moteur (engine.ts) touche à ces éléments.
   Il les retrouve par leur attribut « data-at ». */

interface AtelierProps {
  /** clic sur le logo (en plus du retour en haut de page) */
  onLogoClick: () => void;
  /** clic sur le petit visage en pixels de la phrase de présentation */
  onFaceClick: () => void;
  /** clic sur le point final du copyright */
  onDotClick: () => void;
}

const Arrow = ({ to }: { to: "right" | "down" }) => (
  <svg className="ico" viewBox="0 0 16 16" aria-hidden="true">
    <path d={to === "right" ? "M2 8h11M9 4l4 4-4 4" : "M8 2v11M4 9l4 4 4-4"} />
  </svg>
);

const Face = () => (
  <svg className="face" viewBox="0 0 8 8" aria-hidden="true">
    <path fillRule="evenodd" d="M0 0h8v8H0zM1 1v6h6V1zM2 2h1v1H2zM5 2h1v1H5zM2 5h4v1H2z" />
  </svg>
);

/** Les quatre panneaux de la méthode. Ils sont rendus deux fois (bureau et mobile) ; le CSS n'en montre qu'un jeu. */
const Panels = () => (
  <>
    {CONTENT.steps.map((step, i) => {
      const n = i + 1;
      const total = CONTENT.steps.length;
      const last = n === total;
      const Label = n === 1 ? "h2" : "p";
      return (
        <article className="panel" key={step.word}>
          <Label className="panel__label" data-decode-scroll="0.0125" aria-hidden={n === 1 ? undefined : true}>
            <Decoded lines={["/ " + CONTENT.stepsLabel]} />
          </Label>
          <div className="panel__bar">
            <span className="slashes" role="img" aria-label={`Étape ${n} sur ${total}`}>
              {CONTENT.steps.map((_, k) => (
                <i className={k < n ? "on" : undefined} key={k} />
              ))}
            </span>
          </div>
          <button className="panel__next" type="button" data-go={last ? "realisations" : "step:" + (n + 1)} data-hover-scramble>
            <span>
              <Decoded lines={[last ? CONTENT.lastStep : CONTENT.nextStep]} />
            </span>{" "}
            <Arrow to="down" />
          </button>
          <div className="panel__rule" />
          <div className="panel__grid">
            <span className="panel__num">{String(n).padStart(2, "0")}</span>
            <div>
              <h3 className="panel__word" data-decode-scroll="0.1">
                <Decoded lines={[step.word]} />
              </h3>
              <p className="panel__copy" data-decode-scroll="0.0125">
                <Decoded lines={step.copy} />
              </p>
            </div>
          </div>
        </article>
      );
    })}
  </>
);

const Atelier = ({ onLogoClick, onFaceClick, onDotClick }: AtelierProps) => {
  const root = useRef<HTMLDivElement>(null);
  const [failure, setFailure] = useState<{ error: unknown } | null>(null);

  // Le moteur démarre quand la page est dans le document, et défait tout ce qu'il a posé quand on la quitte.
  useEffect(() => {
    if (!root.current) return;
    const report = (error: unknown) => setFailure({ error });
    try {
      return startAtelier(root.current, report);
    } catch (error) {
      report(error);
    }
  }, []);

  // Le moteur a rencontré une erreur : elle est relancée ici pour que le cadre d'erreur des pages (ErrorBoundary)
  // affiche son message, avec un moyen de recharger ou d'écrire, au lieu d'un écran de chargement figé.
  if (failure) throw failure.error;

  return (
    <div className="atelier" ref={root}>
      {/* Chargement */}
      <div className="loader" data-at="loader" aria-hidden="true">
        <div className="loader__in" data-at="loader-box">
          <div className="loader__row">
            <span className="loader__name">{CONTENT.brand}</span>
            <span className="loader__pct" data-at="loader-pct">
              0%
            </span>
          </div>
          <div className="loader__bar" data-at="loader-bar">
            {Array.from({ length: 25 }, (_, i) => (
              <i key={i} />
            ))}
          </div>
          <p className="loader__word" data-at="loader-word">
            {CONTENT.loaderStart}
          </p>
        </div>
      </div>

      {/* Logo fixe, visible sur toutes les sections (un clic ramène tout en haut) */}
      <header className="nav">
        <a className="nav__brand" href="/" data-go="top" onClick={onLogoClick}>
          <span className="nav__logo" data-decode="0.04">
            <Decoded lines={[CONTENT.brand]} />
          </span>
          <span className="nav__label" data-decode="0.0125">
            <Decoded lines={CONTENT.role} />
          </span>
        </a>
      </header>

      {/* 1. Accueil : calque fixe au-dessus de la scène. Rien à cliquer : c'est le défilement qui fait avancer la caméra.
             Les vidéos reçoivent leur adresse du moteur, qui ne les charge que si elles vont servir. */}
      <div className="home" data-at="home">
        <div className="home__loop">
          <video data-at="v-loop" poster={MEDIA.poster} muted loop playsInline preload="none" disablePictureInPicture disableRemotePlayback />
          <div className="home__grain" />
        </div>

        <pre className="home__boot" data-at="boot" aria-hidden="true" />

        <p className="home__corner" data-decode="0.0125">
          <Decoded lines={CONTENT.corner} />
        </p>

        <div className="home__rule" />

        {/* Plongée dans l'écran, et la même séquence filmée à l'envers pour reculer quand on remonte */}
        <div className="home__dive" data-at="dive">
          <video data-at="v-dive" muted playsInline preload="none" disablePictureInPicture disableRemotePlayback />
          <video data-at="v-back" muted playsInline preload="none" disablePictureInPicture disableRemotePlayback />
          <div className="home__shade" data-at="shade" />
        </div>
      </div>

      <main>
        {/* l'accueil n'affiche pas de grand titre : celui-ci reste pour les lecteurs d'écran et le référencement */}
        <h1 className="sr">{CONTENT.seoTitle}</h1>

        {/* 2. L'écran : message, puis méthode avec l'ordinateur 3D */}
        <div className="stage-wrap">
          <div className="stage" data-at="stage">
            <div className="crt-bg" />
            <div className="crt-glow" />

            <div className="about" data-at="about">
              <p className="about__text" data-at="about-text">
                <span aria-hidden="true">
                  <strong>
                    <Chars text="Arkaniz" />
                  </strong>{" "}
                  <Arrow to="right" /> <Chars text="transforme votre" />{" "}
                  <span className="about__egg cursor-pointer" onClick={onFaceClick}>
                    <Face />
                  </span>{" "}
                  <Chars text="idée" /> <Arrow to="right" /> <Chars text="en site web pensé pour vos clients." />
                </span>
                <span className="sr">{CONTENT.statement}</span>
              </p>
            </div>

            {/* l'ordinateur 3D : le moteur y pose son propre canevas, puis le retire en partant */}
            <div className="scene" data-at="scene" />

            <div className="track" data-at="track">
              <div className="track__in" data-at="track-in">
                <Panels />
              </div>
            </div>
          </div>

          <div className="stage-scroll">
            {/* distance de défilement pendant laquelle la caméra avance vers l'écran, puis temps de lecture du message */}
            <div className="stage-dive" data-at="dive-run" />
            <div className="stage-spacer" />
            <section className="how" data-at="how" aria-label={CONTENT.stepsLabel}>
              <Panels />
            </section>
          </div>
        </div>

        {/* 3. Réalisations */}
        <section className="credits" data-at="credits">
          <h2 className="credits__title" data-decode-scroll="0.06">
            <Decoded lines={[CONTENT.showcaseTitle]} />
          </h2>

          <div className="marquee" data-at="marquee" aria-label="Technologies utilisées">
            <div className="marquee__strip" data-at="marquee-strip">
              {/* la même liste, répétée pour couvrir la largeur de l'écran ; seule la première est lue */}
              {Array.from({ length: 4 }, (_, copy) => (
                <div className="marquee__set" aria-hidden={copy > 0 ? true : undefined} key={copy}>
                  {CONTENT.marquee.map((word) => (
                    <Fragment key={word}>
                      <span>{word}</span>
                      <i aria-hidden="true">/</i>
                    </Fragment>
                  ))}
                </div>
              ))}
            </div>
          </div>

          <div className="carousel" data-at="carousel" role="group" aria-roledescription="carrousel" aria-label={CONTENT.showcaseTitle}>
            <div className="carousel__slider" data-at="slider">
              {CONTENT.projects.map((project) => (
                <a className="cell" href={project.href} target="_blank" rel="noopener noreferrer" draggable={false} key={project.title}>
                  <div className={project.call ? "poster poster--call" : "poster"}>
                    {project.call ? (
                      <p>
                        {project.call.map((line, i) => (
                          <span key={line}>
                            {i > 0 && <br />}
                            {line}
                          </span>
                        ))}
                      </p>
                    ) : (
                      <img src={project.image} alt={project.alt} draggable={false} />
                    )}
                  </div>
                  <div className="cell__meta">
                    <span>{project.title}</span>
                    <span>{project.kind}</span>
                  </div>
                </a>
              ))}
            </div>
          </div>

          <footer className="foot">
            <p>
              {CONTENT.footer.copyright}
              <span className="cursor-pointer" onClick={onDotClick}>
                .
              </span>
            </p>
            <nav aria-label="Pied de page">
              {CONTENT.footer.pages.map((page) => (
                <Link to={page.to} key={page.to}>
                  {page.label}
                </Link>
              ))}
              <button type="button" onClick={resetCookieConsent}>
                {CONTENT.footer.cookies}
              </button>
            </nav>
          </footer>
        </section>
      </main>
    </div>
  );
};

// Jamais redessiné en temps normal : les clics du parent arrivent par des fonctions stables.
export default memo(Atelier);
