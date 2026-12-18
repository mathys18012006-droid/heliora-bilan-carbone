// Construction de tous les bâtiments, des fenêtres et des arbres d'Héliora.
// Chaque quartier a son propre fichier ; ce module les assemble et produit :
//  - un maillage de bâtiments par quartier (pour la surbrillance / carte de chaleur),
//  - toutes les fenêtres dans un seul InstancedMesh (allumées la nuit à l'étape d),
//  - tous les arbres dans deux InstancedMesh (troncs + feuillages).
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { aleatoire } from '../../core/construction.js';
import { ZONES, ARETES, ROUTE, DEMI_TERRAIN, demiLargeurTransversale, areteAvecTram } from '../layout.js';
import { CANAL } from '../terrain.js';
import { creerChantier, bosquet, arbre } from './outils.js';
import { construireHabitat } from './habitat.js';
import { construireTransports } from './transports.js';
import { construireCommerce } from './commerce.js';
import { construireUniversite } from './universite.js';
import { construireServices } from './services.js';

const CONSTRUCTEURS = {
  habitat: construireHabitat,
  transports: construireTransports,
  commerce: construireCommerce,
  universite: construireUniversite,
  'alimentation-dechets-services': construireServices,
};

export const COULEUR_VITRE_JOUR = new THREE.Color('#34495e');

export function creerBatiments(app) {
  const groupe = new THREE.Group();
  groupe.name = 'batiments';
  const matCorps = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  const matSol = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  });

  const registre = { batiments: [], cheminees: [], places: [], parZone: {} };
  const fenetres = [], arbres = [];

  ZONES.forEach((zone, k) => {
    const ctx = creerChantier(zone, 101 + k * 17);
    CONSTRUCTEURS[zone.id](ctx, zone);
    const corps = ctx.corps.maillage(matCorps.clone());
    corps.name = `batiments-${zone.id}`;
    corps.castShadow = true;
    corps.receiveShadow = true;
    corps.userData.zone = zone.id;
    const sol = ctx.sol.maillage(matSol);
    sol.receiveShadow = true;
    groupe.add(corps, sol);
    for (const f of ctx.fenetres) f.zone = k;
    fenetres.push(...ctx.fenetres);
    arbres.push(...ctx.arbres);
    registre.batiments.push(...ctx.batiments);
    registre.cheminees.push(...ctx.cheminees);
    registre.places.push(...ctx.places);
    registre.parZone[zone.id] = { maillage: corps, batiments: ctx.batiments };
  });

  arbres.push(...arbresHorsQuartiers());

  // --- Fenêtres : un seul InstancedMesh ---
  const geoFenetre = new THREE.PlaneGeometry(1, 1);
  const matFenetre = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const mFenetres = new THREE.InstancedMesh(geoFenetre, matFenetre, fenetres.length);
  mFenetres.name = 'fenetres';
  const o = new THREE.Object3D();
  const teinte = new THREE.Color();
  const rndF = aleatoire(7);
  fenetres.forEach((f, i) => {
    o.position.set(f.x, f.y, f.z);
    o.rotation.set(0, f.ry, 0);
    o.scale.set(f.l, f.h, 1);
    o.updateMatrix();
    mFenetres.setMatrixAt(i, o.matrix);
    teinte.copy(COULEUR_VITRE_JOUR).offsetHSL(0, 0, (rndF() - 0.5) * 0.08);
    mFenetres.setColorAt(i, teinte);
  });
  mFenetres.instanceMatrix.needsUpdate = true;
  mFenetres.instanceColor.needsUpdate = true;
  mFenetres.computeBoundingSphere();
  groupe.add(mFenetres);

  // --- Arbres : troncs + feuillages instanciés ---
  const geoTronc = new THREE.CylinderGeometry(0.28, 0.4, 1, 5);
  geoTronc.translate(0, 0.5, 0);
  const geoFeuillage = new THREE.IcosahedronGeometry(1, 0);
  const mTroncs = new THREE.InstancedMesh(geoTronc, new THREE.MeshStandardMaterial({ color: '#6b4f3a', roughness: 1 }), arbres.length);
  const mFeuillages = new THREE.InstancedMesh(geoFeuillage, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), arbres.length);
  mTroncs.name = 'troncs';
  mFeuillages.name = 'feuillages';
  const verts = ['#4f8a3c', '#5e9a43', '#3f7a35', '#6fa84b', '#7aa445'].map((c) => new THREE.Color(c));
  arbres.forEach((a, i) => {
    const t = a.taille;
    const y = a.y ?? 0.3;
    o.rotation.set(0, a.teinte * 6.28, 0);
    o.position.set(a.x, y, a.z);
    o.scale.set(t, 3.2 * t, t);
    o.updateMatrix();
    mTroncs.setMatrixAt(i, o.matrix);
    o.position.set(a.x, y + 3.2 * t + 1.6 * t, a.z);
    o.scale.set(2.6 * t, 3 * t, 2.6 * t);
    o.updateMatrix();
    mFeuillages.setMatrixAt(i, o.matrix);
    mFeuillages.setColorAt(i, verts[Math.floor(a.teinte * verts.length) % verts.length]);
  });
  for (const m of [mTroncs, mFeuillages]) {
    m.instanceMatrix.needsUpdate = true;
    m.castShadow = true;
    m.receiveShadow = true;
    m.computeBoundingSphere();
    groupe.add(m);
  }
  mFeuillages.instanceColor.needsUpdate = true;

  app.scene.add(groupe);

  // --- Étiquettes des bâtiments importants (visibles en zoomant) ---
  const etiquettes = [];
  for (const b of registre.batiments) {
    if (!b.nom) continue;
    const zone = ZONES.find((z) => z.id === b.zone);
    const d = document.createElement('div');
    d.className = 'etiquette-batiment';
    d.style.setProperty('--couleur', zone.groupe.couleur);
    d.textContent = b.nom;
    const e = new CSS2DObject(d);
    e.position.set((b.x0 + b.x1) / 2, b.hauteur + 5, (b.z0 + b.z1) / 2);
    e.visible = false;
    groupe.add(e);
    etiquettes.push(e);
  }
  app.surMiseAJour(() => {
    const cible = app.controles.target;
    const proche = app.camera.position.distanceTo(cible) < 260;
    for (const e of etiquettes) {
      e.visible = proche && Math.hypot(e.position.x - cible.x, e.position.z - cible.z) < 95;
    }
  });

  return { groupe, registre, fenetres: { maillage: mFenetres, donnees: fenetres }, arbres: { mTroncs, mFeuillages, donnees: arbres } };
}

