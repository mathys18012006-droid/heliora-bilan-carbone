// Transports en commun : rames de tram (arrêts en station) et bus (arrêts aux abribus).
import * as THREE from 'three';
import { Lot } from '../core/construction.js';
import { Polyligne, arrondirPolyligne } from '../core/geometrie.js';
import { LIGNES_TRAM, LIGNES_BUS, ROUTE, NIVEAU } from '../city/layout.js';
import { TRACES_TRAM } from '../city/tram.js';

const MODULE = 10.4;        // longueur d'un module de tram (3 modules par rame)
const VMAX_TRAM = 11, VMAX_BUS = 10, ACCEL = 1.2;

// Polyligne décalée vers la droite du sens de parcours (pour la voie de circulation).
function decaler(points, o) {
  const n = points.length;
  const normale = (i) => {
    const [ax, az] = points[i], [bx, bz] = points[i + 1];
    const L = Math.hypot(bx - ax, bz - az);
    return [-(bz - az) / L, (bx - ax) / L];
  };
  return points.map((p, i) => {
    if (i === 0) { const [nx, nz] = normale(0); return [p[0] + nx * o, p[1] + nz * o]; }
    if (i === n - 1) { const [nx, nz] = normale(n - 2); return [p[0] + nx * o, p[1] + nz * o]; }
    const [ax, az] = normale(i - 1), [bx, bz] = normale(i);
    const k = o / (1 + ax * bx + az * bz);
    return [p[0] + (ax + bx) * k, p[1] + (az + bz) * k];
  });
}

// Parcours fermé d'un bus : aller + retour (ou boucle), sur la voie de droite.
function parcoursBus(ligne) {
  const o = ROUTE.avenue.voie;
  let pts;
  if (ligne.boucle) {
    const t = ligne.trace;
    const milieu = [(t[0][0] + t[1][0]) / 2, (t[0][1] + t[1][1]) / 2];
    const ferme = [milieu, ...t.slice(1), t[0], milieu];
    pts = decaler(ferme, o);
  } else {
    // aller puis retour sur l'autre côté de l'avenue, demi-tour aux terminus
    const aller = ligne.trace, retour = aller.slice().reverse();
    const a = decaler(aller, o), r = decaler(retour, o);
    pts = [...a, ...r, a[0]];
  }
  const lisse = arrondirPolyligne(pts, 9, 2);
  const p = new Polyligne(lisse, false);
  p.boucle = true;
  return p;
}

