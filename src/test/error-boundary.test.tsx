import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ErrorBoundary, PageError } from "@/components/ErrorBoundary";
import { WHATSAPP } from "@/lib/contact";

// Une page dont l'affichage échoue, comme le ferait un fichier de page introuvable.
const BrokenPage = (): never => {
  throw new Error("page en panne");
};

// Ces pannes sont voulues : on les marque comme traitées, pour qu'elles ne remplissent pas la sortie des tests.
const markHandled = (event: ErrorEvent) => event.preventDefault();

describe("page qui ne s'affiche pas", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    window.addEventListener("error", markHandled);
  });

  afterEach(() => {
    cleanup();
    window.removeEventListener("error", markHandled);
    vi.restoreAllMocks();
  });

  it("montre un message à la place d'une page vide", () => {
    render(
      <ErrorBoundary fallback={<PageError />}>
        <BrokenPage />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("propose de recharger la page ou de revenir à l'accueil", () => {
    render(
      <ErrorBoundary fallback={<PageError />}>
        <BrokenPage />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("button", { name: /recharger/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /accueil/i })).toHaveAttribute("href", "/");
  });

  it("donne aussi un moyen d'écrire, si recharger ne suffit pas", () => {
    render(
      <ErrorBoundary fallback={<PageError />}>
        <BrokenPage />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("link", { name: /whatsapp/i })).toHaveAttribute("href", WHATSAPP);
  });

  it("laisse le reste du site en place quand seul un élément secondaire échoue", () => {
    render(
      <>
        <p>contenu du site</p>
        <ErrorBoundary fallback={null}>
          <BrokenPage />
        </ErrorBoundary>
      </>,
    );
    expect(screen.getByText("contenu du site")).toBeInTheDocument();
  });

  it("n'intervient pas quand la page s'affiche normalement", () => {
    render(
      <ErrorBoundary fallback={<PageError />}>
        <p>page normale</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText("page normale")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /recharger/i })).toBeNull();
  });

  it("réaffiche le site quand le visiteur passe à une autre page", () => {
    const { rerender } = render(
      <ErrorBoundary fallback={<PageError />} resetKey="/portfolio">
        <BrokenPage />
      </ErrorBoundary>,
    );
    expect(screen.getByRole("button", { name: /recharger/i })).toBeInTheDocument();

    rerender(
      <ErrorBoundary fallback={<PageError />} resetKey="/faq">
        <p>page suivante</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText("page suivante")).toBeInTheDocument();
  });
});
