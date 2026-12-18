// Moteur de rendu : scène, caméra, contrôles, lumières et boucle d'animation.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { DEMI_TERRAIN } from '../city/layout.js';
import { surQualite } from '../core/qualite.js';

export function creerScene(conteneur) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setSize(conteneur.clientWidth, conteneur.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  conteneur.appendChild(renderer.domElement);

  const etiquettes = new CSS2DRenderer();
  etiquettes.setSize(conteneur.clientWidth, conteneur.clientHeight);
  etiquettes.domElement.className = 'calque-etiquettes';
  conteneur.appendChild(etiquettes.domElement);

  const scene = new THREE.Scene();
  const ciel = new THREE.Color('#a8d4f2');
  scene.background = ciel;
  scene.fog = new THREE.Fog(ciel, 900, 2000);

  const camera = new THREE.PerspectiveCamera(42, conteneur.clientWidth / conteneur.clientHeight, 3, 3500);
  camera.position.set(330, 420, 520);

  const controles = new OrbitControls(camera, renderer.domElement);
  controles.target.set(0, 0, 20);
  controles.enableDamping = true;
  controles.dampingFactor = 0.08;
  controles.maxPolarAngle = 1.38;
  controles.minDistance = 40;
  controles.maxDistance = 1300;
  controles.screenSpacePanning = false;
  controles.addEventListener('change', () => {
    // la caméra reste au-dessus de la ville
    const t = controles.target;
    t.x = THREE.MathUtils.clamp(t.x, -DEMI_TERRAIN, DEMI_TERRAIN);
    t.z = THREE.MathUtils.clamp(t.z, -DEMI_TERRAIN, DEMI_TERRAIN);
    t.y = 0;
  });

  // Lumières : ciel + soleil (le cycle jour/nuit les animera).
  const hemi = new THREE.HemisphereLight('#e3f1ff', '#6f7d52', 1.4);
  scene.add(hemi);
  const soleil = new THREE.DirectionalLight('#fff3dc', 2.6);
  soleil.position.set(-320, 520, 260);
  soleil.shadow.mapSize.set(2048, 2048);
  const ombre = soleil.shadow.camera;
  ombre.left = -480; ombre.right = 480; ombre.top = 480; ombre.bottom = -480;
  ombre.near = 50; ombre.far = 1600;
  soleil.shadow.bias = -0.0004;
  soleil.shadow.normalBias = 0.6;
  scene.add(soleil, soleil.target);

  surQualite((n) => {
    // les ombres sont gérées par le cycle jour/nuit (pas d'ombre la nuit)
    soleil.castShadow = n === 'haute';
    renderer.setPixelRatio(n === 'haute' ? Math.min(window.devicePixelRatio, 2) : 1);
  });

  const redimensionner = () => {
    const l = conteneur.clientWidth, h = conteneur.clientHeight;
    camera.aspect = l / h;
    camera.updateProjectionMatrix();
    renderer.setSize(l, h);
    etiquettes.setSize(l, h);
  };
  window.addEventListener('resize', redimensionner);

  // Boucle d'animation : chaque module s'abonne avec surMiseAJour(fn(dt, t)).
  const abonnes = [];
  const horloge = new THREE.Timer();
  horloge.connect(document); // ignore le temps passé onglet caché
  let ips = 60, cumul = 0, images = 0;
  renderer.setAnimationLoop((instant) => {
    horloge.update(instant);
    const dt = Math.min(horloge.getDelta(), 0.1);
    const t = horloge.getElapsed();
    for (const f of abonnes) f(dt, t);
    controles.update();
    renderer.render(scene, camera);
    etiquettes.render(scene, camera);
    cumul += dt; images++;
    if (cumul >= 1) { ips = images / cumul; cumul = 0; images = 0; }
  });

  return {
    renderer, scene, camera, controles, hemi, soleil,
    surMiseAJour: (f) => abonnes.push(f),
    ips: () => ips,
  };
}
