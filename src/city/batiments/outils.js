// Briques de construction communes à tous les quartiers.
// Chaque fonction ajoute de la géométrie au « chantier » (ctx) et inscrit
// le bâtiment dans le registre, que les étapes suivantes réutilisent
// (fenêtres la nuit, panneaux solaires sur les toits, fumées des cheminées…).
import * as THREE from 'three';
import { Lot, aleatoire } from '../../core/construction.js';
import { NIVEAU } from '../layout.js';

export const SOL = NIVEAU.parcelle;   // niveau du sol des parcelles
export const H_ETAGE = 3.2;

const cache = new Map();
export const C = (hex) => {
  let c = cache.get(hex);
  if (!c) { c = new THREE.Color(hex); cache.set(hex, c); }
  return c;
};

export const PALETTES = {
  brique: ['#9c4a35', '#a8583f', '#8e4430', '#b5664a', '#7f3d2c', '#b87a56'],
  beton: ['#d8d2c4', '#cfc8b8', '#e2dccd', '#c9c3b6'],
  annees80: ['#e0c9a6', '#d9b99b', '#cbb8a0', '#e6d3b3', '#c7c1b5'],
  recent: ['#f2f0ea', '#e8e4da', '#c9a27a', '#dfe5e8', '#b8c4c8'],
  ardoise: ['#4f545b', '#5d6168', '#585049'],
  tuile: ['#9c4a32', '#a85a3c', '#8a4a38'],
};

export function creerChantier(zone, graine) {
  return {
    zone: zone.id,
    corps: new Lot(),         // murs et toits
    sol: new Lot(),           // aménagements au sol (parkings, cours, allées)
    fenetres: [],             // { x, y, z, ry, l, h }
    arbres: [],               // { x, z, taille, teinte }
    batiments: [],            // registre
    cheminees: [],            // { x, z, y, type }
    occupe: [],               // emprises (pour ne pas planter d'arbre dans un mur)
    places: [],               // places de stationnement { x, z, angle }
    rnd: aleatoire(graine),
  };
}

export const choisir = (rnd, liste) => liste[Math.floor(rnd() * liste.length)];
export const entre = (rnd, a, b) => a + rnd() * (b - a);

// Fenêtres régulières sur les 4 façades d'un volume.
export function fenetresSur(ctx, x0, z0, x1, z1, y0, etages, opts = {}) {
  const pas = opts.pas ?? 3.4, hEtage = opts.hEtage ?? H_ETAGE;
  const l = opts.l ?? 1.3, h = opts.h ?? 1.5, premier = opts.premier ?? 0;
  const faces = [
    { a: [x0, z1], b: [x1, z1], ry: 0, n: [0, 1] },            // sud (+z)
    { a: [x1, z0], b: [x0, z0], ry: Math.PI, n: [0, -1] },     // nord
    { a: [x1, z1], b: [x1, z0], ry: Math.PI / 2, n: [1, 0] },  // est
    { a: [x0, z0], b: [x0, z1], ry: -Math.PI / 2, n: [-1, 0] }, // ouest
  ];
  for (const f of faces) {
    if (opts.faces && !opts.faces.includes(f.ry)) continue;
    const L = Math.hypot(f.b[0] - f.a[0], f.b[1] - f.a[1]);
    const n = Math.floor((L - 0.8) / pas);
    if (n < 1) continue;
    const marge = (L - (n - 1) * pas) / 2;
    for (let e = premier; e < etages; e++) {
      const y = y0 + e * hEtage + hEtage * 0.55;
      for (let k = 0; k < n; k++) {
        const t = (marge + k * pas) / L;
        ctx.fenetres.push({
          x: f.a[0] + (f.b[0] - f.a[0]) * t + f.n[0] * 0.06,
          y,
          z: f.a[1] + (f.b[1] - f.a[1]) * t + f.n[1] * 0.06,
          ry: f.ry, l, h,
        });
      }
    }
  }
}

