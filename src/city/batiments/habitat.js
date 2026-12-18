// Groupe 1 — Habitat : 80 % d'immeubles, 20 % de maisons (fiche d'identité §2),
// bâti d'époques mélangées : 50 % avant 1975, 30 % 1975-2000, 20 % après 2000.
import {
  batiment, bosquet, arbre, cheminee, revetement, choisir, entre, PALETTES, SOL, H_ETAGE, C,
} from './outils.js';

export function construireHabitat(ctx, zone) {
  const rnd = ctx.rnd;
  const centre = (i) => ({ x: (i.parcelle.x0 + i.parcelle.x1) / 2, z: (i.parcelle.z0 + i.parcelle.z1) / 2 });
  // Parcelles triées de la périphérie vers le centre-ville.
  const ilots = zone.ilots
    .map((i) => ({ i, d: Math.hypot(centre(i).x, centre(i).z) }))
    .sort((a, b) => b.d - a.d)
    .map((o) => o.i);

  // Un square près de la station « Les Jardins » (la parcelle la plus centrale).
  const square = ilots.pop();
  parc(ctx, square.parcelle);

  // Les plus éloignées du centre : maisons de ville en brique (20 %).
  const nbMaisons = Math.round(ilots.length * 0.2);
  const maisons = ilots.slice(0, nbMaisons);
  const immeubles = ilots.slice(nbMaisons);
  for (const i of maisons) rangeesDeMaisons(ctx, i.parcelle);

  // Époques réparties exactement selon la fiche, puis mélangées dans l'espace.
  const n = immeubles.length;
  const nAvant = Math.round(n * 0.5), nMilieu = Math.round(n * 0.3);
  const epoques = immeubles.map((_, k) => (k < nAvant ? 'avant 1975' : k < nAvant + nMilieu ? '1975-2000' : 'après 2000'));
  for (let k = epoques.length - 1; k > 0; k--) {
    const j = Math.floor(rnd() * (k + 1));
    [epoques[k], epoques[j]] = [epoques[j], epoques[k]];
  }
  immeubles.forEach((i, k) => {
    const e = epoques[k];
    if (e === 'avant 1975') (rnd() < 0.6 ? ilotFerme : barre)(ctx, i.parcelle, e);
    else if (e === '1975-2000') plots(ctx, i.parcelle, e);
    else ecoQuartier(ctx, i.parcelle, e);
  });
}

