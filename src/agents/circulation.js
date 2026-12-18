// Voitures, vélos et piétons : chacun suit le réseau de rues d'un point
// de départ vers une destination qui dépend de l'heure (campus le matin,
// centre commercial l'après-midi, retour au quartier résidentiel le soir).
import * as THREE from 'three';
import { aleatoire } from '../core/construction.js';
import { voie, raccord, pointRaccord, noeudAleatoire, stationProche, HAUTEUR } from './reseau.js';

const VITESSE = { voiture: 11, velo: 5, pieton: 1.6 };
const ECART = { voiture: 7.5, velo: 3, pieton: 0 };

// Motifs de déplacement selon l'heure : [origine, destination, poids].
// « services » = quartier du groupe 5 ; « exterieur » = communes voisines (ou tram pour les piétons).
export function motifs(h) {
  if (h >= 6 && h < 10) return [
    ['habitat', 'universite', 4], ['exterieur', 'universite', 2], ['habitat', 'services', 2],
    ['habitat', 'transports', 2], ['habitat', 'exterieur', 2], ['exterieur', 'services', 1], ['habitat', 'commerce', 0.5],
  ];
  if (h >= 10 && h < 14) return [
    ['habitat', 'commerce', 2], ['universite', 'habitat', 1], ['habitat', 'services', 2],
    ['habitat', 'habitat', 2], ['exterieur', 'commerce', 1.5], ['universite', 'universite', 1],
  ];
  if (h >= 14 && h < 19.5) return [
    ['habitat', 'commerce', 3], ['exterieur', 'commerce', 2.5], ['universite', 'habitat', 3],
    ['universite', 'exterieur', 1.5], ['services', 'habitat', 1], ['transports', 'habitat', 1.5], ['commerce', 'habitat', 1],
  ];
  if (h >= 19.5 && h < 23.5) return [
    ['commerce', 'habitat', 2], ['habitat', 'habitat', 2], ['commerce', 'exterieur', 1], ['transports', 'habitat', 1],
  ];
  return [['habitat', 'habitat', 1], ['exterieur', 'habitat', 1], ['transports', 'habitat', 0.5]];
}

function tirer(rnd, options) {
  const total = options.reduce((s, o) => s + o[2], 0);
  let r = rnd() * total;
  for (const o of options) if ((r -= o[2]) <= 0) return o;
  return options[0];
}

class Mobile {
  constructor(mode) {
    this.mode = mode;
    this.actif = false;
    this.p = { x: 0, z: 0, dx: 1, dz: 0 };
  }
}

export class Flotte {
  // mode : 'voiture' | 'velo' | 'pieton'
  constructor(mode, capacite, graine) {
    this.mode = mode;
    this.rnd = aleatoire(graine);
    this.agents = Array.from({ length: capacite }, () => new Mobile(mode));
    this.voies = new Map(); // clé de voie → agents présents (pour garder les distances)
    this.cible = 0;
    this.actifs = 0;
  }

  // Lance un agent : origine et destination tirées selon l'heure.
  lancer(a, h, enCours) {
    const rnd = this.rnd;
    let depart, arrivee, essais = 0;
    do {
      const [o, d] = tirer(rnd, motifs(h));
      depart = noeudAleatoire(o, rnd, this.mode);
      arrivee = noeudAleatoire(d, rnd, this.mode);
      // les piétons « de l'extérieur » arrivent ou repartent par la station de tram la plus proche
      if (this.mode === 'pieton' && o === 'exterieur') depart = stationProche(arrivee);
      if (this.mode === 'pieton' && d === 'exterieur') arrivee = stationProche(depart);
      essais++;
    } while ((depart === arrivee || !depart || !arrivee) && essais < 10);
    if (depart === arrivee) return false;
    a.destination = arrivee;
    a.cote = this.mode === 'pieton' && rnd() < 0.5 ? -1 : 1;
    a.vitesseMax = VITESSE[this.mode] * (0.85 + rnd() * 0.3);
    a.v = this.mode === 'pieton' ? a.vitesseMax : 0;
    a.couleur = Math.floor(rnd() * 1000);
    a.phase = rnd() * 6.28;
    a.attente = 0;
    a.raccord = null;
    a.sortant = false;
    const e = this.choisirArete(depart, null, arrivee);
    if (!e) return false;
    this.entrer(a, voie(e, e.a === depart ? 1 : -1, this.mode, a.cote));
    // au chargement, les agents sont répartis le long de leur trajet
    if (enCours) a.s = rnd() * a.voie.longueur;
    a.actif = true;
    return true;
  }

  // Choix de la rue suivante : le plus souvent celle qui rapproche de la destination.
  choisirArete(n, venant, destination) {
    let candidats = n.aretes.filter((e) => e !== venant);
    candidats = candidats.filter((e) => {
      const autre = e.a === n ? e.b : e.a;
      return !autre.impasse || autre === destination;
    });
    if (!candidats.length) return venant;
    if (this.rnd() < 0.82) {
      let m = null, dm = Infinity;
      for (const e of candidats) {
        const autre = e.a === n ? e.b : e.a;
        const d = Math.hypot(autre.x - destination.x, autre.z - destination.z);
        if (d < dm) { dm = d; m = e; }
      }
      return m;
    }
    return candidats[Math.floor(this.rnd() * candidats.length)];
  }

  entrer(a, v, s = 0) {
    this.quitter(a);
    a.voie = v;
    a.s = s;
    let liste = this.voies.get(v.cle);
    if (!liste) { liste = []; this.voies.set(v.cle, liste); }
    liste.push(a);
  }

