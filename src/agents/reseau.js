// Géométrie des voies empruntées par les agents (voitures, vélos, piétons)
// à partir du graphe routier de layout.js.
import { NOEUDS, ARETES, ROUTE, NIVEAU, CELLULES, ZONES, LIGNES_TRAM, demiLargeurTransversale } from '../city/layout.js';

// Décalage latéral (vers la droite du sens de marche) selon le mode et le type de voie.
const DECALAGE = {
  voiture: { avenue: ROUTE.avenue.voie, rue: ROUTE.rue.voie, departementale: ROUTE.departementale.voie },
  velo: { avenue: ROUTE.avenue.piste, rue: 3.4, departementale: ROUTE.departementale.piste },
  pieton: {
    avenue: ROUTE.avenue.largeur / 2 + 1.5, rue: ROUTE.rue.largeur / 2 + 1.5,
    departementale: ROUTE.departementale.largeur / 2 + 1,
  },
};
export const HAUTEUR = { voiture: NIVEAU.asphalte, velo: NIVEAU.piste, pieton: NIVEAU.trottoir };

const cache = new Map();

// Voie (segment droit) d'une arête, dans un sens (+1 : a→b, -1 : b→a), pour un mode.
// cote = +1 (droite) ou -1 (gauche, piétons seulement).
export function voie(e, sens, mode, cote = 1) {
  const cle = `${e.id}|${sens}|${mode}|${cote}`;
  let v = cache.get(cle);
  if (v) return v;
  const depart = sens > 0 ? e.a : e.b, arrivee = sens > 0 ? e.b : e.a;
  const dx = (arrivee.x - depart.x) / e.longueur, dz = (arrivee.z - depart.z) / e.longueur;
  const rx = -dz, rz = dx;
  const o = DECALAGE[mode][e.type] * cote;
  const marge = mode === 'pieton' ? 0 : 1.5;
  const t0 = depart.impasse ? 0 : demiLargeurTransversale(depart, e) + marge;
  const t1 = arrivee.impasse ? 0 : demiLargeurTransversale(arrivee, e) + marge;
  v = {
    arete: e, sens, mode, cote, depart, arrivee, dx, dz,
    x0: depart.x + dx * t0 + rx * o, z0: depart.z + dz * t0 + rz * o,
    x1: arrivee.x - dx * t1 + rx * o, z1: arrivee.z - dz * t1 + rz * o,
    cle,
  };
  v.longueur = Math.max(0.5, Math.hypot(v.x1 - v.x0, v.z1 - v.z0));
  v.vitesseMax = mode === 'voiture' ? { avenue: 12, rue: 7, departementale: 15 }[e.type] : 0;
  cache.set(cle, v);
  return v;
}

// Courbe de raccordement dans un carrefour (Bézier quadratique).
export function raccord(v1, v2) {
  const P0 = [v1.x1, v1.z1], P2 = [v2.x0, v2.z0];
  const d1 = [v1.dx, v1.dz], d2 = [v2.dx, v2.dz];
  const croix = d1[0] * d2[1] - d1[1] * d2[0];
  let C;
  if (Math.abs(croix) > 1e-6) {
    // intersection des deux droites P0 + t·d1 et P2 + u·d2
    const wx = P2[0] - P0[0], wz = P2[1] - P0[1];
    const t = (wx * d2[1] - wz * d2[0]) / croix;
    C = [P0[0] + d1[0] * t, P0[1] + d1[1] * t];
  } else {
    const demiTour = d1[0] * d2[0] + d1[1] * d2[1] < 0;
    C = [(P0[0] + P2[0]) / 2 + (demiTour ? d1[0] * 4 : 0), (P0[1] + P2[1]) / 2 + (demiTour ? d1[1] * 4 : 0)];
  }
  const corde = Math.hypot(P2[0] - P0[0], P2[1] - P0[1]);
  const poly = Math.hypot(C[0] - P0[0], C[1] - P0[1]) + Math.hypot(P2[0] - C[0], P2[1] - C[1]);
  return { P0, C, P2, longueur: Math.max(0.3, (corde + poly) / 2) };
}

export function pointRaccord(r, t, sortie) {
  const u = 1 - t;
  sortie.x = u * u * r.P0[0] + 2 * u * t * r.C[0] + t * t * r.P2[0];
  sortie.z = u * u * r.P0[1] + 2 * u * t * r.C[1] + t * t * r.P2[1];
  const tx = 2 * u * (r.C[0] - r.P0[0]) + 2 * t * (r.P2[0] - r.C[0]);
  const tz = 2 * u * (r.C[1] - r.P0[1]) + 2 * t * (r.P2[1] - r.C[1]);
  if (tx * tx + tz * tz > 1e-8) { sortie.dx = tx; sortie.dz = tz; }
  return sortie;
}

// --- Points d'origine et de destination ------------------------------------
const surBord = (n, c) =>
  n.x >= c.x0 - 0.1 && n.x <= c.x1 + 0.1 && n.z >= c.z0 - 0.1 && n.z <= c.z1 + 0.1;

export const NOEUDS_PAR_ZONE = Object.fromEntries(ZONES.map((z) => [
  z.id,
  [...NOEUDS.values()].filter((n) => !n.impasse && z.cellules.some((c) => surBord(n, c))),
]));
export const ENTREES = [...NOEUDS.values()].filter((n) => n.impasse);

const noeudLePlusProche = (x, z) => {
  let m = null, dm = Infinity;
  for (const n of NOEUDS.values()) {
    if (n.impasse) continue;
    const d = (n.x - x) ** 2 + (n.z - z) ** 2;
    if (d < dm) { dm = d; m = n; }
  }
  return m;
};
// Nœud du réseau le plus proche de chaque station de tram (piétons qui descendent du tram).
export const NOEUDS_STATIONS = LIGNES_TRAM.flatMap((l) => l.stations.map((s) => ({
  nom: s.nom, noeud: noeudLePlusProche(s.x, s.z), x: s.x, z: s.z,
})));

// Station de tram la plus proche d'un nœud (les piétons venus en tram y descendent).
export function stationProche(n) {
  let m = null, dm = Infinity;
  for (const s of NOEUDS_STATIONS) {
    const d = (s.x - n.x) ** 2 + (s.z - n.z) ** 2;
    if (d < dm) { dm = d; m = s.noeud; }
  }
  return m;
}

export function noeudAleatoire(lieu, rnd, mode) {
  if (lieu === 'exterieur') {
    if (mode === 'pieton') return NOEUDS_STATIONS[Math.floor(rnd() * NOEUDS_STATIONS.length)].noeud;
    return ENTREES[Math.floor(rnd() * ENTREES.length)];
  }
  const liste = NOEUDS_PAR_ZONE[lieu === 'services' ? 'alimentation-dechets-services' : lieu];
  return liste[Math.floor(rnd() * liste.length)];
}

export { NOEUDS, ARETES, CELLULES };
