// Groupe 3 — Commerce : centre commercial régional de 40 000 m²
// (hypermarché ~10 000 m² + galerie), parking d'environ 2 000 places.
import { batiment, bosquet, arbre, revetement, parking, C, SOL } from './outils.js';

export function construireCommerce(ctx, zone) {
  const rose = zone.groupe.couleur;
  const nord = zone.ilots.find((i) => i.cellule.l === 0).parcelle; // x 111..189, z -189..-111
  const sud = zone.ilots.find((i) => i.cellule.l === 1).parcelle;  // z -89..-11

  // Hypermarché
  batiment(ctx, {
    x0: nord.x0 + 3, z0: nord.z0 + 3, x1: 152, z1: nord.z1 - 22, hauteur: 10, couleur: '#ebe7df',
    couleurToit: '#9aa0a6', type: 'commerce', nom: 'Hypermarché', fenetres: false,
  });
  // Galerie marchande
  batiment(ctx, {
    x0: 152, z0: nord.z0 + 9, x1: nord.x1 - 3, z1: nord.z1 - 26, hauteur: 12, couleur: '#dfe2e6',
    couleurToit: '#9aa0a6', type: 'commerce', nom: 'Galerie marchande', fenetres: false,
  });
  // bandeau coloré et atrium vitré d'entrée
  ctx.corps.boite(nord.x0 + 3, SOL + 8.5, nord.z1 - 22.1, 152, SOL + 10, nord.z1 - 21.9, C(rose));
  batiment(ctx, {
    x0: 160, z0: nord.z1 - 28, x1: 178, z1: nord.z1 - 20, hauteur: 15, couleur: '#9ccbe4',
    couleurToit: rose, type: 'commerce', optsFenetres: { pas: 2, l: 1.7, h: 3.6, hEtage: 5 }, hEtage: 5,
  });
  // groupes froids / climatisation sur le toit
  for (let x = nord.x0 + 8; x < 148; x += 9) ctx.corps.boite(x, SOL + 10.15, nord.z0 + 10, x + 4, SOL + 11.8, nord.z0 + 14, C('#b7bcc2'));
  // totem
  ctx.corps.boite(nord.x1 - 4, SOL, nord.z1 - 6, nord.x1 - 2, SOL + 14, nord.z1 - 4, C('#d6d9dd'));
  ctx.corps.boite(nord.x1 - 6, SOL + 14, nord.z1 - 6.2, nord.x1, SOL + 19, nord.z1 - 3.8, C(rose));
  ctx.occupe.push([nord.x1 - 7, nord.z1 - 7, nord.x1, nord.z1 - 3]);

  // Parkings (nord et sud de l'avenue)
  let places = parking(ctx, nord.x0 + 1, nord.z1 - 18, nord.x1 - 8, nord.z1 - 1);
  places += parking(ctx, sud.x0 + 1, sud.z0 + 1, sud.x1 - 20, sud.z1 - 1);
  ctx.batiments.push({ zone: ctx.zone, type: 'parking', nom: 'Parking du centre commercial', places, x0: sud.x0, z0: sud.z0, x1: sud.x1 - 20, z1: sud.z1, hauteur: 0, toit: null });
  ctx.occupe.push([sud.x0, sud.z0, sud.x1 - 20, sud.z1]);
  // drive et station de lavage
  batiment(ctx, {
    x0: sud.x1 - 16, z0: sud.z0 + 4, x1: sud.x1 - 2, z1: sud.z0 + 20, hauteur: 5, couleur: '#ece3ea',
    couleurToit: rose, type: 'commerce', nom: 'Drive', fenetres: false,
  });
  revetement(ctx, sud.x1 - 19, sud.z0 + 22, sud.x1 - 1, sud.z1 - 1, '#6b9e52');
  bosquet(ctx, sud.x1 - 18, sud.z0 + 24, sud.x1 - 2, sud.z1 - 2, 8);
  // alignements d'arbres entre les rangées de places
  for (let x = sud.x0 + 4; x < sud.x1 - 22; x += 10) arbre(ctx, x, sud.z0 + 0.2, 0.8);
}
