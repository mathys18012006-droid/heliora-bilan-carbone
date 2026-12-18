// Sol, campagne des Hauts-de-France (champs en patchwork) et canal au nord.
import * as THREE from 'three';
import { Lot, aleatoire } from '../core/construction.js';
import { DEMI_TERRAIN, NIVEAU, ZONES } from './layout.js';

export const CANAL = { z0: -305, z1: -285 };

export function creerTerrain(scene) {
  const groupe = new THREE.Group();
  groupe.name = 'terrain';

  // Sol de base (herbe)
  const sol = new THREE.Mesh(
    new THREE.PlaneGeometry(DEMI_TERRAIN * 2, DEMI_TERRAIN * 2),
    new THREE.MeshStandardMaterial({ color: '#86a75c', roughness: 1 })
  );
  sol.rotation.x = -Math.PI / 2;
  sol.receiveShadow = true;
  groupe.add(sol);

  // Champs : petites parcelles de couleurs variées, avec des haies entre elles.
  const rnd = aleatoire(2025);
  const couleurs = ['#a3bd6b', '#c4c77a', '#d8c47c', '#93b161', '#b5c97f', '#c9b36a', '#8fa95a']
    .map((c) => new THREE.Color(c));
  const champs = new Lot();
  const extensions = ZONES.flatMap((z) => z.extensions);
  const libre = (x0, z0, x1, z1) => {
    if (x1 > -228 && x0 < 228 && z1 > -228 && z0 < 228) return false;        // ville
    if (z1 > CANAL.z0 - 6 && z0 < CANAL.z1 + 6) return false;                   // canal
    return !extensions.some((r) => x1 > r.x0 && x0 < r.x1 && z1 > r.z0 && z0 < r.z1);
  };
  const pas = 50;
  for (let x = -DEMI_TERRAIN; x < DEMI_TERRAIN; x += pas) {
    for (let z = -DEMI_TERRAIN; z < DEMI_TERRAIN; z += pas) {
      // une maille de 50 m découpée en 1 ou 2 champs
      const coupe = rnd() < 0.5;
      const morceaux = coupe
        ? (rnd() < 0.5
          ? [[x, z, x + pas / 2, z + pas], [x + pas / 2, z, x + pas, z + pas]]
          : [[x, z, x + pas, z + pas / 2], [x, z + pas / 2, x + pas, z + pas]])
        : [[x, z, x + pas, z + pas]];
      for (const [x0, z0, x1, z1] of morceaux) {
        if (!libre(x0, z0, x1, z1)) continue;
        const c = couleurs[Math.floor(rnd() * couleurs.length)];
        champs.rect(x0 + 1.2, z0 + 1.2, x1 - 1.2, z1 - 1.2, NIVEAU.champs, c);
      }
    }
  }
  const matChamps = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
  });
  const mChamps = champs.maillage(matChamps);
  mChamps.receiveShadow = true;
  groupe.add(mChamps);

  // Canal (au nord, typique du Nord : voies d'eau et péniches)
  const berges = new Lot();
  berges.rect(-DEMI_TERRAIN, CANAL.z0 - 3, DEMI_TERRAIN, CANAL.z0, NIVEAU.champs + 0.02);
  berges.rect(-DEMI_TERRAIN, CANAL.z1, DEMI_TERRAIN, CANAL.z1 + 3, NIVEAU.champs + 0.02);
  const mBerges = berges.maillage(new THREE.MeshStandardMaterial({ color: '#b9b2a3', roughness: 0.9 }));
  mBerges.receiveShadow = true;
  groupe.add(mBerges);

  const eau = new Lot();
  eau.rect(-DEMI_TERRAIN, CANAL.z0, DEMI_TERRAIN, CANAL.z1, NIVEAU.eau);
  const mEau = eau.maillage(new THREE.MeshStandardMaterial({
    color: '#3b7fb8', roughness: 0.25, metalness: 0.1, emissive: '#0b2a45', emissiveIntensity: 0.3,
  }));
  mEau.name = 'canal';
  groupe.add(mEau);

  // Parapets du pont de la départementale nord
  const pont = new Lot();
  for (const s of [-1, 1]) pont.boite(s * 6.6 - 0.4, 0, CANAL.z0 - 5, s * 6.6 + 0.4, 1.3, CANAL.z1 + 5);
  const mPont = pont.maillage(new THREE.MeshStandardMaterial({ color: '#d7d2c8', roughness: 0.8 }));
  mPont.castShadow = true;
  groupe.add(mPont);

  scene.add(groupe);
  return groupe;
}
