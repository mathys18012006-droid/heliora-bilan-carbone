// Groupe 5 — Alimentation, déchets et services publics (+ énergie) :
// hôtel de ville et son beffroi, écoles, piscine, incinérateur relié au réseau
// de chaleur, chaufferie biomasse, centre de tri.
import { batiment, bosquet, cheminee, revetement, parking, C, SOL } from './outils.js';

export function construireServices(ctx, zone) {
  const violet = zone.groupe.couleur;
  const ilots = zone.ilots;
  // Quartier de la mairie : maille (2,3), découpée en 4 parcelles par des rues.
  const mairie = ilots.filter((i) => i.cellule.c === 2 && i.cellule.l === 3).map((i) => i.parcelle);
  const coin = (ouest, nord) => mairie.find((p) => (p.x0 < 50) === ouest && (p.z0 < 150) === nord);
  const NO = coin(true, true), NE = coin(false, true), SO = coin(true, false), SE = coin(false, false);
  const energie = ilots.find((i) => i.cellule.c === 3 && i.cellule.l === 2).parcelle; // x 111..189, z 11..89
  const uve = ilots.find((i) => i.cellule.c === 3 && i.cellule.l === 3).parcelle;     // z 111..189

  // --- Hôtel de ville et beffroi (emblème des villes du Nord) ---
  batiment(ctx, {
    x0: NO.x0 + 1, z0: NO.z0 + 7, x1: NO.x1 - 1, z1: NO.z0 + 21, etages: 3, hEtage: 4,
    couleur: '#a5573e', toit: 'deuxPans', hToit: 4, couleurToit: '#4f545b',
    type: 'municipal', nom: 'Hôtel de ville',
  });
  const bx = (NO.x0 + NO.x1) / 2;
  ctx.corps.boite(bx - 3.5, SOL, NO.z0 + 1, bx + 3.5, SOL + 34, NO.z0 + 8, C('#a85c43'));
  ctx.corps.boite(bx - 3.9, SOL + 26, NO.z0 + 0.6, bx + 3.9, SOL + 27, NO.z0 + 8.4, C('#d8cbb4'));
  ctx.corps.pyramide(bx - 3.9, NO.z0 + 0.6, bx + 3.9, NO.z0 + 8.4, SOL + 34, 9, C('#4e7d6b'));
  ctx.corps.boite(bx - 1.2, SOL + 29, NO.z0 + 0.95, bx + 1.2, SOL + 31.4, NO.z0 + 1.0, C('#f4efe4')); // horloge
  ctx.occupe.push([bx - 5, NO.z0, bx + 5, NO.z0 + 9]);
  revetement(ctx, NO.x0, NO.z0 + 22, NO.x1, NO.z1, '#d8cdb0'); // parvis
  bosquet(ctx, NO.x0 + 1, NO.z0 + 23, NO.x1 - 1, NO.z1 - 1, 4);

  // --- École élémentaire ---
  batiment(ctx, {
    x0: NE.x0 + 1, z0: NE.z0 + 1, x1: NE.x1 - 1, z1: NE.z0 + 10, etages: 2, couleur: '#e9d9ae',
    couleurToit: '#8c8f93', type: 'municipal', nom: 'École Jules-Ferry',
  });
  batiment(ctx, {
    x0: NE.x0 + 1, z0: NE.z0 + 10, x1: NE.x0 + 10, z1: NE.z1 - 1, etages: 2, couleur: '#e3cf9f',
    couleurToit: '#8c8f93', type: 'municipal', nom: null,
  });
  revetement(ctx, NE.x0 + 12, NE.z0 + 12, NE.x1 - 1, NE.z1 - 1, '#8e9297'); // cour
  bosquet(ctx, NE.x0 + 12, NE.z0 + 12, NE.x1 - 1, NE.z1 - 1, 3);

  // --- Piscine municipale ---
  batiment(ctx, {
    x0: SO.x0 + 1, z0: SO.z0 + 2, x1: SO.x1 - 1, z1: SO.z1 - 2, hauteur: 8, hEtage: 8, couleur: '#dfe7ea',
    toit: 'deuxPans', hToit: 3, couleurToit: '#7fb6d6', type: 'municipal', nom: 'Piscine municipale',
    optsFenetres: { pas: 2.4, l: 2, h: 4.5 },
  });

  // --- Gymnase et école maternelle ---
  batiment(ctx, {
    x0: SE.x0 + 1, z0: SE.z0 + 1, x1: SE.x1 - 1, z1: SE.z0 + 16, hauteur: 9, hEtage: 9, couleur: '#cfd6c8',
    toit: 'deuxPans', hToit: 2, couleurToit: '#6d7278', type: 'municipal', nom: 'Gymnase',
    optsFenetres: { pas: 4, l: 3, h: 1.2 },
  });
  batiment(ctx, {
    x0: SE.x0 + 1, z0: SE.z1 - 9, x1: SE.x0 + 16, z1: SE.z1 - 1, etages: 1, couleur: '#f0c9a0',
    couleurToit: '#8c8f93', type: 'municipal', nom: 'École maternelle',
  });

  // --- Chaufferie biomasse et centre de tri ---
  batiment(ctx, {
    x0: energie.x0 + 6, z0: energie.z0 + 5, x1: energie.x0 + 38, z1: energie.z0 + 27, hauteur: 14, hEtage: 7,
    couleur: '#b9a07c', couleurToit: '#6d6255', type: 'energie', nom: 'Chaufferie biomasse',
    optsFenetres: { pas: 5, l: 2.5, h: 1.4 },
  });
  cheminee(ctx, energie.x0 + 44, energie.z0 + 12, 1.6, 36, '#d9d4cc', 'chaufferie');
  for (const [dx, dz] of [[8, 34], [16, 34]]) {
    ctx.corps.cylindre(energie.x0 + dx, energie.z0 + dz, 3, SOL, SOL + 12, C('#c4c9cc'), 12);
    ctx.occupe.push([energie.x0 + dx - 4, energie.z0 + dz - 4, energie.x0 + dx + 4, energie.z0 + dz + 4]);
  }
  ctx.corps.pyramide(energie.x0 + 50, energie.z0 + 4, energie.x1 - 4, energie.z0 + 30, SOL, 7, C('#8a6a43')); // plaquettes de bois
  ctx.occupe.push([energie.x0 + 49, energie.z0 + 3, energie.x1 - 3, energie.z0 + 31]);
  revetement(ctx, energie.x0 + 2, energie.z0 + 2, energie.x1 - 2, energie.z0 + 44, '#7d8186');
  batiment(ctx, {
    x0: energie.x0 + 6, z0: energie.z1 - 26, x1: energie.x1 - 22, z1: energie.z1 - 3, hauteur: 9, hEtage: 9,
    couleur: '#a7b0b6', toit: 'deuxPans', hToit: 2.5, couleurToit: '#5f6b75', type: 'dechets',
    nom: 'Centre de tri et déchetterie', optsFenetres: { pas: 6, l: 3, h: 1.2 },
  });
  // bennes colorées de la déchetterie
  ['#3f8a5a', '#f2a900', '#1f77d0', '#7d8186'].forEach((c, k) => {
    const x = energie.x1 - 18, z = energie.z1 - 24 + k * 5.5;
    ctx.corps.boite(x, SOL, z, x + 12, SOL + 2.2, z + 4, C(c));
  });
  ctx.occupe.push([energie.x1 - 19, energie.z1 - 25, energie.x1 - 5, energie.z1 - 1]);

  // --- Incinérateur (unité de valorisation énergétique) ---
  batiment(ctx, {
    x0: uve.x0 + 6, z0: uve.z0 + 12, x1: uve.x0 + 30, z1: uve.z0 + 52, hauteur: 28, hEtage: 7,
    couleur: '#c3c9cd', couleurToit: '#7b8288', type: 'dechets', nom: 'Incinérateur (valorisation énergétique)',
    optsFenetres: { pas: 6, l: 3, h: 1.2 },
  });
  batiment(ctx, {
    x0: uve.x0 + 30, z0: uve.z0 + 16, x1: uve.x0 + 56, z1: uve.z0 + 48, hauteur: 20, hEtage: 6.5,
    couleur: '#d4d8db', couleurToit: '#7b8288', type: 'dechets', nom: null,
    optsFenetres: { pas: 6, l: 3, h: 1.2 },
  });
  // bandeau à la couleur du groupe tout autour du bâtiment haut
  const [bx0, bz0, bx1, bz1] = [uve.x0 + 6, uve.z0 + 12, uve.x0 + 30, uve.z0 + 52];
  for (const [a, b, c, d] of [[bx0 - 0.2, bz0 - 0.2, bx1 + 0.2, bz0], [bx0 - 0.2, bz1, bx1 + 0.2, bz1 + 0.2],
    [bx0 - 0.2, bz0, bx0, bz1], [bx1, bz0, bx1 + 0.2, bz1]]) {
    ctx.corps.boite(a, SOL + 22, b, c, SOL + 24, d, C(violet));
  }
  cheminee(ctx, uve.x0 + 64, uve.z0 + 32, 2.6, 62, '#eceff1', 'incinerateur', SOL, '#c62828');
  revetement(ctx, uve.x0 + 2, uve.z0 + 54, uve.x1 - 2, uve.z1 - 2, '#7d8186'); // aire des camions-bennes
  // Station d'échange du réseau de chaleur
  batiment(ctx, {
    x0: uve.x1 - 20, z0: uve.z0 + 2, x1: uve.x1 - 2, z1: uve.z0 + 16, etages: 2, couleur: '#e0d6c3',
    couleurToit: '#c0392b', type: 'energie', nom: 'Station du réseau de chaleur',
  });
  parking(ctx, uve.x0 + 4, uve.z1 - 24, uve.x0 + 40, uve.z1 - 4);
  bosquet(ctx, uve.x1 - 30, uve.z0 + 56, uve.x1 - 2, uve.z1 - 2, 10);
  // Le parc éolien (extension sud-est) reçoit ses éoliennes à l'étape « énergie ».
}
