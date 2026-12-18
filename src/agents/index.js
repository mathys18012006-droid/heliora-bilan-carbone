// Habitants et trafic d'Héliora.
// Le nombre de voitures, de vélos et de piétons affichés respecte les parts
// modales de la fiche d'identité (voiture 35 %, TC 25 %, marche 30 %, vélo 10 %),
// multipliées par l'affluence de l'heure. Le simulateur pourra modifier ces parts.
import * as THREE from 'three';
import { Flotte } from './circulation.js';
import { creerTransportsEnCommun } from './tc.js';
import { creerStationnement } from './stationnement.js';
import { creerFoules } from './foules.js';
import {
  geometrieVoiture, geometriePhares, geometrieBus, geometrieModuleTram, geometrieVelo, geometriePieton, geometrieTete, COULEURS,
} from './modeles.js';
import { temps, affluence } from '../core/temps.js';
import { surQualite } from '../core/qualite.js';

// Parts modales de référence (fiche d'identité §3).
export const PARTS_REFERENCE = { voiture: 0.35, tc: 0.25, marche: 0.30, velo: 0.10 };
// Nombre de déplacements représentés à l'heure de pointe.
const DEPLACEMENTS = { haute: 560, basse: 230 };

export function creerAgents(app) {
  const parts = { ...PARTS_REFERENCE };
  const capacite = Math.round(DEPLACEMENTS.haute * 0.7);
  const palette = (liste) => liste.map((c) => new THREE.Color(c));

  const geoVoiture = geometrieVoiture();
  const matVehicule = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  const matPerso = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });

  const flottes = {
    voiture: {
      flotte: new Flotte('voiture', capacite, 11),
      maillages: [
        new THREE.InstancedMesh(geoVoiture, matVehicule, capacite),
        new THREE.InstancedMesh(geometriePhares(), new THREE.MeshBasicMaterial({ vertexColors: true }), capacite),
      ],
      couleurs: [palette(COULEURS.voitures), null],
      part: 'voiture',
    },
    velo: {
      flotte: new Flotte('velo', capacite, 12),
      maillages: [new THREE.InstancedMesh(geometrieVelo(), matPerso, capacite)],
      couleurs: [palette(COULEURS.vetements)],
      part: 'velo',
    },
    pieton: {
      flotte: new Flotte('pieton', capacite, 13),
      maillages: [
        new THREE.InstancedMesh(geometriePieton(), matPerso, capacite),
        new THREE.InstancedMesh(geometrieTete(), new THREE.MeshStandardMaterial({ roughness: 0.9 }), capacite),
      ],
      couleurs: [palette(COULEURS.vetements), palette(COULEURS.peaux)],
      part: 'marche',
    },
  };
  for (const [mode, f] of Object.entries(flottes)) {
    for (const m of f.maillages) {
      m.name = mode;
      m.count = 0;
      m.castShadow = mode === 'voiture' && m.material.isMeshStandardMaterial;
      m.frustumCulled = false; // les agents bougent : pas de boîte englobante fixe
      app.scene.add(m);
    }
  }

  const tc = creerTransportsEnCommun(app, { moduleTram: geometrieModuleTram(), bus: geometrieBus() });
  const stationnement = creerStationnement(app, app.batiments.registre.places, geoVoiture);

  const foules = creerFoules(app, geometriePieton(), geometrieTete(), [palette(COULEURS.vetements), palette(COULEURS.peaux)]);

  let total = DEPLACEMENTS.haute;
  surQualite((n) => { total = DEPLACEMENTS[n]; foules.echelle(n === 'haute' ? 1 : 0.45); });

  const cibles = () => {
    const a = affluence(temps.heure);
    return {
      voiture: Math.round(total * a * parts.voiture),
      velo: Math.round(total * a * parts.velo),
      pieton: Math.round(total * a * parts.marche),
      tc: Math.round(total * a * parts.tc),
    };
  };

  // Population initiale déjà répartie dans les rues.
  {
    const c = cibles();
    for (const [mode, f] of Object.entries(flottes)) {
      f.flotte.cible = Math.min(capacite, c[mode]);
      let n = 0;
      for (const a of f.flotte.agents) {
        if (n >= f.flotte.cible) break;
        if (f.flotte.lancer(a, temps.heure, true)) { f.flotte.poser(a); n++; }
      }
    }
  }

  const stats = { voiture: 0, velo: 0, pieton: 0, tc: 0, rames: tc.nbRames(), bus: tc.nbBus() };

  // Saut d'heure (curseur) : la population s'ajuste tout de suite, même en pause.
  let heurePrecedente = temps.heure;
  function reajuster(c) {
    for (const [mode, f] of Object.entries(flottes)) {
      const fl = f.flotte;
      fl.cible = Math.min(capacite, c[mode]);
      let actifs = fl.agents.filter((a) => a.actif);
      for (const a of actifs.slice(fl.cible)) fl.arreter(a);
      let n = Math.min(actifs.length, fl.cible);
      for (const a of fl.agents) {
        if (n >= fl.cible) break;
        if (!a.actif && fl.lancer(a, temps.heure, true)) { fl.poser(a); n++; }
      }
      fl.actifs = n;
    }
  }

  app.surMiseAJour((dt, t) => {
    const pas = temps.pause ? 0 : dt;
    const c = cibles();
    const saut = Math.abs(((temps.heure - heurePrecedente + 36) % 24) - 12) < 11.7; // écart > 0,3 h
    heurePrecedente = temps.heure;
    if (saut) reajuster(c);
    for (const [mode, f] of Object.entries(flottes)) {
      f.flotte.cible = Math.min(capacite, c[mode]);
      if (pas > 0) f.flotte.mettreAJour(pas, temps.heure);
      f.flotte.dessiner(f.maillages, f.couleurs, t);
      stats[mode] = f.flotte.actifs;
    }
    stats.tc = c.tc;
    if (pas > 0) tc.mettreAJour(pas, temps.heure);
    stats.foules = foules.mettreAJour(pas, temps.heure, t);
    stationnement.mettreAJour(temps.heure);
  });

  return {
    parts,
    stats,
    // utilisé par le simulateur : { voiture, tc, marche, velo } (somme = 1)
    definirParts(p) { Object.assign(parts, p); },
    reinitialiserParts() { Object.assign(parts, PARTS_REFERENCE); },
    stationnement,
    flottes,
    phares: flottes.voiture.maillages[1],
  };
}
