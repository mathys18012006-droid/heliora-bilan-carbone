// Commandes du temps dans la barre : pause, vitesse, heure de la journée.
import { temps } from '../core/temps.js';

// 1 h simulée dure …
const VITESSES = [
  { texte: '1 h = 60 s', hps: 1 / 60 },
  { texte: '1 h = 30 s', hps: 1 / 30 },
  { texte: '1 h = 15 s', hps: 1 / 15 },
  { texte: '1 h = 6 s', hps: 1 / 6 },
  { texte: '1 h = 2 s', hps: 1 / 2 },
];

export function creerControlesTemps(conteneur, app) {
  const div = document.createElement('div');
  div.className = 'controles-temps';
  div.innerHTML = `
    <button type="button" class="bouton bouton-rond" id="bouton-pause" title="Pause / lecture (touche P)"></button>
    <label class="curseur-heure" title="Faire glisser pour changer l'heure">
      <span class="horloge" id="horloge"></span>
      <input type="range" id="curseur-heure" min="0" max="23.99" step="0.05" aria-label="Heure de la journée">
    </label>
    <label class="curseur-vitesse" title="Vitesse du temps">
      <span id="texte-vitesse"></span>
      <input type="range" id="curseur-vitesse" min="0" max="${VITESSES.length - 1}" step="1" value="2" aria-label="Vitesse du temps">
    </label>`;
  conteneur.prepend(div);

  const pause = div.querySelector('#bouton-pause');
  const horloge = div.querySelector('#horloge');
  const heure = div.querySelector('#curseur-heure');
  const vitesse = div.querySelector('#curseur-vitesse');
  const texteVitesse = div.querySelector('#texte-vitesse');

  const ICONES = {
    pause: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor"/><rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor"/></svg>',
    lecture: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>',
  };
  const majPause = () => {
    pause.innerHTML = temps.pause ? ICONES.lecture : ICONES.pause;
    pause.setAttribute('aria-label', temps.pause ? 'Reprendre le temps' : 'Mettre le temps en pause');
    div.classList.toggle('en-pause', temps.pause);
  };
  const basculer = () => { temps.pause = !temps.pause; majPause(); };
  pause.addEventListener('click', basculer);
  window.addEventListener('keydown', (e) => {
    if ((e.key === 'p' || e.key === 'P') && !e.target.closest('input, textarea')) basculer();
  });

  const majVitesse = () => {
    const v = VITESSES[Number(vitesse.value)];
    temps.heuresParSeconde = v.hps;
    texteVitesse.textContent = v.texte;
  };
  vitesse.addEventListener('input', majVitesse);

  let glisse = false;
  heure.addEventListener('pointerdown', () => { glisse = true; });
  window.addEventListener('pointerup', () => { glisse = false; });
  heure.addEventListener('input', () => {
    temps.heure = Number(heure.value);
    app.jourNuit?.appliquer();
  });

  app.surMiseAJour(() => {
    horloge.textContent = temps.texte();
    if (!glisse) heure.value = temps.heure;
  });
  majPause();
  majVitesse();
}
