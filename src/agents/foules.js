// Foules locales : étudiants dans les allées du campus, clients du centre commercial.
// Ces piétons circulent à l'intérieur d'un site (ils ne comptent pas dans les
// parts modales, qui concernent les déplacements dans la ville).
import * as THREE from 'three';
import { aleatoire } from '../core/construction.js';
import { zoneParId, NIVEAU } from '../city/layout.js';

const pic = (h, c, l) => Math.exp(-(((h - c) / l) ** 2));

// Le segment [a,b] traverse-t-il un bâtiment ?
function traverse(a, b, batiments) {
  for (let k = 0; k <= 40; k++) {
    const x = a[0] + (b[0] - a[0]) * (k / 40), z = a[1] + (b[1] - a[1]) * (k / 40);
    if (batiments.some((r) => r.hauteur > 0 && x > r.x0 - 0.5 && x < r.x1 + 0.5 && z > r.z0 - 0.5 && z < r.z1 + 0.5)) return true;
  }
  return false;
}

function sites(registre) {
  const univ = zoneParId.universite.ilots.map((i) => i.parcelle);
  const allees = [];
  for (const p of univ) {
    const xm = (p.x0 + p.x1) / 2, zm = (p.z0 + p.z1) / 2;
    // de chaque entrée du campus vers le centre de la parcelle
    for (const bord of [[p.x0, zm], [p.x1, zm], [xm, p.z0], [xm, p.z1]]) allees.push([bord, [xm, zm]]);
  }
  const batimentsUniv = registre.batiments.filter((b) => b.zone === 'universite');
  const cheminsCampus = allees.filter(([a, b]) => !traverse(a, b, batimentsUniv));

  // Centre commercial : depuis le tram et les parkings vers l'entrée vitrée.
  const atrium = registre.batiments.find((b) => b.zone === 'commerce' && b.type === 'commerce' && !b.nom && b.hauteur > 14)
    || { x0: 160, x1: 178, z0: -139, z1: -131 };
  const porte = [(atrium.x0 + atrium.x1) / 2, atrium.z1 + 1];
  const departs = [[165, -12], [150, -14], [125, -20], [120, -115], [140, -112], [175, -114], [130, -60], [160, -50]];
  const cheminsCommerce = departs.map((d, k) => [d, [porte[0] + ((k % 5) - 2) * 1.4, porte[1]]]);

  return [
    {
      nom: 'campus', chemins: cheminsCampus, max: 130,
      presence: (h) => (h < 7 || h > 20 ? 0.03 : 0.15 + 0.85 * Math.max(pic(h, 8.3, 0.9), 0.55 * pic(h, 13, 3), pic(h, 17.5, 1))),
      entrant: (h) => (h < 11 ? 0.85 : h < 14 ? 0.5 : 0.2),
    },
    {
      nom: 'centre commercial', chemins: cheminsCommerce, max: 80,
      presence: (h) => (h < 8.5 || h > 21 ? 0 : 0.2 + 0.3 * pic(h, 12, 1.5) + 0.8 * pic(h, 16.5, 2)),
      entrant: (h) => (h < 16 ? 0.7 : 0.35),
    },
  ];
}

export function creerFoules(app, geoCorps, geoTete, couleurs) {
  const rnd = aleatoire(57);
  const liste = sites(app.batiments.registre);
  const capacite = liste.reduce((s, x) => s + x.max, 0);
  const corps = new THREE.InstancedMesh(geoCorps, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), capacite);
  const tetes = new THREE.InstancedMesh(geoTete, new THREE.MeshStandardMaterial({ roughness: 0.9 }), capacite);
  for (const m of [corps, tetes]) { m.count = 0; m.frustumCulled = false; m.name = 'foules'; app.scene.add(m); }

  const agents = [];
  for (const site of liste) {
    for (let k = 0; k < site.max; k++) agents.push({ site, actif: false, seuil: rnd(), u: 0, couleur: Math.floor(rnd() * 100) });
  }
  let echelle = 1;

  function relancer(a, h) {
    const [p, q] = a.site.chemins[Math.floor(rnd() * a.site.chemins.length)];
    const entre = rnd() < a.site.entrant(h);
    a.a = entre ? p : q; a.b = entre ? q : p;
    a.l = Math.hypot(a.b[0] - a.a[0], a.b[1] - a.a[1]) || 1;
    a.u = 0;
    a.v = 1.3 + rnd() * 0.5;
    a.decal = (rnd() - 0.5) * 2.4;
    a.phase = rnd() * 6.28;
  }

  const o = new THREE.Object3D();
  return {
    echelle(e) { echelle = e; },
    mettreAJour(dt, h, t) {
      let i = 0;
      for (const a of agents) {
        const voulu = a.seuil < a.site.presence(h) * echelle;
        if (!a.actif) {
          if (!voulu) continue;
          a.actif = true;
          relancer(a, h);
          a.u = rnd() * 0.9; // apparition en cours de chemin
        }
        if (!voulu && dt === 0) { a.actif = false; continue; } // heure changée pendant la pause
        a.u += (a.v * dt) / a.l;
        if (a.u >= 1) {
          if (!voulu) { a.actif = false; continue; }
          relancer(a, h);
        }
        const dx = (a.b[0] - a.a[0]) / a.l, dz = (a.b[1] - a.a[1]) / a.l;
        o.position.set(a.a[0] + (a.b[0] - a.a[0]) * a.u - dz * a.decal, NIVEAU.parcelle + Math.abs(Math.sin(t * 9 + a.phase)) * 0.08,
          a.a[1] + (a.b[1] - a.a[1]) * a.u + dx * a.decal);
        o.rotation.set(0, Math.atan2(-dz, dx), 0);
        o.updateMatrix();
        corps.setMatrixAt(i, o.matrix);
        tetes.setMatrixAt(i, o.matrix);
        corps.setColorAt(i, couleurs[0][a.couleur % couleurs[0].length]);
        tetes.setColorAt(i, couleurs[1][a.couleur % couleurs[1].length]);
        i++;
      }
      for (const m of [corps, tetes]) {
        m.count = i;
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
      return i;
    },
  };
}
