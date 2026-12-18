// Panneaux solaires sur les toits plats, inclinés plein sud.
// definirPart(0.6) équipe 60 % des toits (levier du simulateur).
import * as THREE from 'three';
import { aleatoire } from '../core/construction.js';

export const PART_SOLAIRE_REFERENCE = 0.35;

export function creerSolaire(app) {
  const rnd = aleatoire(2050);
  const toits = app.batiments.registre.batiments
    .filter((b) => b.toit && b.toit.plat && (b.toit.x1 - b.toit.x0) * (b.toit.z1 - b.toit.z0) > 60)
    .map((b) => ({ b, seuil: rnd() }))
    .sort((p, q) => p.seuil - q.seuil);

  const modules = []; // { x, y, z, l } triés par seuil du toit
  const cumul = [];   // nombre de modules après chaque toit
  for (const { b } of toits) {
    const t = b.toit;
    for (let z = t.z0 + 1.6; z + 1.4 <= t.z1 - 0.8; z += 2.5) {
      for (let x = t.x0 + 1.2; x + 3.6 <= t.x1 - 1; x += 4.2) modules.push({ x: x + 1.8, y: t.y + 0.55, z: z + 0.7, l: 3.8 });
    }
    cumul.push(modules.length);
  }

  const geo = new THREE.BoxGeometry(1, 0.08, 1.5).rotateX(0.45); // inclinaison vers le sud (+z)
  const mat = new THREE.MeshStandardMaterial({ color: '#1f3b63', roughness: 0.3, metalness: 0.5, emissive: '#0a1a30', emissiveIntensity: 0.4 });
  const m = new THREE.InstancedMesh(geo, mat, Math.max(1, modules.length));
  m.name = 'panneaux-solaires';
  m.castShadow = true;
  const o = new THREE.Object3D();
  modules.forEach((p, i) => {
    o.position.set(p.x, p.y, p.z);
    o.scale.set(p.l, 1, 1);
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
  });
  m.instanceMatrix.needsUpdate = true;
  m.computeBoundingSphere();
  app.scene.add(m);

  let part = PART_SOLAIRE_REFERENCE;
  const appliquer = () => {
    const n = Math.round(part * toits.length);
    m.count = n > 0 ? cumul[n - 1] : 0;
  };
  appliquer();

  return {
    toits: toits.length,
    modules: modules.length,
    part: () => part,
    toitsEquipes: () => Math.round(part * toits.length),
    surfaceM2: () => Math.round(m.count * 3.8 * 1.5),
    definirPart(p) { part = Math.max(0, Math.min(1, p)); appliquer(); },
  };
}
