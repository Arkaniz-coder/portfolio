import Atelier from "@/atelier/Atelier";
import EasterEggToast from "@/components/EasterEggToast";
import { EGG_TOASTS, useClickCount, useEasterEgg } from "@/hooks/use-easter-egg";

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

      <EasterEggToast {...EGG_TOASTS.logo} show={logoEgg.show} onClose={logoEgg.close} />
      <EasterEggToast {...EGG_TOASTS.face} show={faceEgg.show} onClose={faceEgg.close} />
      <EasterEggToast {...EGG_TOASTS.dot} show={dotEgg.show} onClose={dotEgg.close} />
    </>
  );
};

export default Home;