// Îlot fermé en brique typique du Nord : rangée d'immeubles autour d'une cour.
function ilotFerme(ctx, p, epoque) {
  const rnd = ctx.rnd, e = 9;
  const ardoise = choisir(rnd, PALETTES.ardoise);
  // côtés nord et sud découpés en 2 ou 3 immeubles de hauteurs différentes
  for (const [za, zb] of [[p.z0, p.z0 + e], [p.z1 - e, p.z1]]) {
    const coupes = rnd() < 0.5 ? 2 : 3;
    const pas = (p.x1 - p.x0) / coupes;
    for (let k = 0; k < coupes; k++) {
      batiment(ctx, {
        x0: p.x0 + k * pas, z0: za, x1: p.x0 + (k + 1) * pas, z1: zb,
        etages: 4 + Math.floor(rnd() * 3), couleur: choisir(rnd, PALETTES.brique),
        toit: 'deuxPans', couleurToit: ardoise, hToit: 3, type: 'logement', epoque, logements: 12,
      });
    }
  }
  for (const [xa, xb] of [[p.x0, p.x0 + e], [p.x1 - e, p.x1]]) {
    batiment(ctx, {
      x0: xa, z0: p.z0 + e, x1: xb, z1: p.z1 - e,
      etages: 4 + Math.floor(rnd() * 2), couleur: choisir(rnd, PALETTES.brique),
      toit: 'deuxPans', couleurToit: ardoise, hToit: 3, type: 'logement', epoque, logements: 8,
    });
  }
  revetement(ctx, p.x0 + e, p.z0 + e, p.x1 - e, p.z1 - e, '#9fb27a');
  arbre(ctx, (p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2, 1.1);
  // quelques cheminées (chauffage individuel au gaz ou au bois)
  if (rnd() < 0.7) cheminee(ctx, p.x0 + 4, p.z0 + 4.5, 0.45, 6 * H_ETAGE - 1, '#6d3a2c', 'logement');
}

// Barre des années 1960-70.
function barre(ctx, p, epoque) {
  const rnd = ctx.rnd;
  const etages = 8 + Math.floor(rnd() * 3);
  const zm = (p.z0 + p.z1) / 2;
  batiment(ctx, {
    x0: p.x0 + 1.5, z0: zm - 5.5, x1: p.x1 - 1.5, z1: zm + 5.5,
    etages, couleur: choisir(rnd, PALETTES.beton), type: 'logement', epoque, logements: etages * 8,
  });
  revetement(ctx, p.x0 + 2, p.z0 + 2, p.x1 - 2, zm - 8, '#8f9398');
  bosquet(ctx, p.x0, zm + 6, p.x1, p.z1, 5);
}

// Résidences 1975-2000 : deux plots en diagonale.
function plots(ctx, p, epoque) {
  const rnd = ctx.rnd;
  const c = 12 + rnd() * 2;
  const coin = rnd() < 0.5;
  const A = coin ? [p.x0 + 1.5, p.z0 + 1.5] : [p.x1 - 1.5 - c, p.z0 + 1.5];
  const B = coin ? [p.x1 - 1.5 - c, p.z1 - 1.5 - c] : [p.x0 + 1.5, p.z1 - 1.5 - c];
  for (const [x, z] of [A, B]) {
    const etages = 5 + Math.floor(rnd() * 3);
    batiment(ctx, {
      x0: x, z0: z, x1: x + c, z1: z + c, etages,
      couleur: choisir(rnd, PALETTES.annees80), couleurToit: '#7d7f82', type: 'logement', epoque, logements: etages * 4,
    });
  }
  bosquet(ctx, p.x0, p.z0, p.x1, p.z1, 4);
}

// Éco-quartier récent : petits immeubles de hauteurs variées autour d'un jardin.
function ecoQuartier(ctx, p, epoque) {
  const rnd = ctx.rnd;
  const W = p.x1 - p.x0, D = p.z1 - p.z0;
  const blocs = [
    [p.x0 + 1, p.z0 + 1, p.x0 + W * 0.55, p.z0 + 10, 4 + Math.floor(rnd() * 2)],
    [p.x1 - 10, p.z0 + 1, p.x1 - 1, p.z0 + D * 0.62, 6 + Math.floor(rnd() * 2)],
    [p.x0 + 1, p.z1 - 10, p.x0 + W * 0.5, p.z1 - 1, 3 + Math.floor(rnd() * 2)],
  ];
  for (const [x0, z0, x1, z1, etages] of blocs) {
    batiment(ctx, {
      x0, z0, x1, z1, etages, couleur: choisir(rnd, PALETTES.recent),
      couleurToit: '#6f9a55', type: 'logement', epoque, logements: etages * 5,
    });
  }
  revetement(ctx, p.x0 + W * 0.55 + 2, p.z1 - 11, p.x1 - 2, p.z1 - 2, '#8fbf6a');
  bosquet(ctx, p.x0, p.z0, p.x1, p.z1, 5, [0.7, 1.1]);
}

// Maisons de ville mitoyennes en brique, jardins à l'arrière.
function rangeesDeMaisons(ctx, p) {
  const rnd = ctx.rnd;
  const prof = 8;
  revetement(ctx, p.x0, p.z0 + prof, p.x1, p.z1 - prof, '#a3bd72');
  for (const [za, zb] of [[p.z0, p.z0 + prof], [p.z1 - prof, p.z1]]) {
    let x = p.x0;
    while (x + 5 <= p.x1) {
      const l = Math.min(entre(rnd, 5.2, 6.6), p.x1 - x);
      batiment(ctx, {
        x0: x, z0: za, x1: x + l, z1: zb, hauteur: 5.6, hEtage: 2.8,
        couleur: choisir(rnd, PALETTES.brique), toit: 'deuxPans', couleurToit: choisir(rnd, PALETTES.tuile),
        hToit: 2.6, type: 'maison', epoque: rnd() < 0.7 ? 'avant 1975' : '1975-2000', logements: 1,
        optsFenetres: { pas: 2.6, faces: [0, Math.PI] },
      });
      if (rnd() < 0.45) cheminee(ctx, x + l * 0.7, (za + zb) / 2 + 1.5, 0.3, 5.6 + 2.6, '#6d3a2c', 'maison');
      x += l;
    }
  }
  // arbres fruitiers au fond des jardins
  for (let x = p.x0 + 4; x < p.x1 - 2; x += 7) arbre(ctx, x + rnd() * 2, (p.z0 + p.z1) / 2 + (rnd() - 0.5) * 3, 0.7);
}

// Square public.
function parc(ctx, p) {
  revetement(ctx, p.x0, p.z0, p.x1, p.z1, '#7fb35a');
  const xm = (p.x0 + p.x1) / 2, zm = (p.z0 + p.z1) / 2;
  revetement(ctx, p.x0, zm - 1.2, p.x1, zm + 1.2, '#d8cdb0', 0.05);
  revetement(ctx, xm - 1.2, p.z0, xm + 1.2, p.z1, '#d8cdb0', 0.05);
  ctx.sol.cylindre(xm, zm, 3.2, SOL, SOL + 0.5, C('#6aa6d6'), 12); // fontaine
  ctx.occupe.push([xm - 4, zm - 4, xm + 4, zm + 4]);
  ctx.batiments.push({ zone: ctx.zone, type: 'parc', nom: 'Square des Jardins', x0: p.x0, z0: p.z0, x1: p.x1, z1: p.z1, hauteur: 0, toit: null });
  bosquet(ctx, p.x0 + 1, p.z0 + 1, p.x1 - 1, p.z1 - 1, 14, [0.9, 1.5]);
}
