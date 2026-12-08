import { Fragment } from "react";

/**
 * Découpe un texte en mots (.w) et en lettres (.c). Le moteur fait clignoter chaque lettre en 0 et en 1
 * avant de la poser ; « data-o » garde la lettre d'origine.
 */
export function Chars({ text }: { text: string }) {
  return (
    <>
      {text.split(" ").map((word, i) => (
        <Fragment key={i}>
          {i > 0 && " "}
          <span className="w">
            {Array.from(word).map((letter, j) => (
              <span className="c" data-o={letter} key={j}>
                {letter}
              </span>
            ))}
          </span>
        </Fragment>
      ))}
    </>
  );
}

/**
 * Texte à décoder, sur une ou plusieurs lignes. Les lecteurs d'écran reçoivent le texte entier, une seule fois,
 * et non lettre par lettre.
 */
export function Decoded({ lines }: { lines: string[] }) {
  return (
    <>
      <span aria-hidden="true">
        {lines.map((line, i) => (
          <Fragment key={i}>
            {i > 0 && (
              <>
                {" "}
                <br />
              </>
            )}
            <Chars text={line} />
          </Fragment>
        ))}
      </span>
      <span className="sr">{lines.join(" ")}</span>
    </>
  );
}
