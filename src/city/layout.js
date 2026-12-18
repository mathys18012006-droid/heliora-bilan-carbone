// Plan d'Héliora : quartiers, réseau routier, lignes de tram et de bus.
// Ce fichier ne dessine rien : il décrit la ville. Les autres modules
// (routes, bâtiments, trafic…) s'appuient tous sur ces données.
//
// Repère : x vers l'est, z vers le sud, y vers le haut. 1 unité ≈ 1 mètre
// (échelle compressée : la ville est stylisée).
import { GROUPES } from '../config/groupes.js';

export const DEMI_TERRAIN = 450;          // le sol va de -450 à +450
export const LIGNES = [-200, -100, 0, 100, 200]; // axes des avenues
export const MAILLE = 100;

// Profils en travers (demi-largeurs depuis l'axe de la voie).
export const ROUTE = {
  avenue: {
    largeur: 22,
    terrePlein: 9,        // terre-plein central (tram ou arbres)
    voie: 6.25,           // axe de la voie voiture/bus de chaque sens
    piste: 9.25,          // axe de la piste cyclable de chaque sens
    voieTram: 2.5,        // axe de chaque voie de tram
  },
  rue: { largeur: 9, voie: 2.25, piste: 2.25 },
  departementale: { largeur: 12, voie: 3, piste: 5 },
};
export const TROTTOIR = 3;

// Hauteurs des couches (évite le scintillement entre surfaces superposées).
export const NIVEAU = {
  champs: 0.03, eau: 0.05, asphalte: 0.08, piste: 0.11, marquage: 0.14,
  terrePlein: 0.25, trottoir: 0.25, parcelle: 0.3,
};

// --- Quartiers -------------------------------------------------------------
// Grille 4 × 4 de mailles de 100 m. Ligne 0 = nord, colonne 0 = ouest.
const H = 'habitat', T = 'transports', C = 'commerce', U = 'universite', S = 'alimentation-dechets-services';
const PLAN = [
  [H, H, H, C],
  [H, H, T, C],
  [U, H, T, S],
  [U, U, S, S],
];
// Mailles découpées par des rues secondaires (quartiers d'habitat dense + quartier de la mairie).
const MAILLES_AVEC_RUES = (zone, c, l) => zone === H || (c === 2 && l === 3);

export const CELLULES = [];
for (let l = 0; l < 4; l++) {
  for (let c = 0; c < 4; c++) {
    const x0 = LIGNES[c], x1 = LIGNES[c + 1], z0 = LIGNES[l], z1 = LIGNES[l + 1];
    CELLULES.push({
      c, l, zone: PLAN[l][c], x0, x1, z0, z1,
      cx: (x0 + x1) / 2, cz: (z0 + z1) / 2,
      rues: MAILLES_AVEC_RUES(PLAN[l][c], c, l),
    });
  }
}

// --- Réseau routier (graphe) -----------------------------------------------
const cle = (x, z) => `${x},${z}`;
export const NOEUDS = new Map();
export const ARETES = [];

function noeud(x, z) {
  const k = cle(x, z);
  let n = NOEUDS.get(k);
  if (!n) { n = { id: k, x, z, aretes: [] }; NOEUDS.set(k, n); }
  return n;
}
function relier(x1, z1, x2, z2, type) {
  const a = noeud(x1, z1), b = noeud(x2, z2);
  const e = { id: ARETES.length, a, b, type, longueur: Math.hypot(x2 - x1, z2 - z1) };
  a.aretes.push(e); b.aretes.push(e); ARETES.push(e);
  return e;
}

// Avenues : coupées là où une rue secondaire les rejoint (carrefour en T).
for (const v of LIGNES) {
  const coupuresX = new Set(LIGNES), coupuresZ = new Set(LIGNES);
  for (const m of CELLULES) {
    if (!m.rues) continue;
    if (m.z0 === v || m.z1 === v) coupuresX.add(m.cx);
    if (m.x0 === v || m.x1 === v) coupuresZ.add(m.cz);
  }
  const xs = [...coupuresX].sort((a, b) => a - b);
  for (let i = 1; i < xs.length; i++) relier(xs[i - 1], v, xs[i], v, 'avenue');
  const zs = [...coupuresZ].sort((a, b) => a - b);
  for (let i = 1; i < zs.length; i++) relier(v, zs[i - 1], v, zs[i], 'avenue');
}
// Rues secondaires : une croix au centre de chaque maille concernée.
for (const m of CELLULES) {
  if (!m.rues) continue;
  relier(m.cx, m.z0, m.cx, m.cz, 'rue');
  relier(m.cx, m.cz, m.cx, m.z1, 'rue');
  relier(m.x0, m.cz, m.cx, m.cz, 'rue');
  relier(m.cx, m.cz, m.x1, m.cz, 'rue');
}
// Routes départementales vers les communes voisines (entrées et sorties de ville).
relier(0, -200, 0, -DEMI_TERRAIN, 'departementale');
relier(0, 200, 0, DEMI_TERRAIN, 'departementale');
relier(-200, 0, -DEMI_TERRAIN, 0, 'departementale');
relier(200, 0, DEMI_TERRAIN, 0, 'departementale');

for (const n of NOEUDS.values()) {
  n.demiLargeur = Math.max(...n.aretes.map((e) => ROUTE[e.type].largeur / 2));
  n.carrefour = n.aretes.length >= 3;
  n.impasse = n.aretes.length === 1; // bord du terrain : entrée / sortie de ville
}

