// Voitures garées sur les parkings : le remplissage suit l'heure
// (centre commercial l'après-midi, parking relais en journée…).
import * as THREE from 'three';
import { aleatoire } from '../core/construction.js';
import { COULEURS } from './modeles.js';
import { NIVEAU } from '../city/layout.js';

const pic = (h, c, l) => Math.exp(-(((h - c) / l) ** 2));
const REMPLISSAGE = {
  commerce: (h) => (h < 8.5 || h > 21 ? 0.04 : 0.25 + 0.35 * pic(h, 12, 1.5) + 0.6 * pic(h, 16.5, 2)),
  transports: (h) => (h < 6 || h > 20.5 ? 0.08 : 0.85 * Math.min(1, pic(h, 13, 4.5) * 1.3)),
  'alimentation-dechets-services': (h) => (h < 6.5 || h > 19 ? 0.1 : 0.75),
};

export function creerStationnement(app, places, geoVoiture) {
  const rnd = aleatoire(31);
  const seuils = places.map(() => rnd());
  const couleurs = COULEURS.voitures.map((c) => new THREE.Color(c));
  const teintes = places.map(() => couleurs[Math.floor(rnd() * couleurs.length)]);
  const m = new THREE.InstancedMesh(geoVoiture, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), Math.max(1, places.length));
  m.name = 'voitures-garees';
  m.castShadow = true;
  app.scene.add(m);
  const o = new THREE.Object3D();
  let derniere = -1;
  let nbGarees = 0;

  function mettreAJour(heure) {
    const q = Math.floor(heure * 4); // recalcul tous les quarts d'heure simulés
    if (q === derniere) return;
    derniere = q;
    let i = 0;
    places.forEach((p, k) => {
      const taux = (REMPLISSAGE[p.zone] || (() => 0.5))(heure);
      if (seuils[k] > taux) return;
      o.position.set(p.x, NIVEAU.parcelle + 0.03, p.z);
      o.rotation.set(0, p.angle, 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, teintes[k]);
      i++;
    });
    m.count = i;
    nbGarees = i;
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }

  return { mettreAJour, total: places.length, garees: () => nbGarees };
}
