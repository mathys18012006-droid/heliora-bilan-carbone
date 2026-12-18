// Voies de tram (rails sur gazon), quais et abris des stations.
import * as THREE from 'three';
import { Lot } from '../core/construction.js';
import { arrondirPolyligne, Polyligne } from '../core/geometrie.js';
import { LIGNES_TRAM, ROUTE } from './layout.js';

// Tracé lissé de chaque ligne, réutilisé par l'animation des rames.
export const TRACES_TRAM = Object.fromEntries(
  LIGNES_TRAM.map((l) => [l.id, new Polyligne(arrondirPolyligne(l.trace, 14, 2))])
);

const ECART_RAIL = 0.72; // demi-écartement des rails

export function creerTram(scene) {
  const groupe = new THREE.Group();
  groupe.name = 'tram';
  const rails = new Lot(), quais = new Lot(), abris = new Lot();
  const off = ROUTE.avenue.voieTram;

  for (const ligne of LIGNES_TRAM) {
    const trace = TRACES_TRAM[ligne.id];
    const pts = trace.points;
    // Rails : pour chaque voie (±off) et chaque file de rail (±écartement)
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
      const L = Math.hypot(bx - ax, bz - az);
      if (L < 1e-6) continue;
      const px = -(bz - az) / L, pz = (bx - ax) / L;
      for (const voie of [-off, off]) {
        for (const r of [-ECART_RAIL, ECART_RAIL]) {
          const o = voie + r;
          // léger recouvrement aux jointures pour éviter les trous dans les courbes
          const ex = ((bx - ax) / L) * 0.15, ez = ((bz - az) / L) * 0.15;
          rails.pave(ax + px * o - ex, az + pz * o - ez, bx + px * o + ex, bz + pz * o + ez, 0.16, 0, 0.34);
        }
      }
    }

    // Stations : quai central entre les deux voies + abri à la couleur de la ligne
    const couleur = new THREE.Color(ligne.couleur);
    ligne.stationsMesurees = ligne.stations.map((s) => {
      const d = trace.projeter(s.x, s.z);
      const p = trace.point(d);
      const dx = Math.cos(p.angle), dz = -Math.sin(p.angle);
      const L = 28;
      quais.pave(p.x - dx * L / 2, p.z - dz * L / 2, p.x + dx * L / 2, p.z + dz * L / 2, 2.6, 0, 0.55);
      // bande de couleur au bord du quai
      for (const s2 of [-1, 1]) {
        const px = -dz * 1.15 * s2, pz = dx * 1.15 * s2;
        abris.pave(p.x - dx * L / 2 + px, p.z - dz * L / 2 + pz, p.x + dx * L / 2 + px, p.z + dz * L / 2 + pz,
          0.3, 0.55, 0.58, couleur);
      }
      // abri : deux poteaux et un toit
      for (const t of [-4, 4]) {
        abris.pave(p.x + dx * (t - 0.15), p.z + dz * (t - 0.15), p.x + dx * (t + 0.15), p.z + dz * (t + 0.15),
          0.3, 0.55, 3.4, new THREE.Color('#90a4ae'));
      }
      abris.pave(p.x - dx * 6, p.z - dz * 6, p.x + dx * 6, p.z + dz * 6, 2.4, 3.4, 3.7, couleur, false);
      return { ...s, distance: d, x: p.x, z: p.z, angle: p.angle };
    });
  }

  const mRails = rails.maillage(new THREE.MeshStandardMaterial({ color: '#9aa3ab', metalness: 0.6, roughness: 0.4 }));
  const mQuais = quais.maillage(new THREE.MeshStandardMaterial({ color: '#cfd4d8', roughness: 0.9 }));
  const mAbris = abris.maillage(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  mRails.receiveShadow = true;
  mQuais.receiveShadow = true;
  mQuais.castShadow = true;
  mAbris.castShadow = true;
  groupe.add(mRails, mQuais, mAbris);

  scene.add(groupe);
  return groupe;
}
