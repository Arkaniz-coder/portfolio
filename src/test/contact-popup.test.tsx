import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import Layout from "@/components/Layout";

// Le pied de page fait apparaître ses blocs au défilement ; l'environnement des tests n'a pas cet outil du navigateur.
beforeAll(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() {
        return [];
      }
    },
  );
  vi.spyOn(window, "scrollTo").mockImplementation(() => {});
});
afterAll(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// Une page intérieure, dans son cadre : en-tête, pied de page et bouton de contact.
const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/faq"]}>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/faq" element={<h1>Questions</h1>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );

const openContact = () => {
  const button = screen.getByRole("button", { name: "Contact" });
  button.focus();
  fireEvent.click(button);
  return button;
};

describe("fenêtre de contact", () => {
  afterEach(cleanup);

  it("s'ouvre avec le bouton de contact", () => {
    renderPage();
    openContact();
    expect(screen.getByText("Un projet en tête ?")).toBeInTheDocument();
  });

  it("se referme avec la touche Échap", () => {
    renderPage();
    openContact();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByText("Un projet en tête ?")).toBeNull();
  });

  it("rend alors le clavier au bouton de contact", () => {
    renderPage();
    const button = openContact();
    screen.getAllByRole("link", { name: /whatsapp/i }).at(-1)?.focus();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(document.activeElement).toBe(button);
  });

  it("ignore les autres touches", () => {
    renderPage();
    openContact();
    fireEvent.keyDown(window, { key: "Enter" });
    expect(screen.getByText("Un projet en tête ?")).toBeInTheDocument();
  });
});