// Bâtiment parallélépipédique avec toit plat ou à deux pans.
export function batiment(ctx, b) {
  const {
    x0, z0, x1, z1, etages = 3, hEtage = H_ETAGE, couleur = '#dddddd',
    toit = 'plat', couleurToit, hauteur, fenetres = true, y0 = SOL,
  } = b;
  const H = hauteur ?? etages * hEtage;
  ctx.corps.boite(x0, y0, z0, x1, y0 + H, z1, C(couleur));
  let toitInfo = null;
  if (toit === 'plat') {
    // acrotère : bandeau un peu plus sombre sur le toit
    const ct = C(couleurToit || '#8c9096');
    ctx.corps.boite(x0 + 0.5, y0 + H, z0 + 0.5, x1 - 0.5, y0 + H + 0.15, z1 - 0.5, ct);
    toitInfo = { x0: x0 + 1, z0: z0 + 1, x1: x1 - 1, z1: z1 - 1, y: y0 + H + 0.15, plat: true };
  } else if (toit === 'deuxPans') {
    const pente = b.hToit ?? Math.min(4, Math.min(x1 - x0, z1 - z0) * 0.35);
    ctx.corps.toitDeuxPans(x0, z0, x1, z1, y0 + H, pente, C(couleurToit || '#5d6168'));
    toitInfo = { x0, z0, x1, z1, y: y0 + H, plat: false, pente };
  }
  if (fenetres) fenetresSur(ctx, x0, z0, x1, z1, y0, Math.max(1, Math.round(H / hEtage)), { hEtage, ...(b.optsFenetres || {}) });
  ctx.occupe.push([x0 - 1.5, z0 - 1.5, x1 + 1.5, z1 + 1.5]);
  const fiche = {
    zone: ctx.zone, type: b.type || 'batiment', nom: b.nom || null, epoque: b.epoque || null,
    x0, z0, x1, z1, hauteur: H, toit: toitInfo, logements: b.logements || 0,
  };
  ctx.batiments.push(fiche);
  return fiche;
}

export function cheminee(ctx, x, z, r, h, couleur, type, y0 = SOL, bandes = null) {
  ctx.corps.cylindre(x, z, r, y0, y0 + h, C(couleur), 10);
  if (bandes) {
    for (const yb of [h - 4, h - 9]) ctx.corps.cylindre(x, z, r + 0.05, y0 + yb, y0 + yb + 2, C(bandes), 10);
  }
  ctx.occupe.push([x - r - 1, z - r - 1, x + r + 1, z + r + 1]);
  ctx.cheminees.push({ x, z, y: y0 + h, r, type, zone: ctx.zone });
}

export function arbre(ctx, x, z, taille = 1) {
  ctx.arbres.push({ x, z, taille, teinte: ctx.rnd() });
}

export function libre(ctx, x, z, marge = 0) {
  return !ctx.occupe.some(([a, b, c, d]) => x > a - marge && x < c + marge && z > b - marge && z < d + marge);
}

// Plante n arbres au hasard dans un rectangle, en évitant les bâtiments.
export function bosquet(ctx, x0, z0, x1, z1, n, taille = [0.8, 1.3]) {
  let essais = 0, poses = 0;
  while (poses < n && essais < n * 12) {
    essais++;
    const x = entre(ctx.rnd, x0, x1), z = entre(ctx.rnd, z0, z1);
    if (!libre(ctx, x, z, 1)) continue;
    if (ctx.arbres.some((a) => Math.abs(a.x - x) < 3 && Math.abs(a.z - z) < 3)) continue;
    arbre(ctx, x, z, entre(ctx.rnd, taille[0], taille[1]));
    poses++;
  }
}

// Revêtement au sol (cour, allée, parking) légèrement au-dessus de la parcelle.
export function revetement(ctx, x0, z0, x1, z1, couleur, dy = 0.03) {
  ctx.sol.rect(x0, z0, x1, z1, SOL + dy, C(couleur));
}

// Places de parking : rangées doubles le long de x.
export function parking(ctx, x0, z0, x1, z1, opts = {}) {
  revetement(ctx, x0, z0, x1, z1, opts.couleur || '#5a5e64');
  const blanc = C('#e8eaec');
  const prof = 5, allee = 6, largeur = 2.6;
  let places = 0;
  for (let z = z0 + 1; z + prof * 2 + allee <= z1 + 0.01; z += prof * 2 + allee) {
    for (const zr of [z, z + prof + allee]) {
      for (let x = x0 + 1; x + largeur <= x1 - 1; x += largeur) {
        ctx.sol.rect(x - 0.06, zr, x + 0.06, zr + prof, SOL + 0.06, blanc);
        if (x + largeur * 2 <= x1 - 1 + 0.01) {
          // voiture garée face à l'allée
          ctx.places.push({ x: x + largeur / 2, z: zr + prof / 2, angle: zr === z ? -Math.PI / 2 : Math.PI / 2, zone: ctx.zone, parking: opts.nom || null });
          places++;
        }
      }
    }
  }
  return places;
}

// Choix pondéré : [[poids, valeur], …]
export function tirage(rnd, options) {
  const total = options.reduce((s, [p]) => s + p, 0);
  let r = rnd() * total;
  for (const [p, v] of options) { if ((r -= p) <= 0) return v; }
  return options[options.length - 1][1];
}