  quitter(a) {
    if (!a.voie) return;
    const liste = this.voies.get(a.voie.cle);
    const i = liste.indexOf(a);
    if (i >= 0) liste.splice(i, 1);
    a.voie = null;
  }

  arreter(a) {
    this.quitter(a);
    a.actif = false;
  }

  mettreAJour(dt, h) {
    // Garder les distances entre véhicules sur une même voie.
    if (ECART[this.mode] > 0) {
      for (const liste of this.voies.values()) {
        if (liste.length < 2) { if (liste[0]) liste[0].devant = Infinity; continue; }
        liste.sort((p, q) => p.s - q.s);
        for (let i = 0; i < liste.length; i++) {
          liste[i].devant = i + 1 < liste.length ? liste[i + 1].s - liste[i].s : Infinity;
        }
      }
    }

    let actifs = 0;
    for (const a of this.agents) {
      if (!a.actif) continue;
      actifs++;
      this.avancer(a, dt, h);
    }
    // ajuster le nombre d'agents à la cible (affluence × part modale)
    this.actifs = actifs;
    if (actifs > this.cible) {
      // trop de monde pour l'heure : quelques habitants « rentrent chez eux »
      this.retrait = (this.retrait || 0) + (actifs - this.cible) * 0.6 * dt;
      for (let i = this.agents.length - 1; i >= 0 && this.retrait >= 1; i--) {
        const a = this.agents[i];
        if (!a.actif) continue;
        this.arreter(a);
        this.retrait -= 1;
        this.actifs--;
      }
    } else this.retrait = 0;
    if (actifs < this.cible) {
      let aLancer = Math.min(3, this.cible - actifs);
      for (const a of this.agents) {
        if (aLancer <= 0) break;
        if (!a.actif && this.lancer(a, h, false)) aLancer--;
      }
    }
  }

  avancer(a, dt, h) {
    const mode = this.mode;
    if (a.raccord) {
      // traversée du carrefour (l'agent compte déjà sur la voie suivante, avec s < 0)
      if (mode !== 'pieton') a.v = Math.min(mode === 'voiture' ? 7 : a.vitesseMax, a.v + 4 * dt);
      a.t += (a.v * dt) / a.raccord.longueur;
      if (a.t < 1) {
        a.s = -a.raccord.longueur * (1 - a.t);
        pointRaccord(a.raccord, a.t, a.p);
        return;
      }
      a.s = (a.t - 1) * a.raccord.longueur;
      a.raccord = null;
    }

    const v = a.voie;
    // vitesse visée
    let cible = mode === 'voiture' ? Math.min(a.vitesseMax, v.vitesseMax) : a.vitesseMax;
    if (ECART[mode] && a.devant < Infinity) cible = Math.min(cible, Math.max(0, (a.devant - ECART[mode]) * 1.4));
    a.v += Math.max(-8 * dt, Math.min(4 * dt, cible - a.v));
    if (mode === 'pieton') a.v = cible;
    a.s += a.v * dt;

    if (a.s >= v.longueur) {
      a.s = v.longueur;
      const n = v.arrivee;
      // arrivée à destination, ou sortie de la ville par une départementale
      if (n === a.destination || n.impasse) {
        if (mode === 'pieton' && n.impasse && n !== a.destination) {
          this.demiTour(a, v);
          return;
        } else {
          this.arreter(a);
          return;
        }
      } else {
        const e = this.choisirArete(n, v.arete, a.destination);
        const suivante = voie(e, e.a === n ? 1 : -1, mode, a.cote);
        // céder le passage si l'entrée de la voie suivante est occupée
        if (ECART[mode]) {
          const occupee = (this.voies.get(suivante.cle) || []).some((b) => b.s < ECART[mode] + 1);
          if (occupee && a.attente < 4) { a.attente += dt; a.v = 0; this.poser(a); return; }
        }
        a.attente = 0;
        this.commencerRaccord(a, v, suivante);
        if (mode === 'voiture') a.v = Math.min(a.v, 7);
        return;
      }
    }
    this.poser(a);
  }

  demiTour(a, v) {
    this.commencerRaccord(a, v, voie(v.arete, -v.sens, this.mode, a.cote));
  }

  commencerRaccord(a, v, suivante) {
    const r = raccord(v, suivante);
    this.entrer(a, suivante, -r.longueur);
    a.raccord = r;
    a.t = 0;
    pointRaccord(r, 0, a.p);
  }

  poser(a) {
    const v = a.voie;
    a.p.x = v.x0 + (v.x1 - v.x0) * (a.s / v.longueur);
    a.p.z = v.z0 + (v.z1 - v.z0) * (a.s / v.longueur);
    a.p.dx = v.dx; a.p.dz = v.dz;
  }

  // Écrit les positions dans les InstancedMesh.
  dessiner(maillages, couleurs, temps) {
    const o = Flotte._o || (Flotte._o = new THREE.Object3D());
    let i = 0;
    const y0 = HAUTEUR[this.mode];
    for (const a of this.agents) {
      if (!a.actif) continue;
      const bond = this.mode === 'pieton' ? Math.abs(Math.sin(temps * 9 + a.phase)) * 0.08 : 0;
      o.position.set(a.p.x, y0 + bond, a.p.z);
      o.rotation.set(0, Math.atan2(-a.p.dz, a.p.dx), 0);
      o.updateMatrix();
      for (let k = 0; k < maillages.length; k++) {
        const m = maillages[k];
        m.setMatrixAt(i, o.matrix);
        const pal = couleurs[k];
        if (pal) m.setColorAt(i, pal[a.couleur % pal.length]);
      }
      i++;
    }
    for (const m of maillages) {
      m.count = i;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}
