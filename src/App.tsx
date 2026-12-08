import { lazy, Suspense, type ReactNode } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Layout from "./components/Layout";
import { ErrorBoundary, PageError } from "./components/ErrorBoundary";
import { useConsoleEgg } from "./hooks/use-console-egg";
import { orReloadOnce } from "./lib/stale-page-reload";

// L'accueil est la page d'arrivée : il est chargé d'emblée.
import Home from "./pages/Home";

// Les autres pages ne sont chargées qu'à la demande. Si le fichier de l'une d'elles manque
// (site mis à jour pendant la visite), « orReloadOnce » recharge le site une fois.
const PortfolioPage = lazy(orReloadOnce(() => import("./pages/PortfolioPage")));
const FaqPage = lazy(orReloadOnce(() => import("./pages/FAQPage")));
const MentionsLegales = lazy(orReloadOnce(() => import("./pages/MentionsLegales")));
const CGV = lazy(orReloadOnce(() => import("./pages/CGV")));
const Confidentialite = lazy(orReloadOnce(() => import("./pages/Confidentialite")));
const NotFound = lazy(orReloadOnce(() => import("./pages/NotFound")));

// Éléments secondaires, présents sur toutes les pages et chargés après le premier affichage. Pas de rechargement
// pour eux : un bloqueur de publicité qui refuse le fichier du bandeau cookies le refuserait à chaque visite.
const CustomCursor = lazy(() => import("./components/CustomCursor"));
const KonamiCode = lazy(() => import("./components/KonamiCode"));
const CookieConsent = lazy(() => import("./components/CookieConsent"));

// Un élément secondaire : si son fichier ne se charge pas, le site reste en place sans lui.
const Optional = ({ children }: { children: ReactNode }) => (
  <ErrorBoundary fallback={null}>
    <Suspense fallback={null}>{children}</Suspense>
  </ErrorBoundary>
);

// Les pages du site. Si l'une d'elles ne peut pas s'afficher, un message la remplace au lieu d'une page vide ;
// dès que le visiteur change d'adresse, l'affichage normal reprend.
const Pages = () => {
  const { pathname } = useLocation();

  return (
    <ErrorBoundary fallback={<PageError />} resetKey={pathname}>
      <Suspense fallback={<div className="min-h-screen bg-background" />}>
        <Routes>
          {/* L'accueil occupe toute la page, sans l'en-tête ni le pied des autres pages. */}
          <Route path="/" element={<Home />} />
          <Route element={<Layout />}>
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/faq" element={<FaqPage />} />
            <Route path="/mentions-legales" element={<MentionsLegales />} />
            <Route path="/cgv" element={<CGV />} />
            <Route path="/confidentialite" element={<Confidentialite />} />
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
};

const App = () => {
  useConsoleEgg();

  return (
    <BrowserRouter>
      <Pages />

      {/* Chacun à part : celui qui ne se charge pas n'emporte pas les autres. */}
      <Optional>
        <CustomCursor />
      </Optional>
      <Optional>
        <KonamiCode />
      </Optional>
      <Optional>
        <CookieConsent />
      </Optional>
    </BrowserRouter>
  );
};

export default App;
