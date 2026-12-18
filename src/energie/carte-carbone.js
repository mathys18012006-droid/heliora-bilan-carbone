// Vue « carte de chaleur carbone » : chaque quartier (sol et bâtiments) prend
// une couleur selon ses émissions (du jaune pâle au rouge sombre).
import * as THREE from 'three';
import { GROUPES } from '../config/groupes.js';

const ECHELLE = ['#fff3c4', '#fdc87a', '#f58b4c', '#d9442f', '#8e1b1b'].map((c) => new THREE.Color(c));

export function couleurEchelle(t, sortie = new THREE.Color()) {
  const x = Math.max(0, Math.min(1, t)) * (ECHELLE.length - 1);
  const i = Math.min(ECHELLE.length - 2, Math.floor(x));
  return sortie.copy(ECHELLE[i]).lerp(ECHELLE[i + 1], x - i);
}

export function creerCarteCarbone(app) {
  let active = false;
  const legende = document.createElement('section');
  legende.className = 'panneau panneau-carte';
  legende.hidden = true;
  document.body.appendChild(legende);

  function afficher(emissions, options = {}) {
    // emissions : { idGroupe: tCO2e/an }
    active = true;
    const max = Math.max(...Object.values(emissions), 1);
    for (const g of GROUPES) {
      const c = couleurEchelle((emissions[g.id] || 0) / max);
      app.quartiers.colorer(g.id, c);
      const bat = app.batiments.registre.parZone[g.id]?.maillage;
      if (bat) bat.material.color.copy(new THREE.Color('#ffffff').lerp(c, 0.75));
    }
    const fmt = (v) => Math.round(v).toLocaleString('fr-FR');
    legende.innerHTML = `<h2>Carte carbone</h2>
      <p class="note">Émissions de chaque quartier (tCO₂e/an)${options.provisoire ? ' — <span class="badge-provisoire">provisoire</span>' : ''}</p>
      ${GROUPES.map((g) => `<div class="ligne-carte"><span class="pastille" style="background:#${couleurEchelle((emissions[g.id] || 0) / max).getHexString()}"></span>
        <span>${g.nomCourt || g.nom}</span><strong>${fmt(emissions[g.id] || 0)}</strong></div>`).join('')}
      <div class="degrade" aria-hidden="true"></div><div class="degrade-legende"><span>faible</span><span>fort</span></div>`;
    legende.hidden = false;
  }

  function masquer() {
    active = false;
    for (const g of GROUPES) {
      app.quartiers.colorer(g.id, null);
      const bat = app.batiments.registre.parZone[g.id]?.maillage;
      if (bat) bat.material.color.set('#ffffff');
    }
    legende.hidden = true;
  }

  return { afficher, masquer, active: () => active };
}
