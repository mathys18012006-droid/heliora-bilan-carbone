// Parc éolien du groupe 5 (extension sud-est) : rotors qui tournent face au vent,
// balisage lumineux rouge la nuit.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Lot } from '../core/construction.js';
import { temps } from '../core/temps.js';
import { zoneParId, NIVEAU } from '../city/layout.js';
import { VENT } from './fumees.js';

const HAUTEUR_MOYEU = 58, RAYON = 25;

export function creerEoliennes(app) {
  const parc = zoneParId['alimentation-dechets-services'].extensions[0];
  const positions = [];
  for (const fx of [0.22, 0.55, 0.85]) for (const fz of [0.22, 0.72]) {
    positions.push([parc.x0 + (parc.x1 - parc.x0) * fx, parc.z0 + (parc.z1 - parc.z0) * (fz + (fx === 0.55 ? 0.08 : 0))]);
  }

  // Mâts fixes
  const mats = new Lot();
  const blanc = new THREE.Color('#eef0f2');
  for (const [x, z] of positions) {
    mats.cylindre(x, z, 5, NIVEAU.champs, NIVEAU.champs + 0.6, new THREE.Color('#b9b6ad'), 8);
    mats.cylindre(x, z, 1.9, 0, HAUTEUR_MOYEU * 0.5, blanc, 10);
    mats.cylindre(x, z, 1.4, HAUTEUR_MOYEU * 0.5, HAUTEUR_MOYEU - 1.4, blanc, 10);
  }
  const mMats = mats.maillage(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  mMats.castShadow = true;

  // Nacelle (orientée selon +x, puis tournée face au vent) et rotor à 3 pales
  const geoNacelle = new THREE.BoxGeometry(9, 3.4, 3.4).translate(2.5, 0, 0);
  const pales = [0, 1, 2].map((k) => new THREE.BoxGeometry(0.5, RAYON, 1.6)
    .translate(0, RAYON / 2 + 1, 0).rotateX((k * 2 * Math.PI) / 3));
  const geoRotor = mergeGeometries([...pales, new THREE.SphereGeometry(1.6, 8, 6).scale(1.6, 1, 1)]);
  const matBlanc = new THREE.MeshStandardMaterial({ color: '#f4f5f6', roughness: 0.45 });
  const nacelles = new THREE.InstancedMesh(geoNacelle, matBlanc, positions.length);
  const rotors = new THREE.InstancedMesh(geoRotor, matBlanc, positions.length);
  const feux = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshBasicMaterial({ color: '#ff1a1a', fog: false }), positions.length);
  for (const m of [nacelles, rotors]) m.castShadow = true;

  // face au vent : l'axe du rotor pointe vers l'endroit d'où vient le vent
  const lacet = Math.atan2(VENT.z, -VENT.x) + Math.PI;
  const qLacet = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), lacet);
  const avant = new THREE.Vector3(-1, 0, 0).applyQuaternion(qLacet); // côté du vent
  const o = new THREE.Object3D();
  const qRot = new THREE.Quaternion(), axeX = new THREE.Vector3(1, 0, 0);
  const angles = positions.map((_, i) => i * 0.7);

  positions.forEach(([x, z], i) => {
    o.position.set(x, HAUTEUR_MOYEU, z);
    o.quaternion.copy(qLacet);
    o.scale.set(1, 1, 1);
    o.updateMatrix();
    nacelles.setMatrixAt(i, o.matrix);
    o.position.set(x, HAUTEUR_MOYEU + 2.2, z);
    o.updateMatrix();
    feux.setMatrixAt(i, o.matrix);
  });
  nacelles.instanceMatrix.needsUpdate = true;
  feux.instanceMatrix.needsUpdate = true;

  const groupe = new THREE.Group();
  groupe.name = 'eoliennes';
  groupe.add(mMats, nacelles, rotors, feux);
  app.scene.add(groupe);
  for (const m of [nacelles, rotors, feux]) m.computeBoundingSphere();

  let vitesse = 1.1; // rad/s
  app.surMiseAJour((dt, t) => {
    if (!temps.pause) angles.forEach((a, i) => { angles[i] = a + vitesse * (0.9 + 0.1 * Math.sin(t * 0.3 + i)) * dt; });
    positions.forEach(([x, z], i) => {
      o.position.set(x + avant.x * 2.2, HAUTEUR_MOYEU, z + avant.z * 2.2);
      qRot.setFromAxisAngle(axeX, angles[i]);
      o.quaternion.copy(qLacet).multiply(qRot);
      o.updateMatrix();
      rotors.setMatrixAt(i, o.matrix);
    });
    rotors.instanceMatrix.needsUpdate = true;
    const nuit = app.jourNuit?.etat.nuit ?? 0;
    feux.visible = nuit > 0.3 && Math.sin(t * 3) > 0;
  });

  return { nombre: positions.length, definirVitesse(v) { vitesse = v; } };
}
