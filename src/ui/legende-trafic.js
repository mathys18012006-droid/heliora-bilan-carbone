// Petit panneau : déplacements représentés en ce moment, par mode.
const MODES = [
  { cle: 'voiture', part: 'voiture', nom: 'Voiture', couleur: '#e57373' },
  { cle: 'tc', part: 'tc', nom: 'Tram et bus', couleur: '#64b5f6' },
  { cle: 'pieton', part: 'marche', nom: 'Marche', couleur: '#ffd54f' },
  { cle: 'velo', part: 'velo', nom: 'Vélo', couleur: '#81c784' },
];

export function creerLegendeTrafic(agents) {
  const div = document.createElement('section');
  div.className = 'panneau panneau-trafic';
  div.setAttribute('aria-label', 'Déplacements en cours');
  div.innerHTML = `<h2>Déplacements en ce moment</h2>
    ${MODES.map((m) => `<div class="ligne-mode" style="--couleur:${m.couleur}">
      <span class="pastille"></span><span class="nom">${m.nom}</span>
      <span class="part" data-part="${m.cle}"></span><span class="nombre" data-nombre="${m.cle}"></span>
    </div>`).join('')}
    <p class="note">Chaque silhouette représente un déplacement. Les voyageurs des transports en commun
    sont à bord des trams et des bus.</p>`;
  document.body.appendChild(div);
  const maj = () => {
    for (const m of MODES) {
      div.querySelector(`[data-part="${m.cle}"]`).textContent = `${Math.round(agents.parts[m.part] * 100)} %`;
      div.querySelector(`[data-nombre="${m.cle}"]`).textContent = agents.stats[m.cle];
    }
  };
  maj();
  setInterval(maj, 500);
}
