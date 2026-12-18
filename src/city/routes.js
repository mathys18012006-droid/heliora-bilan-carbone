// Dessin du réseau routier : chaussées, terre-pleins, pistes cyclables, marquages.
import * as THREE from 'three';
import { Lot } from '../core/construction.js';
import { ARETES, NOEUDS, ROUTE, NIVEAU, demiLargeurTransversale } from './layout.js';

export function creerRoutes(scene) {
  const groupe = new THREE.Group();
  groupe.name = 'routes';

  const asphalte = new Lot(), terrePlein = new Lot(), pistes = new Lot(), blanc = new Lot();

  for (const e of ARETES) {
    const { a, b } = e;
    const p = ROUTE[e.type];
    const dx = (b.x - a.x) / e.longueur, dz = (b.z - a.z) / e.longueur;
    const px = -dz, pz = dx; // perpendiculaire (vers la gauche du sens a→b)

    // Chaussée prolongée jusqu'au centre des carrefours pour les remplir.
    const extA = a.impasse ? 0 : a.demiLargeur, extB = b.impasse ? 0 : b.demiLargeur;
    asphalte.bande(a.x - dx * extA, a.z - dz * extA, b.x + dx * extB, b.z + dz * extB, p.largeur, NIVEAU.asphalte);

    // Partie « hors carrefour » de l'arête
    const ra = demiLargeurTransversale(a, e), rb = demiLargeurTransversale(b, e);
    const segment = (marge, decalage) => {
      const ma = ra ? ra + marge : 0, mb = rb ? rb + marge : 0;
      return [
        a.x + dx * ma + px * decalage, a.z + dz * ma + pz * decalage,
        b.x - dx * mb + px * decalage, b.z - dz * mb + pz * decalage,
      ];
    };

    if (e.type === 'avenue') {
      const [x1, z1, x2, z2] = segment(5, 0);
      terrePlein.pave(x1, z1, x2, z2, p.terrePlein, 0, NIVEAU.terrePlein);
      for (const s of [-1, 1]) {
        const [u1, w1, u2, w2] = segment(0.5, s * p.piste);
        pistes.bande(u1, w1, u2, w2, 2.4, NIVEAU.piste);
        const [l1, m1, l2, m2] = segment(0.5, s * (p.piste - 1.35));
        blanc.bande(l1, m1, l2, m2, 0.25, NIVEAU.marquage);
      }
    } else {
      // ligne centrale en tirets
      const [x1, z1, x2, z2] = segment(1, 0);
      const L = Math.hypot(x2 - x1, z2 - z1);
      const tiret = e.type === 'rue' ? 2.5 : 4, vide = e.type === 'rue' ? 2.5 : 5;
      for (let d = 0; d + tiret <= L; d += tiret + vide) {
        blanc.bande(x1 + dx * d, z1 + dz * d, x1 + dx * (d + tiret), z1 + dz * (d + tiret), 0.25, NIVEAU.marquage);
      }
      if (e.type === 'departementale') {
        for (const s of [-1, 1]) {
          const [l1, m1, l2, m2] = segment(0, s * (p.largeur / 2 - 0.6));
          blanc.bande(l1, m1, l2, m2, 0.25, NIVEAU.marquage);
        }
      }
    }
  }

  // Passages piétons à chaque carrefour, sur chaque branche.
  for (const n of NOEUDS.values()) {
    if (!n.carrefour) continue;
    for (const e of n.aretes) {
      const autre = e.a === n ? e.b : e.a;
      const ux = (autre.x - n.x) / e.longueur, uz = (autre.z - n.z) / e.longueur;
      const px = -uz, pz = ux;
      const L = ROUTE[e.type].largeur;
      const d = demiLargeurTransversale(n, e) + 2.2;
      for (let o = -L / 2 + 1; o <= L / 2 - 0.9; o += 1.3) {
        const cx = n.x + ux * d + px * o, cz = n.z + uz * d + pz * o;
        blanc.bande(cx - ux * 1.5, cz - uz * 1.5, cx + ux * 1.5, cz + uz * 1.5, 0.65, NIVEAU.marquage);
      }
    }
  }

  const offset = (m) => Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const mAsphalte = asphalte.maillage(new THREE.MeshStandardMaterial({ color: '#3d4148', roughness: 0.95 }));
  mAsphalte.receiveShadow = true;
  const mPistes = pistes.maillage(offset(new THREE.MeshStandardMaterial({ color: '#3f8a5a', roughness: 0.95 })));
  mPistes.receiveShadow = true;
  const mBlanc = blanc.maillage(offset(new THREE.MeshStandardMaterial({ color: '#eceff1', roughness: 0.8 })));
  mBlanc.receiveShadow = true;
  const mTerrePlein = terrePlein.maillage(new THREE.MeshStandardMaterial({ color: '#6fa650', roughness: 1 }));
  mTerrePlein.receiveShadow = true;
  groupe.add(mAsphalte, mPistes, mBlanc, mTerrePlein);

  scene.add(groupe);
  return groupe;
}
