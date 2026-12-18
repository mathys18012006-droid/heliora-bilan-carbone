// Modèles low-poly des véhicules et des habitants (orientés selon +x).
// Les parties claires prennent la couleur de chaque instance, les vitres restent sombres.
import { Lot } from '../core/construction.js';
import * as THREE from 'three';

const BLANC = new THREE.Color('#ffffff');
const VITRE = new THREE.Color('#26303b');
const PNEU = new THREE.Color('#1c1f23');

export function geometrieVoiture() {
  const l = new Lot();
  l.boite(-2.1, 0.35, -0.9, 2.1, 1.05, 0.9, BLANC);       // caisse
  l.boite(-1.2, 1.05, -0.8, 0.9, 1.6, 0.8, VITRE);        // habitacle vitré
  l.boite(-1.1, 1.6, -0.75, 0.8, 1.66, 0.75, BLANC);      // toit
  for (const x of [-1.35, 1.35]) l.boite(x - 0.35, 0, -0.95, x + 0.35, 0.6, 0.95, PNEU);
  return l.geometrie();
}

// Phares (avant, blancs) et feux arrière (rouges), visibles la nuit.
export function geometriePhares() {
  const l = new Lot();
  const blanc = new THREE.Color('#fff6d8'), rouge = new THREE.Color('#ff2a2a');
  for (const z of [-0.6, 0.6]) {
    l.boite(2.1, 0.6, z - 0.22, 2.16, 0.85, z + 0.22, blanc);
    l.boite(-2.16, 0.65, z - 0.2, -2.1, 0.85, z + 0.2, rouge);
  }
  return l.geometrie();
}

export function geometrieBus() {
  const l = new Lot();
  l.boite(-6, 0.45, -1.28, 6, 3.2, 1.28, BLANC);
  l.boite(-5.6, 1.6, -1.3, 5.75, 2.6, 1.3, VITRE);         // bandeau de vitres
  l.boite(5.8, 1.0, -1.1, 6.02, 2.8, 1.1, VITRE);          // pare-brise
  for (const x of [-3.8, 3.8]) l.boite(x - 0.5, 0, -1.3, x + 0.5, 0.9, 1.3, PNEU);
  return l.geometrie();
}

export function geometrieModuleTram() {
  const l = new Lot();
  l.boite(-5, 0.35, -1.2, 5, 3.5, 1.2, BLANC);
  l.boite(-4.6, 1.5, -1.22, 4.6, 2.75, 1.22, VITRE);
  l.boite(-1.5, 3.5, -0.7, 1.5, 3.9, 0.7, BLANC);           // équipements de toit
  return l.geometrie();
}

export function geometrieVelo() {
  const l = new Lot();
  for (const x of [-0.6, 0.6]) l.boite(x - 0.33, 0, -0.04, x + 0.33, 0.66, 0.04, PNEU);
  l.boite(-0.6, 0.5, -0.05, 0.6, 0.62, 0.05, PNEU);         // cadre
  l.boite(-0.25, 0.9, -0.22, 0.2, 1.6, 0.22, BLANC);        // cycliste
  l.boite(-0.1, 1.6, -0.15, 0.2, 1.92, 0.15, BLANC);        // casque
  return l.geometrie();
}

export function geometriePieton() {
  const l = new Lot();
  l.boite(-0.14, 0, -0.2, 0.14, 0.8, 0.2, new THREE.Color('#3a3f4a')); // jambes
  l.boite(-0.17, 0.8, -0.26, 0.17, 1.45, 0.26, BLANC);                 // haut (couleur de l'instance)
  return l.geometrie();
}

export function geometrieTete() {
  const l = new Lot();
  l.boite(-0.15, 1.47, -0.15, 0.15, 1.8, 0.15, BLANC);
  return l.geometrie();
}

export const COULEURS = {
  voitures: ['#e8e8e8', '#c62828', '#1565c0', '#263238', '#9e9e9e', '#f9a825', '#2e7d32', '#ffffff', '#5d4037', '#90a4ae'],
  vetements: ['#e53935', '#1e88e5', '#43a047', '#fdd835', '#8e24aa', '#fb8c00', '#00897b', '#f5f5f5', '#37474f', '#d81b60'],
  peaux: ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#a0673c'],
};
