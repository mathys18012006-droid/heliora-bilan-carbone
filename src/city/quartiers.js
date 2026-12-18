// Les 5 quartiers : trottoirs et parcelles teintées de la couleur du groupe.
// Chaque quartier est un maillage séparé pour pouvoir le survoler, le cliquer
// ou le recolorer (carte de chaleur carbone).
import * as THREE from 'three';
import { Lot } from '../core/construction.js';
import { ZONES, ILOTS, NIVEAU } from './layout.js';

// Couleur du sol des parcelles selon le type de quartier (avant teinte du groupe).
const SOL = {
  habitat: '#d9d2bf',
  transports: '#c9ccd1',
  commerce: '#b9bcc2',
  universite: '#a9c98a',
  'alimentation-dechets-services': '#cfcabd',
};
const DOSAGE_TEINTE = 0.32;

export function creerQuartiers(scene) {
  const groupe = new THREE.Group();
  groupe.name = 'quartiers';

  const trottoirs = new Lot();
  for (const i of ILOTS) {
    const t = i.trottoir;
    trottoirs.boite(t.x0, 0, t.z0, t.x1, NIVEAU.trottoir, t.z1);
  }
  const mTrottoirs = trottoirs.maillage(new THREE.MeshStandardMaterial({ color: '#d4d6d8', roughness: 0.9 }));
  mTrottoirs.receiveShadow = true;
  groupe.add(mTrottoirs);

  const parZone = {};
  for (const zone of ZONES) {
    const lot = new Lot();
    for (const i of zone.ilots) {
      const p = i.parcelle;
      lot.rect(p.x0, p.z0, p.x1, p.z1, NIVEAU.parcelle);
    }
    for (const r of zone.extensions) lot.rect(r.x0, r.z0, r.x1, r.z1, NIVEAU.champs + 0.01);

    const couleurBase = new THREE.Color(SOL[zone.id]).lerp(new THREE.Color(zone.groupe.couleur), DOSAGE_TEINTE);
    const mat = new THREE.MeshStandardMaterial({
      color: couleurBase.clone(), roughness: 1, emissive: new THREE.Color(zone.groupe.couleur), emissiveIntensity: 0,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1,
    });
    const m = lot.maillage(mat);
    m.name = `quartier-${zone.id}`;
    m.receiveShadow = true;
    m.userData.zone = zone.id;
    groupe.add(m);
    parZone[zone.id] = { maillage: m, couleurBase };
  }

  scene.add(groupe);

  return {
    groupe,
    maillages: Object.values(parZone).map((z) => z.maillage),
    // surbrillance au survol (0 = aucune)
    surligner(id, intensite = 0.35) {
      for (const [zid, z] of Object.entries(parZone)) {
        z.maillage.material.emissiveIntensity = zid === id ? intensite : 0;
      }
    },
    // recoloration (carte de chaleur) ; null = couleur d'origine
    colorer(id, couleur) {
      const z = parZone[id];
      z.maillage.material.color.copy(couleur ? new THREE.Color(couleur) : z.couleurBase);
    },
  };
}
