import { Component, type ReactNode } from "react";
import { WHATSAPP } from "@/lib/contact";

type Props = {
  children: ReactNode;
  /** Ce qui s'affiche à la place des enfants quand leur affichage échoue. */
  fallback: ReactNode;
  /** Quand cette valeur change (le visiteur a changé de page), l'affichage normal est retenté. */
  resetKey?: string;
};

type State = { failed: boolean };

// Rattrape une erreur d'affichage de ses enfants. Sans lui, React retire tout le site de l'écran
// à la première erreur, et le visiteur reste devant une page vide.
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidUpdate(previous: Props) {
    if (this.state.failed && previous.resetKey !== this.props.resetKey) this.setState({ failed: false });
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const ACTION = "font-mono text-sm uppercase tracking-[0.08em] underline underline-offset-4";

// Message affiché quand une page ne peut pas s'afficher. Les deux premières sorties rechargent le site en entier :
// le visiteur repart ainsi de la version en ligne. Si rien n'y fait, il peut toujours écrire.
export const PageError = () => (
  <div className="flex min-h-screen items-center justify-center bg-background px-4">
    <div className="text-center">
      <p className="label-mono mb-4 text-center">Erreur</p>
      <h1 className="mb-4 text-4xl md:text-5xl font-bold">Cette page n'a pas pu s'afficher</h1>
      <p className="mb-8 text-muted-foreground">Vous pouvez recharger la page, revenir à l'accueil ou m'écrire directement.</p>
      <div className="flex flex-col items-center gap-4">
        <button type="button" onClick={() => window.location.reload()} className={`${ACTION} text-primary hover:text-primary/80`}>
          Recharger la page
        </button>
        <a href="/" className={`${ACTION} text-muted-foreground hover:text-foreground`}>
          Retour à l'accueil
        </a>
        <a href={WHATSAPP} target="_blank" rel="noopener noreferrer" className={`${ACTION} text-muted-foreground hover:text-foreground`}>
          Écrire sur WhatsApp
        </a>
      </div>
    </div>
  </div>
);
