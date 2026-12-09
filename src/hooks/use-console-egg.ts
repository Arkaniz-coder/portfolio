import { useEffect } from "react";
import { WHATSAPP } from "@/lib/contact";

// Une seule fois par visite, quelle que soit la page d'arrivée.
let shown = false;

/** Easter egg 4/5 : un message pour qui ouvre la console du navigateur. */
export const useConsoleEgg = () => {
  useEffect(() => {
    if (shown) return;
    shown = true;
    const style = (size: number, weight = "normal") => `color: #ff8a3d; font-size: ${size}px; font-weight: ${weight};`;
    console.log("%c🔍 Easter egg 4/5 trouvé !", style(18, "bold"));
    console.log(
      "%cTu fouilles dans la console ? Bien joué. Plus qu'un seul à trouver... N'oublie pas le screenshot !",
      style(14),
    );
    console.log("%c→ " + WHATSAPP.replace("https://", ""), style(12));
  }, []);
};
