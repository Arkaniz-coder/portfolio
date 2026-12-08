import Atelier from "@/atelier/Atelier";
import EasterEggToast from "@/components/EasterEggToast";
import { useClickCount, useEasterEgg } from "@/hooks/use-easter-egg";

const Home = () => {
  const logoEgg = useEasterEgg();
  const faceEgg = useEasterEgg();
  const dotEgg = useEasterEgg();

  // Easter egg 1/5 : trois clics rapprochés sur le logo. Easter egg 3/5 : cinq clics sur le point du copyright.
  const onLogoClick = useClickCount(3, logoEgg.trigger, 500);
  const onDotClick = useClickCount(5, dotEgg.trigger);

  return (
    <>
      {/* Easter egg 2/5 : un clic sur le petit visage en pixels de la phrase de présentation. */}
      <Atelier onLogoClick={onLogoClick} onFaceClick={faceEgg.trigger} onDotClick={onDotClick} />

      <EasterEggToast
        show={logoEgg.show}
        emoji="🏆"
        eggNumber="1/5"
        message="Tu es persistant, j'aime ça ! Continue à fouiller..."
        onClose={logoEgg.close}
      />
      <EasterEggToast
        show={faceEgg.show}
        emoji="🎯"
        eggNumber="2/5"
        message="T'as l'œil ! Il en reste 3, bonne chance."
        onClose={faceEgg.close}
      />
      <EasterEggToast
        show={dotEgg.show}
        emoji="🔥"
        eggNumber="3/5"
        message="Bien joué ! Tu chauffes, encore 2 à trouver..."
        onClose={dotEgg.close}
      />
    </>
  );
};

export default Home;
