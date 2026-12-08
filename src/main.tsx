import { createRoot } from "react-dom/client";
// Les styles communs d'abord : ceux des pages, chargés par App, passent ainsi après eux.
import "./index.css";
import App from "./App.tsx";
import { installAnalyticsGate } from "./lib/analytics-gate";

installAnalyticsGate();

createRoot(document.getElementById("root")!).render(<App />);
