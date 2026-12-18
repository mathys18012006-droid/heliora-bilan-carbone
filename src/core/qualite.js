// Réglage qualité basse / haute, mémorisé dans le navigateur.
const CLE = 'heliora-qualite';
const ecouteurs = new Set();
let niveau = 'haute';
try { niveau = localStorage.getItem(CLE) || 'haute'; } catch { /* navigation privée */ }

export function qualite() { return niveau; }

export function definirQualite(n) {
  niveau = n === 'basse' ? 'basse' : 'haute';
  try { localStorage.setItem(CLE, niveau); } catch { /* ignoré */ }
  ecouteurs.forEach((f) => f(niveau));
}

// Appelle f tout de suite avec le niveau courant, puis à chaque changement.
export function surQualite(f) {
  ecouteurs.add(f);
  f(niveau);
  return () => ecouteurs.delete(f);
}