export function creerTransportsEnCommun(app, geos) {
  const groupe = new THREE.Group();
  groupe.name = 'transports-en-commun';

  // --- Trams ---
  const rames = [];
  for (const ligne of LIGNES_TRAM) {
    const trace = TRACES_TRAM[ligne.id];
    const stations = ligne.stationsMesurees.map((s) => s.distance).sort((a, b) => a - b);
    const nb = 3;
    for (let k = 0; k < nb; k++) {
      // rames réparties sur la ligne, dans les deux sens
      const sens = k % 2 === 0 ? 1 : -1;
      const d = trace.longueur * (0.15 + 0.7 * (k / nb));
      rames.push({ ligne, trace, stations, d, sens, v: 0, arret: 0, couleur: new THREE.Color(ligne.couleur), visible: true });
    }
  }
  const mTram = new THREE.InstancedMesh(geos.moduleTram, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), rames.length * 3);
  mTram.castShadow = true;
  mTram.name = 'trams';

  // --- Bus ---
  const bus = [];
  const abribus = new Lot();
  const arretsParLigne = {};
  for (const ligne of LIGNES_BUS) {
    const p = parcoursBus(ligne);
    // arrêts au milieu des pâtés de maisons (jamais dans un carrefour)
    const arrets = [];
    let dernier = -Infinity;
    for (let d = 0; d < p.longueur; d += 1) {
      const q = p.point(d), dx = Math.cos(q.angle), dz = -Math.sin(q.angle);
      const coord = Math.abs(dx) > 0.95 ? q.x : Math.abs(dz) > 0.95 ? q.z : null;
      if (coord === null) continue;
      const m = ((coord % 100) + 100) % 100;
      if (Math.abs(m - 50) > 0.6 || d - dernier < 70) continue;
      dernier = d;
      arrets.push(d);
      const rx = -dz, rz = dx; // vers le trottoir
      const off = ROUTE.avenue.largeur / 2 - ROUTE.avenue.voie + 1.6;
      const cx = q.x + rx * off, cz = q.z + rz * off;
      abribus.pave(cx - dx * 2.5, cz - dz * 2.5, cx + dx * 2.5, cz + dz * 2.5, 1.6, NIVEAU.trottoir + 2.4, NIVEAU.trottoir + 2.6, new THREE.Color(ligne.couleur), false);
      abribus.pave(cx + rx * 0.7 - dx * 2.4, cz + rz * 0.7 - dz * 2.4, cx + rx * 0.7 + dx * 2.4, cz + rz * 0.7 + dz * 2.4, 0.1, NIVEAU.trottoir, NIVEAU.trottoir + 2.4, new THREE.Color('#b0bec5'));
    }
    arretsParLigne[ligne.id] = arrets;
    const nb = ligne.boucle ? 3 : 2;
    for (let k = 0; k < nb; k++) {
      bus.push({ ligne, parcours: p, arrets, d: (p.longueur * k) / nb + 10, v: 0, arret: 0, couleur: new THREE.Color(ligne.couleur) });
    }
  }
  const mAbribus = abribus.maillage(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }));
  mAbribus.castShadow = true;
  const mBus = new THREE.InstancedMesh(geos.bus, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5 }), bus.length);
  mBus.castShadow = true;
  mBus.name = 'bus';
  groupe.add(mTram, mBus, mAbribus);
  app.scene.add(groupe);

  const o = new THREE.Object3D();
  const q = {};

  // Vitesse limitée pour pouvoir s'arrêter à la prochaine station.
  const vitesseAvant = (dist, vmax) => Math.min(vmax, Math.sqrt(2 * ACCEL * Math.max(0, dist)) + 0.3);

  function mettreAJour(dt, heure) {
    const enService = heure >= 5 || heure < 0.5; // pas de tram de 0 h 30 à 5 h
    let i = 0;
    for (const r of rames) {
      if (r.auDepot) {
        if (!enService) continue;
        r.auDepot = false;
      }
      const L = r.trace.longueur;
      if (r.arret > 0) {
        r.arret -= dt;
      } else {
        // prochaine station dans le sens de marche
        // la tête s'arrête un demi-tram après le centre du quai : la rame est centrée sur le quai
        const tete = r.d;
        const arrets = r.stations.map((s) => s + r.sens * MODULE * 1.5);
        const prochaines = r.sens > 0 ? arrets.filter((s) => s > tete + 0.5) : arrets.filter((s) => s < tete - 0.5);
        const cible = prochaines.length ? (r.sens > 0 ? prochaines[0] : prochaines[prochaines.length - 1]) : (r.sens > 0 ? L : 0);
        const dist = Math.abs(cible - tete);
        r.v = Math.min(r.v + ACCEL * 1.5 * dt, vitesseAvant(dist, VMAX_TRAM));
        const pas = Math.min(dist, r.v * dt);
        r.d += pas * r.sens;
        if (dist - pas < 0.05) {
          r.v = 0;
          const terminus = prochaines.length <= 1;
          r.arret = terminus ? 12 : 6;
          if (terminus) {
            // la queue devient la tête ; la rame glisse sur l'autre voie pendant l'arrêt
            r.d -= r.sens * MODULE * 3;
            r.sens *= -1;
            r.decalage = -1;
          }
          if (!enService) { r.auDepot = true; continue; } // fin de service : la rame rentre au dépôt
        }
      }
      r.decalage = Math.min(1, (r.decalage ?? 1) + dt / 6);
      // 3 modules derrière la tête, sur la voie de droite
      for (let m = 0; m < 3; m++) {
        const dm = r.d - r.sens * (MODULE * m + MODULE / 2);
        r.trace.point(dm, q);
        const dx = Math.cos(q.angle) * r.sens, dz = -Math.sin(q.angle) * r.sens;
        const off = ROUTE.avenue.voieTram * r.decalage;
        o.position.set(q.x - dz * off, NIVEAU.terrePlein - 0.2, q.z + dx * off);
        o.rotation.set(0, Math.atan2(-dz, dx), 0);
        o.updateMatrix();
        mTram.setMatrixAt(i, o.matrix);
        mTram.setColorAt(i, r.couleur);
        i++;
      }
    }
    mTram.count = i;
    mTram.instanceMatrix.needsUpdate = true;
    if (mTram.instanceColor) mTram.instanceColor.needsUpdate = true;

    let j = 0;
    for (const b of bus) {
      const L = b.parcours.longueur;
      if (b.arret > 0) b.arret -= dt;
      else {
        const pos = ((b.d % L) + L) % L;
        const suivants = b.arrets.filter((s) => s > pos + 0.5);
        const cible = suivants.length ? suivants[0] : b.arrets[0] + L;
        const dist = cible - pos;
        b.v = Math.min(b.v + ACCEL * 1.5 * dt, vitesseAvant(dist, VMAX_BUS));
        const pas = Math.min(dist, b.v * dt);
        b.d += pas;
        if (dist - pas < 0.05) { b.v = 0; b.arret = 5; }
      }
      b.parcours.point(b.d - 6, q);
      o.position.set(q.x, NIVEAU.asphalte, q.z);
      o.rotation.set(0, q.angle, 0);
      o.updateMatrix();
      mBus.setMatrixAt(j, o.matrix);
      mBus.setColorAt(j, b.couleur);
      j++;
    }
    mBus.count = j;
    mBus.instanceMatrix.needsUpdate = true;
    if (mBus.instanceColor) mBus.instanceColor.needsUpdate = true;
  }

  return {
    mettreAJour,
    nbRames: () => rames.length,
    nbBus: () => bus.length,
    arretsParLigne,
  };
}