// Demi-largeur de la plus large route qui coupe l'arête e au nœud n
// (sert à arrêter terre-pleins et marquages avant le carrefour).
export function demiLargeurTransversale(n, e) {
  const ux = e.b.x - e.a.x, uz = e.b.z - e.a.z;
  let m = 0;
  for (const f of n.aretes) {
    if (f === e) continue;
    const vx = f.b.x - f.a.x, vz = f.b.z - f.a.z;
    const colineaire = Math.abs(ux * vz - uz * vx) < 1e-6;
    if (!colineaire) m = Math.max(m, ROUTE[f.type].largeur / 2);
  }
  return m;
}

// --- Îlots et parcelles (là où se poseront les bâtiments) -------------------
const estAvenue = (v) => LIGNES.includes(v);
const demiRoute = (v) => (estAvenue(v) ? ROUTE.avenue.largeur / 2 : ROUTE.rue.largeur / 2);

export const ILOTS = [];
for (const m of CELLULES) {
  const rects = m.rues
    ? [
        [m.x0, m.z0, m.cx, m.cz], [m.cx, m.z0, m.x1, m.cz],
        [m.x0, m.cz, m.cx, m.z1], [m.cx, m.cz, m.x1, m.z1],
      ]
    : [[m.x0, m.z0, m.x1, m.z1]];
  for (const [x0, z0, x1, z1] of rects) {
    const trottoir = {
      x0: x0 + demiRoute(x0), x1: x1 - demiRoute(x1),
      z0: z0 + demiRoute(z0), z1: z1 - demiRoute(z1),
    };
    const parcelle = {
      x0: trottoir.x0 + TROTTOIR, x1: trottoir.x1 - TROTTOIR,
      z0: trottoir.z0 + TROTTOIR, z1: trottoir.z1 - TROTTOIR,
    };
    ILOTS.push({ zone: m.zone, cellule: m, trottoir, parcelle });
  }
}

// --- Zones (une par groupe) -------------------------------------------------
// Le groupe 5 s'étend aussi sur la campagne au sud-est : parc éolien.
const EXTENSIONS = {
  'alimentation-dechets-services': [{ x0: 240, z0: 170, x1: 430, z1: 430, nom: 'Parc éolien' }],
};

// Position des étiquettes quand le centre géométrique ne convient pas (chevauchements).
const POSITION_ETIQUETTE = {
  commerce: { x: 150, z: -150 },
  transports: { x: 50, z: 30 },
};

export const ZONES = GROUPES.map((g) => {
  const cellules = CELLULES.filter((m) => m.zone === g.id);
  const cx = cellules.reduce((s, m) => s + m.cx, 0) / cellules.length;
  const cz = cellules.reduce((s, m) => s + m.cz, 0) / cellules.length;
  return {
    id: g.id, groupe: g, cellules,
    centre: { x: cx, z: cz },
    etiquette: POSITION_ETIQUETTE[g.id] || { x: cx, z: cz },
    ilots: ILOTS.filter((i) => i.zone === g.id),
    extensions: EXTENSIONS[g.id] || [],
  };
});
export const zoneParId = Object.fromEntries(ZONES.map((z) => [z.id, z]));

export function zoneEn(x, z) {
  const m = CELLULES.find((c) => x >= c.x0 && x < c.x1 && z >= c.z0 && z < c.z1);
  if (m) return m.zone;
  for (const zone of ZONES) {
    if (zone.extensions.some((r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1)) return zone.id;
  }
  return null;
}

// --- Transports en commun ----------------------------------------------------
// Les deux lignes de tram roulent sur le terre-plein central des avenues.
export const LIGNES_TRAM = [
  {
    id: 'A', nom: 'Tram A', couleur: '#E53935',
    trace: [[-100, 182], [-100, 0], [182, 0]],
    stations: [
      { nom: 'Campus', x: -100, z: 165 },
      { nom: 'Université', x: -100, z: 50 },
      { nom: 'Les Tilleuls', x: -50, z: 0 },
      { nom: "Pôle d'échanges", x: 50, z: 0 },
      { nom: 'Centre commercial', x: 165, z: 0 },
    ],
  },
  {
    id: 'B', nom: 'Tram B', couleur: '#FFB300',
    trace: [[0, -182], [0, 182]],
    stations: [
      { nom: 'Héliora-Nord', x: 0, z: -165 },
      { nom: "Pôle d'échanges", x: 0, z: -50 },
      { nom: 'Les Jardins', x: 0, z: 50 },
      { nom: 'Hôtel de Ville', x: 0, z: 165 },
    ],
  },
];

// Les bus suivent les avenues (points = carrefours du graphe).
export const LIGNES_BUS = [
  {
    id: '1', nom: 'Bus 1 — Rocade', couleur: '#00897B', boucle: true,
    trace: [[-200, -200], [200, -200], [200, 200], [-200, 200]],
  },
  {
    id: '2', nom: 'Bus 2 — Nord-Ouest ↔ Mairie', couleur: '#6D4C41', boucle: false,
    trace: [[-200, -100], [100, -100], [100, 200]],
  },
  {
    id: '3', nom: 'Bus 3 — Campus ↔ Incinérateur', couleur: '#546E7A', boucle: false,
    trace: [[-200, 100], [200, 100]],
  },
];

// Vrai si une ligne de tram emprunte le terre-plein de cette avenue.
export function areteAvecTram(e) {
  const mx = (e.a.x + e.b.x) / 2, mz = (e.a.z + e.b.z) / 2;
  return LIGNES_TRAM.some((l) => l.trace.some((p, i) => {
    if (i === 0) return false;
    const [ax, az] = l.trace[i - 1], [bx, bz] = p;
    const surX = az === bz && Math.abs(mz - az) < 1 && mx >= Math.min(ax, bx) - 1 && mx <= Math.max(ax, bx) + 1;
    const surZ = ax === bx && Math.abs(mx - ax) < 1 && mz >= Math.min(az, bz) - 1 && mz <= Math.max(az, bz) + 1;
    return surX || surZ;
  }));
}
