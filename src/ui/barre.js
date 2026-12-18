// Barre supérieure : titre et bouton qualité.
import { qualite, definirQualite, surQualite } from '../core/qualite.js';
import { temps } from '../core/temps.js';

export function creerBarre(app) {
  const barre = document.getElementById('barre');
  barre.innerHTML = `
    <div class="titre">
      <span class="logo" aria-hidden="true">☀</span>
      <span><strong>Héliora</strong> · Bilan Carbone® d'une ville utopique</span>
    </div>
    <div class="actions">
      <span class="horloge" id="horloge" title="Heure à Héliora"></span>
      <span class="ips" id="ips" title="Images par seconde"></span>
      <button id="bouton-qualite" class="bouton" type="button"></button>
    </div>`;
  const bouton = barre.querySelector('#bouton-qualite');
  surQualite((n) => {
    bouton.textContent = `Qualité : ${n}`;
    bouton.setAttribute('aria-pressed', n === 'haute');
  });
  bouton.addEventListener('click', () => definirQualite(qualite() === 'haute' ? 'basse' : 'haute'));

  const horloge = barre.querySelector('#horloge');
  app.surMiseAJour(() => { horloge.textContent = temps.texte(); });
  const ips = barre.querySelector('#ips');
  setInterval(() => { ips.textContent = `${Math.round(app.ips())} img/s`; }, 1000);
}
