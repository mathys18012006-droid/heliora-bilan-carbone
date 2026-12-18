// Groupe 2 — Transports : pôle d'échanges, gare routière, dépôts du tram et des bus.
import { batiment, bosquet, revetement, parking, C, SOL } from './outils.js';

export function construireTransports(ctx, zone) {
  const bleu = zone.groupe.couleur;
  const nord = zone.ilots.find((i) => i.cellule.l === 1).parcelle; // x 11..89, z -89..-11
  const sud = zone.ilots.find((i) => i.cellule.l === 2).parcelle;  // x 11..89, z 11..89

  // --- Pôle d'échanges (au bord de l'avenue du tram A) ---
  batiment(ctx, {
    x0: 28, z0: sud.z0 + 3, x1: 72, z1: sud.z0 + 19, hauteur: 9, couleur: '#a9cbe0',
    couleurToit: bleu, type: 'equipement', nom: 'Halle des voyageurs',
    optsFenetres: { pas: 2.2, l: 1.8, h: 2.4, hEtage: 4.5 }, hEtage: 4.5,
  });
  // grande marquise
  ctx.corps.boite(22, SOL + 9.2, sud.z0 + 0.5, 78, SOL + 9.8, sud.z0 + 22, C(bleu));
  for (const x of [23, 77]) for (const z of [sud.z0 + 1.5, sud.z0 + 21]) ctx.corps.boite(x - 0.3, SOL, z - 0.3, x + 0.3, SOL + 9.2, z + 0.3, C('#90a4ae'));
  // vélostation
  batiment(ctx, {
    x0: 76, z0: sud.z0 + 26, x1: sud.x1 - 1, z1: sud.z0 + 38, hauteur: 3.6, couleur: '#cfe3d4',
    couleurToit: '#3f8a5a', type: 'equipement', nom: 'Vélostation', fenetres: false,
  });
  // parking relais
  const pr = parking(ctx, sud.x0 + 2, sud.z0 + 24, 72, sud.z0 + 56);
  ctx.batiments.push({ zone: ctx.zone, type: 'parking', nom: null, places: pr, x0: sud.x0 + 2, z0: sud.z0 + 24, x1: 72, z1: sud.z0 + 56, hauteur: 0, toit: null });
  // dépôt du tram
  batiment(ctx, {
    x0: sud.x0 + 2, z0: sud.z1 - 26, x1: sud.x1 - 2, z1: sud.z1 - 1, hauteur: 10, couleur: '#9aa5ae',
    toit: 'deuxPans', hToit: 2.5, couleurToit: '#5f6b75', type: 'equipement', nom: 'Dépôt du tram',
    optsFenetres: { pas: 6, l: 3, h: 1.2, hEtage: 10, premier: 0 }, hEtage: 10,
  });
  // voies de garage devant le dépôt
  for (const dx of [-12, -4, 4, 12]) revetement(ctx, 50 + dx - 0.5, sud.z1 - 34, 50 + dx + 0.5, sud.z1 - 26, '#8d949a', 0.06);

  // --- Gare routière (côté nord) ---
  revetement(ctx, nord.x0 + 2, nord.z1 - 30, nord.x1 - 2, nord.z1 - 2, '#5a5e64');
  for (let x = 20; x <= 76; x += 14) revetement(ctx, x, nord.z1 - 24, x + 0.3, nord.z1 - 8, '#ffffff', 0.06);
  ctx.corps.boite(18, SOL + 5, nord.z1 - 20, 82, SOL + 5.6, nord.z1 - 12, C(bleu));
  for (let x = 20; x <= 80; x += 12) ctx.corps.boite(x - 0.25, SOL, nord.z1 - 16.25, x + 0.25, SOL + 5, nord.z1 - 15.75, C('#90a4ae'));
  ctx.batiments.push({ zone: ctx.zone, type: 'equipement', nom: 'Gare routière', x0: 18, z0: nord.z1 - 20, x1: 82, z1: nord.z1 - 12, hauteur: 5.6, toit: null });
  ctx.occupe.push([16, nord.z1 - 22, 84, nord.z1 - 10]);
  // Maison de la mobilité (bureaux de l'exploitant)
  batiment(ctx, {
    x0: nord.x0 + 2, z0: nord.z1 - 52, x1: nord.x0 + 20, z1: nord.z1 - 36, etages: 4, couleur: '#dfe7ee',
    couleurToit: '#7b8794', type: 'bureaux', nom: 'Maison de la mobilité',
  });
  // dépôt de bus
  batiment(ctx, {
    x0: nord.x0 + 2, z0: nord.z0 + 1, x1: nord.x1 - 2, z1: nord.z0 + 28, hauteur: 9, couleur: '#a7b0b8',
    toit: 'deuxPans', hToit: 2.5, couleurToit: '#5f6b75', type: 'equipement', nom: 'Dépôt de bus',
    optsFenetres: { pas: 6, l: 3, h: 1.2, hEtage: 9 }, hEtage: 9,
  });
  revetement(ctx, nord.x0 + 2, nord.z0 + 28, nord.x1 - 2, nord.z0 + 40, '#6a6e74');
  bosquet(ctx, 30, nord.z1 - 54, nord.x1 - 2, nord.z1 - 34, 8);
  bosquet(ctx, sud.x0, sud.z0 + 56, sud.x1, sud.z1 - 30, 5);
}
