// Éclairage public : lampadaires le long des rues, halos lumineux au sol la nuit.
// Le levier « sobriété de l'éclairage public » du simulateur éteint une partie
// des lampadaires au cœur de la nuit (definirSobriete).
import * as THREE from 'three';
import { Lot, aleatoire } from '../core/construction.js';
import { ARETES, ROUTE, NIVEAU, demiLargeurTransversale } from './layout.js';

const PAS = { avenue: 24, rue: 22, departementale: 40 };
const HAUTEUR_MAT = 7;

function texteHalo() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const d = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  d.addColorStop(0, 'rgba(255,255,255,1)');
  d.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  d.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = d;
  g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function creerEclairage(scene) {
  const lampes = []; // { x, z, hx, hz } : pied du mât et position de la tête (au-dessus de la chaussée)
  for (const e of ARETES) {
    const p = ROUTE[e.type];
    const ra = e.a.impasse ? 0 : demiLargeurTransversale(e.a, e) + 4;
    const rb = e.b.impasse ? 0 : demiLargeurTransversale(e.b, e) + 4;
    const L = e.longueur - ra - rb;
    if (L <= 0) continue;
    const dx = (e.b.x - e.a.x) / e.longueur, dz = (e.b.z - e.a.z) / e.longueur;
    const rx = -dz, rz = dx;
    const n = Math.max(1, Math.round(L / PAS[e.type]));
    const cotes = e.type === 'departementale' ? [1] : [-1, 1];
    for (const c of cotes) {
      for (let k = 0; k <= n; k++) {
        // quinconce : les deux trottoirs sont décalés d'un demi-pas
        const d = ra + ((k + (c > 0 ? 0.5 : 0)) * L) / (n + 1);
        if (d > e.longueur - rb) continue;
        const o = (p.largeur / 2 + 0.7) * c;
        const x = e.a.x + dx * d + rx * o, z = e.a.z + dz * d + rz * o;
        lampes.push({ x, z, hx: x - rx * c * 1.6, hz: z - rz * c * 1.6 });
      }
    }
  }

  // Mâts : géométrie fixe fusionnée
  const mats = new Lot();
  for (const l of lampes) {
    mats.boite(l.x - 0.12, NIVEAU.trottoir, l.z - 0.12, l.x + 0.12, HAUTEUR_MAT, l.z + 0.12);
    mats.pave(l.x, l.z, l.hx, l.hz, 0.15, HAUTEUR_MAT - 0.15, HAUTEUR_MAT);
  }
  const mMats = mats.maillage(new THREE.MeshStandardMaterial({ color: '#4a5058', roughness: 0.6, metalness: 0.3 }));
  mMats.castShadow = true;

  // Têtes lumineuses et halos : instanciés, allumables un par un
  const tetes = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 0.25, 0.6), new THREE.MeshBasicMaterial({ color: '#ffffff' }), lampes.length);
  const halos = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({
      map: texteHalo(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false,
    }),
    lampes.length
  );
  halos.renderOrder = 2;
  const o = new THREE.Object3D();
  lampes.forEach((l, i) => {
    o.position.set(l.hx, HAUTEUR_MAT - 0.3, l.hz);
    o.rotation.set(0, Math.atan2(-(l.hz - l.z), l.hx - l.x), 0);
    o.scale.set(1, 1, 1);
    o.updateMatrix();
    tetes.setMatrixAt(i, o.matrix);
    o.position.set(l.hx, NIVEAU.marquage + 0.05, l.hz);
    o.rotation.set(0, 0, 0);
    o.scale.set(15, 1, 15);
    o.updateMatrix();
    halos.setMatrixAt(i, o.matrix);
  });
  for (const m of [tetes, halos]) { m.instanceMatrix.needsUpdate = true; m.computeBoundingSphere(); }

  const groupe = new THREE.Group();
  groupe.name = 'eclairage-public';
  groupe.add(mMats, tetes, halos);
  scene.add(groupe);

  const rnd = aleatoire(404);
  const seuils = lampes.map(() => rnd());
  let sobriete = 0;          // part des lampadaires éteints au cœur de la nuit (0 à 1)
  const allume = new THREE.Color('#ffd89a'), eteint = new THREE.Color('#9aa0a6'), noir = new THREE.Color(0, 0, 0);
  const tmp = new THREE.Color();
  let allumes = 0;

  return {
    nombre: lampes.length,
    allumes: () => allumes,
    definirSobriete(part) { sobriete = Math.max(0, Math.min(1, part)); },
    // nuit : 0 (plein jour) → 1 (nuit noire) ; heure pour l'extinction en cœur de nuit
    mettreAJour(nuit, heure) {
      const coeurDeNuit = heure >= 23.5 || heure < 5;
      const enMarche = nuit > 0.25;
      allumes = 0;
      for (let i = 0; i < lampes.length; i++) {
        const on = enMarche && !(coeurDeNuit && seuils[i] < sobriete);
        if (on) allumes++;
        tetes.setColorAt(i, on ? tmp.copy(eteint).lerp(allume, Math.min(1, nuit * 1.5)) : eteint);
        halos.setColorAt(i, on ? tmp.copy(allume).multiplyScalar(nuit * 0.55) : noir);
      }
      tetes.instanceColor.needsUpdate = true;
      halos.instanceColor.needsUpdate = true;
      halos.visible = nuit > 0.05;
    },
  };
}
