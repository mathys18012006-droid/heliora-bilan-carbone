// Cycle jour/nuit : course du soleil, couleurs du ciel, étoiles, lune,
// fenêtres et éclairage public qui s'allument le soir.
import * as THREE from 'three';
import { temps } from '../core/temps.js';
import { qualite } from '../core/qualite.js';
import { aleatoire } from '../core/construction.js';
import { COULEUR_VITRE_JOUR } from '../city/batiments/index.js';

const LEVER = 6, COUCHER = 20; // journée stylisée (printemps)

// Hauteur du soleil (-1 à 1) et angle de sa course.
export function soleilA(h) {
  if (h >= LEVER && h <= COUCHER) {
    const a = (Math.PI * (h - LEVER)) / (COUCHER - LEVER);
    return { a, e: 0.9 * Math.sin(a) };
  }
  const duree = 24 - (COUCHER - LEVER);
  const t = (((h - COUCHER) % 24) + 24) % 24 / duree;
  return { a: Math.PI + Math.PI * t, e: -0.6 * Math.sin(Math.PI * t) };
}

const lisse = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Palette du ciel selon la hauteur du soleil.
const PALIERS = [
  { e: -0.25, haut: '#050a1c', horizon: '#14223f', hemiCiel: '#2a3a66', hemiSol: '#0c1020', hemi: 0.35 },
  { e: -0.08, haut: '#243566', horizon: '#c9705a', hemiCiel: '#5a5f8a', hemiSol: '#2a2430', hemi: 0.6 },
  { e: 0.05, haut: '#6487c4', horizon: '#ffb47a', hemiCiel: '#ffd2a8', hemiSol: '#5b5a40', hemi: 1.0 },
  { e: 0.3, haut: '#4f9be0', horizon: '#c4e3f7', hemiCiel: '#e3f1ff', hemiSol: '#6f7d52', hemi: 1.4 },
].map((p) => ({
  ...p, haut: new THREE.Color(p.haut), horizon: new THREE.Color(p.horizon),
  hemiCiel: new THREE.Color(p.hemiCiel), hemiSol: new THREE.Color(p.hemiSol),
}));

function palette(e, sortie) {
  let i = 0;
  while (i < PALIERS.length - 2 && e > PALIERS[i + 1].e) i++;
  const A = PALIERS[i], B = PALIERS[i + 1];
  const t = lisse(A.e, B.e, e);
  for (const k of ['haut', 'horizon', 'hemiCiel', 'hemiSol']) sortie[k].copy(A[k]).lerp(B[k], t);
  sortie.hemi = A.hemi + (B.hemi - A.hemi) * t;
  return sortie;
}

// Part des fenêtres allumées selon le quartier (index de zone) et l'heure.
const pic = (h, c, l) => Math.exp(-(((h - c) / l) ** 2));
const TAUX_FENETRES = [
  (h) => Math.min(0.85, 0.06 + 0.3 * pic(h, 7, 1) + 0.75 * pic(h, 20.5, 2.3) + (h >= 18 && h < 23 ? 0.15 : 0)), // habitat
  (h) => (h >= 5 && h < 24.5 ? 0.85 : 0.2),                                                                  // transports
  (h) => (h >= 9 && h < 21 ? 0.95 : 0.05),                                                                   // commerce
  (h) => (h >= 7.5 && h < 19 ? 0.7 : h >= 19 && h < 22 ? 0.3 : 0.04),                                         // université
  (h) => (h >= 7 && h < 18.5 ? 0.6 : 0.15),                                                                   // services (incinérateur 24 h/24)
];