// Arbres d'alignement sur les terre-pleins, le long du canal et bosquets dans la campagne.
function arbresHorsQuartiers() {
  const ctx = { arbres: [], occupe: [], rnd: aleatoire(99) };
  for (const e of ARETES) {
    if (e.type !== 'avenue' || areteAvecTram(e)) continue;
    const ra = demiLargeurTransversale(e.a, e) + 8, rb = demiLargeurTransversale(e.b, e) + 8;
    const L = e.longueur - ra - rb;
    if (L <= 0) continue;
    const dx = (e.b.x - e.a.x) / e.longueur, dz = (e.b.z - e.a.z) / e.longueur;
    const n = Math.max(1, Math.round(L / 11));
    for (let k = 0; k <= n; k++) {
      const d = ra + (L * k) / n;
      ctx.arbres.push({ x: e.a.x + dx * d, z: e.a.z + dz * d, taille: 0.85, teinte: ctx.rnd(), y: 0.25 });
    }
  }
  // berges du canal
  for (let x = -DEMI_TERRAIN + 8; x < DEMI_TERRAIN; x += 13) {
    if (Math.abs(x) < 14) continue; // pont
    arbre(ctx, x, CANAL.z0 - 7, 0.9);
    arbre(ctx, x + 6, CANAL.z1 + 7, 0.9);
  }
  // bosquets dans la campagne (hors ville, hors routes, hors parc éolien)
  const routes = ROUTE.departementale.largeur;
  const centres = [[-330, -170], [-380, 260], [-260, 330], [300, -380], [360, -160], [-150, -380], [150, 360], [-360, 60]];
  for (const [cx, cz] of centres) {
    ctx.occupe = [[-routes, -DEMI_TERRAIN, routes, DEMI_TERRAIN], [-DEMI_TERRAIN, -routes, DEMI_TERRAIN, routes]];
    bosquet(ctx, cx - 25, cz - 20, cx + 25, cz + 20, 22, [1, 1.6]);
  }
  return ctx.arbres;
}
