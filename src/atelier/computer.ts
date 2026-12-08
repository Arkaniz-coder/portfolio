import gsap from "gsap";
import {
  ACESFilmicToneMapping,
  AmbientLight,
  BoxGeometry,
  CanvasTexture,
  CylinderGeometry,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  PointLight,
  Scene,
  SRGBColorSpace,
  WebGLRenderer,
  type Material,
  type Object3D,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { COIN_SLOT, CONTENT, DRIVE, GLASS, MEDIA, POSES } from "./content";
import type { Stage } from "./engine";
import { clamp, lerp, smooth } from "./math";

/* Ordinateur 3D de la méthode. Ce fichier, avec la bibliothèque 3D, n'est chargé qu'après le reste de la page.
   L'ordinateur tourne selon l'avancement P : il avale une disquette (étape 1), affiche le logo (étape 2),
   puis reçoit une pièce (étape 3). */

const COIN_ART = [
  "....RRRRRR....",
  "..RRFFFFFFRR..",
  ".RFHHFFFFFFFR.",
  ".RFHFFRRRFFFR.",
  "RFFHFRFFFRFFFR",
  "RFFFFRFFFRFFFR",
  "RFFFFRRRRRFFFR",
  "RFFFFRFFFRFFFR",
  "RFFFFRFFFRFFFR",
  ".RFFFRFFFRFFR.",
  ".RFFFFFFFFFFR.",
  "..RRFFFFFFRR..",
  "....RRRRRR....",
];
const COIN_COLORS: Record<string, string> = { R: "#c2500e", F: "#ffb347", H: "#fff0c9" };
const mono = (weight: number, size: number) => `${weight} ${size}px "Sometype Mono", ui-monospace, monospace`;

type Screen = "load" | "logo" | "coin";

function poseAt(P: number) {
  const p = clamp(P, POSES[0].p, POSES[POSES.length - 1].p);
  let i = 0;
  while (i < POSES.length - 2 && p > POSES[i + 1].p) i++;
  const a = POSES[i];
  const b = POSES[i + 1];
  const t = smooth((p - a.p) / (b.p - a.p));
  return { ry: lerp(a.ry, b.ry, t), rx: lerp(a.rx, b.rx, t), y: lerp(a.y, b.y, t), s: lerp(a.s, b.s, t) };
}
// disquette : flotte jusqu'à P 0,55, à moitié engagée à P 1, avalée à P 1,6
const floppyAt = (P: number) => (P < 0.55 ? 0 : P < 1 ? (0.5 * (P - 0.55)) / 0.45 : P < 1.6 ? 0.5 + (0.5 * (P - 1)) / 0.6 : 1);
// pièce : tombe entre P 2,35 et P 3
const coinAt = (P: number) => clamp((P - 2.35) / 0.65);
const screenAt = (P: number): Screen => (P >= 2.6 ? "coin" : P >= 1.55 ? "logo" : "load");

/* Rectangle à coins ronds ; sur un navigateur ancien, les coins restent droits. */
function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, radius: number | number[]) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, radius);
  else c.rect(x, y, w, h);
}

/* Libère la mémoire vidéo d'un objet 3D et de tout ce qu'il contient. */
function free(object: Object3D) {
  object.traverse((child) => {
    const mesh = child as Mesh;
    mesh.geometry?.dispose();
    const materials: Material[] = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    materials.forEach((material) => {
      Object.values(material).forEach((value) => {
        if (value && (value as { isTexture?: boolean }).isTexture) value.dispose();
      });
      material.dispose();
    });
  });
}

/**
 * Dessine l'ordinateur dans `wrap`. Renvoie la fonction qui l'arrête et libère tout.
 * Si le navigateur ne sait pas l'afficher, la zone est simplement masquée.
 */
