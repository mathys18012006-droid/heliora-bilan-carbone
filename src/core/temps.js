// Horloge de la ville : heure simulée (0–24 h), vitesse et pause.
const ecouteurs = new Set();

export const temps = {
  heure: 8.0,              // heure de départ : l'affluence du matin vers le campus
  jour: 1,
  heuresParSeconde: 1 / 15, // 1 h simulée = 15 s réelles (une journée ≈ 6 min)
  pause: false,

  avancer(dt) {
    if (this.pause) return;
    this.heure += dt * this.heuresParSeconde;
    if (this.heure >= 24) { this.heure -= 24; this.jour++; }
    ecouteurs.forEach((f) => f(this.heure));
  },

  texte() {
    const h = Math.floor(this.heure), m = Math.floor((this.heure - h) * 60);
    return `${String(h).padStart(2, '0')} h ${String(m).padStart(2, '0')}`;
  },
};

export function surTemps(f) { ecouteurs.add(f); return () => ecouteurs.delete(f); }

// Affluence générale dans les rues selon l'heure (0 = rues vides, 1 = heure de pointe).
export function affluence(h) {
  const pic = (centre, largeur) => Math.exp(-(((h - centre) / largeur) ** 2));
  const jour = h >= 6 && h <= 22 ? 0.45 : 0;
  return Math.min(1, 0.07 + jour + 0.55 * pic(8, 1.2) + 0.3 * pic(12.5, 1.2) + 0.55 * pic(17.5, 1.5) - (h >= 21 ? 0.1 : 0));
}
