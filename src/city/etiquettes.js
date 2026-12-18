// Étiquettes HTML posées dans la scène : noms des quartiers et des stations.
import * as THREE from 'three';
import { CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { ZONES, LIGNES_TRAM } from './layout.js';

export function creerEtiquettes(app) {
  const groupe = new THREE.Group();
  groupe.name = 'etiquettes';
  const parZone = {};

  for (const zone of ZONES) {
    const g = zone.groupe;
    const div = document.createElement('div');
    div.className = 'etiquette-quartier';
    div.style.setProperty('--couleur', g.couleur);
    div.innerHTML = `<span class="numero">${g.numero}</span>
      <span class="textes"><strong>${g.nomCourt || g.nom}</strong><small>${g.quartier}</small></span>`;
    const o = new CSS2DObject(div);
    o.position.set(zone.etiquette.x, 45, zone.etiquette.z);
    groupe.add(o);
    parZone[zone.id] = { objet: o, element: div };

    for (const r of zone.extensions) {
      const d = document.createElement('div');
      d.className = 'etiquette-lieu';
      d.style.setProperty('--couleur', g.couleur);
      d.textContent = r.nom;
      const oe = new CSS2DObject(d);
      oe.position.set((r.x0 + r.x1) / 2, 30, (r.z0 + r.z1) / 2);
      groupe.add(oe);
    }
  }

  // Stations : affichées seulement quand on zoome (sinon trop chargé).
  const stations = [];
  const placees = [];
  const proches = (a, b) => Math.hypot(a.x - b.x, a.z - b.z) < 20;
  for (const ligne of LIGNES_TRAM) {
    for (const s of ligne.stationsMesurees || ligne.stations) {
      if (placees.some((p) => proches(p, s))) continue; // même quai : une seule étiquette
      placees.push(s);
      const lignes = LIGNES_TRAM.filter((l) => l.stations.some((t) => proches(t, s)));
      const d = document.createElement('div');
      d.className = 'etiquette-station';
      d.innerHTML = lignes.map((l) => `<span class="pastille-ligne" style="background:${l.couleur}">${l.id}</span>`).join('')
        + `<span>${s.nom}</span>`;
      const o = new CSS2DObject(d);
      o.position.set(s.x, 8, s.z);
      groupe.add(o);
      stations.push(o);
    }
  }

  app.scene.add(groupe);

  app.surMiseAJour(() => {
    const proche = app.camera.position.distanceTo(app.controles.target) < 420;
    for (const o of stations) o.visible = proche;
  });

  return { groupe, parZone };
}