export function startComputer(wrap: HTMLElement, stage: Stage): () => void {
  const { calm } = stage;
  const off = () => wrap.setAttribute("data-off", "");

  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    off();
    return () => wrap.removeAttribute("data-off");
  }
  wrap.append(canvas);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new Scene();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const reflections = pmrem.fromScene(room, 0.04);
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.55;

  const light = (color: string, intensity: number, x: number, y: number, z: number) => {
    const l = new DirectionalLight(color, intensity);
    l.position.set(x, y, z);
    scene.add(l);
  };
  light("#ffe1c4", 2.4, -1.6, 2.4, 2.2); // principale
  light("#ff8a3d", 2.2, 2.2, 1.2, -1.8); // contre-jour orange
  light("#ff9d5c", 0.6, 1.5, -0.4, 2); // débouchage
  scene.add(new AmbientLight("#6b3a20", 0.6));

  const camera = new PerspectiveCamera(26, 1, 0.1, 30);

  // pc (tourne et flotte) ⊃ raw (recentre le modèle) ⊃ modèle + accessoires, dans le repère du fichier
  const pc = new Group();
  pc.rotation.order = "YXZ";
  pc.visible = false;
  scene.add(pc);
  const raw = new Group();
  raw.position.set(0.004, -0.2985, -0.045);
  pc.add(raw);

  /* Écran vivant : un canevas 640 × 400 plaqué sur le verre bombé */
  const face = document.createElement("canvas");
  face.width = 640;
  face.height = 400;
  const g = face.getContext("2d");
  const faceTex = new CanvasTexture(face);
  faceTex.colorSpace = SRGBColorSpace;
  faceTex.anisotropy = 4;
  const glassGeo = new PlaneGeometry(GLASS.w, GLASS.h, 24, 16);
  const points = glassGeo.attributes.position;
  for (let i = 0; i < points.count; i++) points.setZ(i, GLASS.depth(points.getX(i), points.getY(i)) + GLASS.lift);
  const glass = new Mesh(glassGeo, new MeshBasicMaterial({ map: faceTex, transparent: true, toneMapped: false }));
  glass.position.set(...GLASS.origin);
  glass.rotation.x = -GLASS.tilt;
  raw.add(glass);

  const glow = new PointLight("#ff6a1a", 0.45, 1.4, 1.6);
  glow.position.set(GLASS.origin[0], GLASS.origin[1] - 0.05, 0.35);
  raw.add(glow);

  /* Disquette : volet métallique côté lecteur, étiquette côté visiteur */
  const labelCanvas = document.createElement("canvas");
  labelCanvas.width = 448;
  labelCanvas.height = 464;
  const labelTex = new CanvasTexture(labelCanvas);
  labelTex.colorSpace = SRGBColorSpace;
  labelTex.anisotropy = 4;
  function drawLabel() {
    const c = labelCanvas.getContext("2d");
    if (!c) return;
    c.fillStyle = "#1c1a19";
    c.fillRect(0, 0, 448, 464);
    const metal = c.createLinearGradient(0, 0, 0, 150);
    metal.addColorStop(0, "#c4c1bb");
    metal.addColorStop(0.5, "#8f8c87");
    metal.addColorStop(1, "#aeaba5");
    c.fillStyle = metal;
    c.fillRect(118, 0, 212, 150);
    c.fillStyle = "#1c1a19";
    c.fillRect(248, 22, 50, 104);
    c.fillStyle = "#ff8a3d";
    roundRect(c, 40, 198, 368, 236, 8);
    c.fill();
    c.fillStyle = "#f2ede6";
    roundRect(c, 40, 198, 368, 66, [8, 8, 0, 0]);
    c.fill();
    c.fillStyle = "#101010";
    c.textBaseline = "alphabetic";
    c.font = mono(700, 42);
    c.fillText(CONTENT.floppy[0], 58, 246);
    c.font = mono(700, 36);
    c.fillText(CONTENT.floppy[1], 58, 330);
    c.font = mono(500, 28);
    c.fillText(CONTENT.floppy[2], 58, 388);
    labelTex.needsUpdate = true;
  }
  const plastic = new MeshStandardMaterial({ color: "#1c1a19", roughness: 0.55 });
  const labelled = new MeshStandardMaterial({ map: labelTex, roughness: 0.55 });
  const floppy = new Mesh(new BoxGeometry(0.112, 0.0045, 0.116), [plastic, plastic, labelled, plastic, plastic, plastic]);
  raw.add(floppy);

  /* Pièce et fente, sur le dessus de l'écran */
  const coinGeo = new CylinderGeometry(0.042, 0.042, 0.008, 40);
  coinGeo.rotateX(Math.PI / 2); // debout sur la tranche, face au visiteur
  const coin = new Mesh(coinGeo, new MeshStandardMaterial({ color: "#f2b23a", metalness: 1, roughness: 0.28, emissive: "#3a1200" }));
  coin.visible = false;
  raw.add(coin);
  const slot = new Group();
  slot.position.set(COIN_SLOT.x, COIN_SLOT.y, COIN_SLOT.z);
  slot.rotation.x = COIN_SLOT.tilt;
  slot.add(new Mesh(new BoxGeometry(0.11, 0.004, 0.03), new MeshStandardMaterial({ color: "#8d877f", roughness: 0.6 })));
  const hole = new Mesh(new BoxGeometry(0.092, 0.005, 0.011), new MeshBasicMaterial({ color: "#050403" }));
  hole.position.y = 0.0004;
  slot.add(hole);
  raw.add(slot);

  let mode: Screen = "load";
  let glitch = 0;

  function drawFace(t: number) {
    if (!g) return;
    const W = 640;
    const H = 400;
    const words = CONTENT.screen;
    g.save();
    g.clearRect(0, 0, W, H);
    roundRect(g, 6, 6, W - 12, H - 12, 46);
    g.clip();
    const bg = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, 380);
    bg.addColorStop(0, "#4a1a06");
    bg.addColorStop(1, "#120400");
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);

    g.fillStyle = "#ffb36b";
    g.shadowColor = "#ff5a10";
    g.shadowBlur = 14;
    g.textBaseline = "alphabetic";
    g.textAlign = "left";

    if (mode === "load") {
      g.font = mono(700, 42);
      g.fillText(words.load[0], 104, 140);
      g.fillText(words.load[1], 104, 200);
      if (calm || Math.floor(t * 2) % 2 === 0) g.fillRect(106, 228, 24, 8);
      g.globalAlpha = 0.7;
      g.font = mono(500, 20);
      g.fillText(words.load[2], 106, 318);
      g.globalAlpha = 1;
    } else if (mode === "logo") {
      g.textAlign = "center";
      g.font = mono(700, 82);
      g.fillText(words.logo[0], W / 2, 205);
      g.globalAlpha = 0.75;
      g.font = mono(500, 22);
      g.fillText(words.logo[1], W / 2, 252);
      g.globalAlpha = 1;
      // quatre barres penchées : l'indicateur d'étape des panneaux
      g.save();
      g.translate(W / 2, 300);
      g.transform(1, 0, -0.5, 1, 0, 0);
      for (let i = 0; i < 4; i++) g.fillRect(-60.5 + i * 33, -13, 22, 26);
      g.restore();
    } else {
      const tt = calm ? 0 : t;
      // flammes en pixels
      g.shadowBlur = 0;
      const cell = 13;
      const cols = 22;
      const x0 = W / 2 - (cols * cell) / 2;
      for (let i = 0; i < cols; i++) {
        const d = (i + 0.5 - cols / 2) / (cols / 2);
        const rows = Math.max(0, Math.round((1 - d * d) * (9 + 3 * Math.sin(9 * tt + 1.7 * i) + 2 * Math.sin(13.3 * tt + 0.6 * i))));
        for (let k = 0; k < rows; k++) {
          g.fillStyle = k < rows * 0.34 ? "#ffd27a" : k < rows * 0.7 ? "#ff8a3d" : "#d8380c";
          g.fillRect(x0 + i * cell, 322 - (k + 1) * cell, cell - 1, cell - 1);
        }
      }
      // pièce 14 × 13, en pixels de 12
      const px = 12;
      const left = W / 2 - 7 * px;
      const top = 196 - 6.5 * px + Math.round(2 * Math.sin(3 * tt));
      COIN_ART.forEach((row, r) => {
        for (let c = 0; c < row.length; c++) {
          if (row[c] === ".") continue;
          g.fillStyle = COIN_COLORS[row[c]];
          g.fillRect(left + c * px, top + r * px, px, px);
        }
      });
      g.fillStyle = "#ffb36b";
      g.shadowBlur = 14;
      g.textAlign = "center";
      g.font = mono(700, 26);
      g.fillText(words.coin, W / 2, 356);
    }

    // lignes de balayage, vignette, puis parasites au changement d'image
    g.shadowBlur = 0;
    g.fillStyle = "rgba(0, 0, 0, .3)";
    for (let y = (calm ? 0 : (t * 30) % 4) - 4; y < H; y += 4) g.fillRect(0, y, W, 1.6);
    const vignette = g.createRadialGradient(W / 2, H / 2, 120, W / 2, H / 2, 400);
    vignette.addColorStop(0, "rgba(0, 0, 0, 0)");
    vignette.addColorStop(1, "rgba(0, 0, 0, .6)");
    g.fillStyle = vignette;
    g.fillRect(0, 0, W, H);
    if (glitch > 0.03) {
      for (let i = 0; i < 10; i++) {
        g.fillStyle = `rgba(255, 138, 61, ${(0.6 * glitch * Math.random()).toFixed(3)})`;
        g.fillRect(Math.random() * W - 80, Math.random() * H, 90 + Math.random() * 380, 2 + Math.random() * 12 * glitch);
      }
      glitch *= 0.9;
    }
    g.restore();
    faceTex.needsUpdate = true;
  }

  /* Cadrage : la distance dépend du format de la zone */
  let sized = false;
  function resize() {
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const aspect = w / h;
    const distance = stage.mobile ? (aspect >= 1 ? 2.75 : 3) : aspect < 0.75 ? 3.45 : 3.05;
    camera.aspect = aspect;
    camera.position.set(0, 0.34 * distance, distance);
    camera.lookAt(0, stage.mobile ? -0.02 : -0.03, 0);
    camera.updateProjectionMatrix();
    sized = true;
  }
  const watcher = new ResizeObserver(() => {
    sized = false;
  });
  watcher.observe(wrap);

  const now = { ry: 0, rx: 0, y: 0, s: 1, floppy: 0, coin: 0 };
  let primed = false;
  let lastFace = -1;
  let loaded = false;
  let over = false;

  const draw = (time: number, dt: number) => {
    // rien à dessiner hors écran, ni tant que l'ordinateur n'est pas entré
    if (!loaded || !stage.visible || stage.P < -0.05) return;
    if (!sized) resize();
    const P = stage.P;
    const goal = { ...poseAt(P), floppy: floppyAt(P), coin: coinAt(P) };
    if (!primed) {
      Object.assign(now, goal);
      primed = true;
    }
    // amortissement indépendant de la cadence ; la disquette et la pièce suivent un peu plus vite
    const k = calm ? 1 : 1 - Math.pow(1 - 0.085, Math.min(dt, 100) / 16.7);
    const quick = Math.min(1, k * 1.3);
    now.ry += (goal.ry - now.ry) * k;
    now.rx += (goal.rx - now.rx) * k;
    now.y += (goal.y - now.y) * k;
    now.s += (goal.s - now.s) * k;
    now.floppy += (goal.floppy - now.floppy) * quick;
    now.coin += (goal.coin - now.coin) * quick;

    const float = calm ? 0 : 1;
    pc.rotation.set(now.rx, now.ry, 0.012 * Math.sin(0.9 * time) * float);
    pc.position.y = now.y + 0.012 * Math.sin(1.4 * time) * float;
    pc.scale.setScalar(now.s);

    // disquette : h = hauteur de vol (1 → 0), ins = enfoncement dans le lecteur (0 → 1)
    const h = 1 - clamp(2 * now.floppy);
    const ins = clamp(2 * (now.floppy - 0.5));
    floppy.visible = now.floppy < 0.995;
    floppy.position.set(DRIVE.x, DRIVE.y + 0.13 * h + 0.008 * Math.sin(2 * time) * h * float, DRIVE.mouth + 0.058 + 0.16 * h - 0.136 * ins);
    floppy.rotation.set(0.55 * h, -0.35 * h, 0.12 * h);

    // pièce : chute accélérée (progression au carré), six radians de vrille, puis elle disparaît dans la fente
    const c = now.coin;
    coin.visible = c > 0.004 && c < 0.996;
    coin.position.set(COIN_SLOT.x, COIN_SLOT.y - 0.05 + 0.392 * (1 - c * c), COIN_SLOT.z);
    coin.rotation.y = 6 * (1 - c);

    const next = screenAt(P);
    if (next !== mode) {
      mode = next;
      glitch = calm ? 0 : 1;
      lastFace = -1;
    }
    if (time - lastFace > 1 / 24) {
      lastFace = time;
      drawFace(time);
    }
    glow.intensity = 0.45 + (calm ? 0 : 0.1 * Math.sin(7 * time)) + 0.9 * glitch;

    renderer.render(scene, camera);
  };
  gsap.ticker.add(draw);

  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  loader.load(
    MEDIA.model,
    (gltf) => {
      if (over) {
        free(gltf.scene);
        return;
      }
      raw.add(gltf.scene);
      pc.visible = true;
      loaded = true;
    },
    undefined,
    () => {
      if (!over) off();
    },
  );

  // l'étiquette et l'écran attendent la police
  drawLabel();
  document.fonts.load(mono(700, 42), "ARKANIZ").then(drawLabel, drawLabel);

  return () => {
    over = true;
    gsap.ticker.remove(draw);
    watcher.disconnect();
    free(scene);
    room.dispose();
    reflections.dispose();
    pmrem.dispose();
    renderer.dispose();
    renderer.forceContextLoss(); // rend tout de suite la carte graphique au navigateur
    canvas.remove();
    wrap.removeAttribute("data-off");
  };
}