export function creerJourNuit(app, eclairage) {
  const { scene, soleil, hemi, renderer } = app;
  scene.background = null;

  // --- Voûte céleste en dégradé ---
  const uniformes = {
    haut: { value: new THREE.Color() }, horizon: { value: new THREE.Color() },
    soleilDir: { value: new THREE.Vector3(0, 1, 0) }, soleilVisible: { value: 1 },
  };
  const ciel = new THREE.Mesh(
    new THREE.SphereGeometry(2600, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false, uniforms: uniformes,
      vertexShader: `varying vec3 vDir;
        void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform vec3 haut; uniform vec3 horizon; uniform vec3 soleilDir; uniform float soleilVisible;
        varying vec3 vDir;
        void main() {
          float h = normalize(vDir).y;
          vec3 c = h > 0.0 ? mix(horizon, haut, pow(h, 0.55)) : horizon * (1.0 - min(1.0, -h * 2.0) * 0.4);
          float s = max(dot(normalize(vDir), soleilDir), 0.0);
          c += vec3(1.0, 0.85, 0.6) * pow(s, 600.0) * 3.0 * soleilVisible;
          c += vec3(1.0, 0.65, 0.35) * pow(s, 10.0) * 0.3 * soleilVisible;
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
  );
  ciel.name = 'ciel';
  ciel.renderOrder = -1;
  ciel.frustumCulled = false;
  scene.add(ciel);

  // --- Étoiles ---
  const rnd = aleatoire(8);
  const pos = [];
  for (let i = 0; i < 900; i++) {
    const u = rnd() * Math.PI * 2, v = 0.05 + rnd() * 0.95;
    const r = Math.sqrt(1 - v * v);
    pos.push(Math.cos(u) * r * 2400, v * 2400, Math.sin(u) * r * 2400);
  }
  const geoEtoiles = new THREE.BufferGeometry();
  geoEtoiles.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const matEtoiles = new THREE.PointsMaterial({ color: '#ffffff', size: 2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false });
  const etoiles = new THREE.Points(geoEtoiles, matEtoiles);
  etoiles.frustumCulled = false;
  scene.add(etoiles);

  // --- Lune ---
  const lune = new THREE.DirectionalLight('#9fb4ff', 0);
  lune.position.set(300, 500, -400);
  scene.add(lune);
  const disqueLune = new THREE.Mesh(new THREE.CircleGeometry(40, 24), new THREE.MeshBasicMaterial({ color: '#f4f1e6', fog: false, transparent: true }));
  disqueLune.position.set(900, 1300, -1500);
  disqueLune.lookAt(0, 0, 0);
  scene.add(disqueLune);

  // --- Fenêtres ---
  const fen = app.batiments.fenetres;
  const seuilsFen = fen.donnees.map(() => rnd());
  const chaudes = ['#ffd27a', '#ffe3a3', '#ffc56b', '#fff0c8'].map((c) => new THREE.Color(c));
  const teintesFen = fen.donnees.map(() => chaudes[Math.floor(rnd() * chaudes.length)]);
  const vitreNuit = new THREE.Color('#141b26');
  const vitre = new THREE.Color(), tmp = new THREE.Color();

  const pal = { haut: new THREE.Color(), horizon: new THREE.Color(), hemiCiel: new THREE.Color(), hemiSol: new THREE.Color(), hemi: 1 };
  const dir = new THREE.Vector3();
  let derniereMaj = -1, dernierNuit = -1;
  const etat = { nuit: 0, e: 1 };

  function appliquer(force = false) {
    const h = temps.heure;
    const { a, e } = soleilA(h);
    const nuit = 1 - lisse(-0.12, 0.08, e);
    etat.nuit = nuit; etat.e = e;

    // soleil : de l'est (+x) vers l'ouest (-x), en passant par le sud (+z)
    dir.set(Math.cos(a), Math.max(e, -0.3) * 1.4, 0.55).normalize();
    soleil.position.copy(dir).multiplyScalar(900);
    soleil.target.position.set(0, 0, 0);
    soleil.intensity = 2.6 * lisse(-0.02, 0.25, e);
    soleil.color.setRGB(1, 0.62 + 0.33 * lisse(0, 0.35, e), 0.4 + 0.45 * lisse(0, 0.35, e));
    soleil.castShadow = qualite() === 'haute' && e > -0.02;

    palette(e, pal);
    uniformes.haut.value.copy(pal.haut);
    uniformes.horizon.value.copy(pal.horizon);
    uniformes.soleilDir.value.copy(dir);
    uniformes.soleilVisible.value = lisse(-0.05, 0.05, e);
    scene.fog.color.copy(pal.horizon);
    hemi.color.copy(pal.hemiCiel);
    hemi.groundColor.copy(pal.hemiSol);
    hemi.intensity = pal.hemi;
    lune.intensity = 0.5 * nuit;
    matEtoiles.opacity = lisse(0.5, 0.95, nuit);
    etoiles.visible = nuit > 0.4;
    disqueLune.material.opacity = lisse(0.3, 0.8, nuit);
    disqueLune.visible = nuit > 0.25;
    renderer.toneMappingExposure = 1.0 + 0.15 * nuit;

    // phares des voitures
    if (app.agents?.phares) app.agents.phares.visible = nuit > 0.3;

    // fenêtres et lampadaires : recalcul quand l'heure ou la lumière a assez changé
    const q = Math.floor(h * 12);
    if (!force && q === derniereMaj && Math.abs(nuit - dernierNuit) < 0.04) return;
    derniereMaj = q; dernierNuit = nuit;
    vitre.copy(COULEUR_VITRE_JOUR).lerp(vitreNuit, nuit);
    const taux = TAUX_FENETRES.map((f) => f(h));
    const m = fen.maillage;
    fen.donnees.forEach((f, i) => {
      const allumee = seuilsFen[i] < taux[f.zone] && nuit > 0.15;
      if (allumee) m.setColorAt(i, tmp.copy(vitre).lerp(teintesFen[i], Math.min(1, nuit * 1.4)));
      else m.setColorAt(i, vitre);
    });
    m.instanceColor.needsUpdate = true;
    eclairage.mettreAJour(nuit, h);
  }

  appliquer(true);
  app.surMiseAJour(() => {
    ciel.position.copy(app.camera.position);
    etoiles.position.copy(app.camera.position);
    appliquer();
  });

  return { etat, appliquer: () => appliquer(true) };
}
