import { createRoot } from "react-dom/client";
// Les styles communs d'abord : ceux des pages, chargés par App, passent ainsi après eux.
import "./index.css";
import App from "./App.tsx";
import { installAnalyticsGate } from "./lib/analytics-gate";
import { startSite } from "./lib/stale-page-reload";

installAnalyticsGate();

// Le site ne démarre que si sa feuille de style est là (voir startSite).
void startSite(() => createRoot(document.getElementById("root")!).render(<App />));
