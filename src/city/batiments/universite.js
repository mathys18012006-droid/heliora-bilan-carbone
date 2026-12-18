// Groupe 4 — Université : 5 000 étudiants, 500 personnels, ~55 000 m² bâtis,
// bibliothèque, restaurant universitaire, salles informatiques, datacenter.
import { batiment, bosquet, revetement, C, SOL } from './outils.js';

export function construireUniversite(ctx, zone) {
  const vert = zone.groupe.couleur;
  const parcelle = (c, l) => zone.ilots.find((i) => i.cellule.c === c && i.cellule.l === l).parcelle;
  const A = parcelle(0, 2); // x -189..-111, z 11..89
  const B = parcelle(0, 3); // x -189..-111, z 111..189
  const D = parcelle(1, 3); // x -89..-11,   z 111..189

  // allées piétonnes du campus
  for (const p of [A, B, D]) {
    const xm = (p.x0 + p.x1) / 2, zm = (p.z0 + p.z1) / 2;
    revetement(ctx, p.x0, zm - 2, p.x1, zm + 2, '#ddd3bd');
    revetement(ctx, xm - 2, p.z0, xm + 2, p.z1, '#ddd3bd');
  }

  // Bibliothèque universitaire : grand cube vitré à toit végétalisé
  batiment(ctx, {
    x0: A.x0 + 4, z0: A.z0 + 4, x1: A.x0 + 34, z1: A.z0 + 33, etages: 4, hEtage: 3.8, couleur: '#a9cfe0',
    couleurToit: '#6f9f4f', type: 'enseignement', nom: 'Bibliothèque universitaire',
    optsFenetres: { pas: 2.4, l: 2, h: 2.6 },
  });
  // Restaurant universitaire
  batiment(ctx, {
    x0: A.x1 - 32, z0: A.z1 - 30, x1: A.x1 - 3, z1: A.z1 - 4, etages: 1, hauteur: 5.5, hEtage: 5.5,
    couleur: '#e6d2b0', couleurToit: '#8c8f93', type: 'restauration', nom: 'Restaurant universitaire',
    optsFenetres: { pas: 2.6, l: 2.1, h: 2.8 },
  });
  revetement(ctx, A.x1 - 32, A.z1 - 40, A.x1 - 3, A.z1 - 32, '#c9b38f'); // terrasse
  // Bâtiment de cours
  batiment(ctx, {
    x0: A.x1 - 30, z0: A.z0 + 4, x1: A.x1 - 4, z1: A.z0 + 16, etages: 3, couleur: '#ecebe6',
    couleurToit: '#8c8f93', type: 'enseignement', nom: null,
  });

  // Bâtiments d'enseignement en L + amphithéâtres
  batiment(ctx, {
    x0: B.x0 + 3, z0: B.z0 + 3, x1: B.x1 - 22, z1: B.z0 + 16, etages: 4, couleur: '#ebe8e1',
    couleurToit: '#8c8f93', type: 'enseignement', nom: 'Bâtiment A — Sciences',
  });
  batiment(ctx, {
    x0: B.x0 + 3, z0: B.z0 + 16, x1: B.x0 + 17, z1: B.z1 - 4, etages: 4, couleur: '#e1e6ea',
    couleurToit: '#8c8f93', type: 'enseignement', nom: null,
  });
  batiment(ctx, {
    x0: B.x1 - 38, z0: B.z1 - 34, x1: B.x1 - 4, z1: B.z1 - 6, hauteur: 9, couleur: '#c9d2d8',
    toit: 'deuxPans', hToit: 3, couleurToit: vert, type: 'enseignement', nom: 'Amphithéâtres',
    optsFenetres: { pas: 4, l: 2.5, h: 1.5, hEtage: 9 }, hEtage: 9,
  });

  // Bâtiment C (salles informatiques), laboratoires, datacenter
  batiment(ctx, {
    x0: D.x0 + 3, z0: D.z0 + 3, x1: D.x0 + 38, z1: D.z0 + 17, etages: 5, couleur: '#e9e4da',
    couleurToit: '#8c8f93', type: 'enseignement', nom: 'Bâtiment C — Informatique',
  });
  batiment(ctx, {
    x0: D.x0 + 3, z0: D.z0 + 21, x1: D.x0 + 17, z1: D.z1 - 20, etages: 3, couleur: '#dcd3c2',
    couleurToit: '#8c8f93', type: 'enseignement', nom: null,
  });
  batiment(ctx, {
    x0: D.x1 - 32, z0: D.z0 + 4, x1: D.x1 - 4, z1: D.z0 + 26, etages: 2, hEtage: 4, couleur: '#d3c7b4',
    couleurToit: '#8c8f93', type: 'enseignement', nom: 'Laboratoires',
  });
  const dc = batiment(ctx, {
    x0: D.x1 - 26, z0: D.z1 - 22, x1: D.x1 - 6, z1: D.z1 - 6, hauteur: 6, couleur: '#3f4a55',
    couleurToit: '#2c343c', type: 'datacenter', nom: 'Datacenter', fenetres: false,
  });
  // groupes de refroidissement sur le toit
  for (let x = dc.x0 + 2; x < dc.x1 - 3; x += 5) {
    ctx.corps.boite(x, SOL + 6.15, dc.z0 + 3, x + 3.5, SOL + 7.6, dc.z0 + 6.5, C('#aab3bb'));
    ctx.corps.boite(x, SOL + 6.15, dc.z1 - 6.5, x + 3.5, SOL + 7.6, dc.z1 - 3, C('#aab3bb'));
  }
  ctx.corps.boite(dc.x0, SOL + 4.6, dc.z1 + 0.02, dc.x1, SOL + 5.2, dc.z1 + 0.1, C(vert));

  // un campus très arboré
  for (const p of [A, B, D]) bosquet(ctx, p.x0 + 1, p.z0 + 1, p.x1 - 1, p.z1 - 1, 22, [0.9, 1.5]);
}
