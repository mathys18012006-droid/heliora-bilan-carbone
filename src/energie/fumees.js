// Fumées des cheminées (particules). Le débit de chaque type de source est
// proportionnel à son intensité d'émission : definirIntensite({ incinerateur: 0.6 })
// réduit d'autant le panache de l'incinérateur (1 = scénario de référence).
import * as THREE from 'three';
import { aleatoire } from '../core/construction.js';
import { temps } from '../core/temps.js';
import { surQualite } from '../core/qualite.js';

export const VENT = { x: 2.2, z: -0.7 }; // le vent vient de l'ouest-sud-ouest

const pic = (h, c, l) => Math.exp(-(((h - c) / l) ** 2));
// Chauffage des logements : plus fort le matin et le soir.
const chauffage = (h) => 0.35 + 0.65 * Math.max(pic(h, 7.5, 1.5), pic(h, 20, 2.5));

const TYPES = {
  incinerateur: { debit: 14, vie: 14, taille: [7, 30], alpha: 0.5, montee: 5, couleur: '#e9ebee', activite: () => 1 },
  chaufferie: { debit: 6, vie: 9, taille: [4, 16], alpha: 0.42, montee: 3.5, couleur: '#dcd8d0', activite: (h) => 0.6 + 0.4 * chauffage(h) },
  logement: { debit: 0.7, vie: 5, taille: [1.6, 6.5], alpha: 0.32, montee: 1.4, couleur: '#bdb9b2', activite: chauffage },
  maison: { debit: 0.45, vie: 4.5, taille: [1.3, 5], alpha: 0.3, montee: 1.2, couleur: '#bdb9b2', activite: chauffage },
};

export function creerFumees(app, cheminees) {
  const CAPACITE = 1800;
  const pos = new Float32Array(CAPACITE * 3);
  const alpha = new Float32Array(CAPACITE);
  const taille = new Float32Array(CAPACITE);
  const teinte = new Float32Array(CAPACITE * 3);
  const parts = Array.from({ length: CAPACITE }, () => ({ vivante: false }));

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('alpha', new THREE.BufferAttribute(alpha, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('taille', new THREE.BufferAttribute(taille, 1).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('teinte', new THREE.BufferAttribute(teinte, 3).setUsage(THREE.DynamicDrawUsage));

  const uniformes = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { echelle: { value: 400 }, lumiere: { value: 1 } }]);
  const mat = new THREE.ShaderMaterial({
    uniforms: uniformes, transparent: true, depthWrite: false, fog: true,
    vertexShader: `
      attribute float alpha; attribute float taille; attribute vec3 teinte;
      uniform float echelle;
      varying float vAlpha; varying vec3 vTeinte;
      #include <common>
      #include <fog_pars_vertex>
      void main() {
        vAlpha = alpha; vTeinte = teinte;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = taille * echelle / max(1.0, -mvPosition.z);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float lumiere;
      varying float vAlpha; varying vec3 vTeinte;
      #include <common>
      #include <fog_pars_fragment>
      void main() {
        vec2 d = gl_PointCoord - 0.5;
        float r = dot(d, d) * 4.0;
        if (r > 1.0) discard;
        float a = vAlpha * pow(1.0 - r, 1.5);
        gl_FragColor = vec4(vTeinte * lumiere, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const points = new THREE.Points(geo, mat);
  points.name = 'fumees';
  points.frustumCulled = false;
  points.renderOrder = 3;
  app.scene.add(points);

  const rnd = aleatoire(77);
  const intensite = { incinerateur: 1, chaufferie: 1, logement: 1, maison: 1 };
  let densite = 1;
  surQualite((n) => { densite = n === 'haute' ? 1 : 0.4; });
  const sources = cheminees.map((c) => ({ ...c, cumul: rnd(), def: TYPES[c.type] || TYPES.logement }));
  const couleurs = Object.fromEntries(Object.entries(TYPES).map(([k, t]) => [k, new THREE.Color(t.couleur)]));
  const taillePx = new THREE.Vector2();
  let libre = 0;

  function emettre(s) {
    for (let k = 0; k < CAPACITE; k++) {
      const i = (libre + k) % CAPACITE;
      const p = parts[i];
      if (p.vivante) continue;
      libre = (i + 1) % CAPACITE;
      const d = s.def;
      p.vivante = true;
      p.age = 0;
      p.vie = d.vie * (0.8 + rnd() * 0.4);
      p.x = s.x + (rnd() - 0.5) * s.r; p.y = s.y; p.z = s.z + (rnd() - 0.5) * s.r;
      p.vy = d.montee * (0.8 + rnd() * 0.4);
      p.def = d;
      p.couleur = couleurs[s.type] || couleurs.logement;
      return;
    }
  }

  app.surMiseAJour((dtReel) => {
    const dt = temps.pause ? 0 : dtReel;
    const h = temps.heure;
    // émission
    for (const s of sources) {
      const d = s.def;
      s.cumul += d.debit * d.activite(h) * (intensite[s.type] ?? 1) * densite * dt;
      while (s.cumul >= 1) { s.cumul -= 1; emettre(s); }
    }
    // mouvement : montée qui ralentit, dérive avec le vent (plus fort en hauteur)
    let n = 0;
    for (let i = 0; i < CAPACITE; i++) {
      const p = parts[i];
      if (!p.vivante) continue;
      p.age += dt;
      if (p.age >= p.vie) { p.vivante = false; continue; }
      const t = p.age / p.vie;
      const vent = 0.4 + Math.min(1.6, (p.y - 10) / 40);
      p.x += VENT.x * vent * dt;
      p.z += VENT.z * vent * dt;
      p.y += p.vy * dt;
      p.vy *= 1 - 0.35 * dt;
      pos[n * 3] = p.x; pos[n * 3 + 1] = p.y; pos[n * 3 + 2] = p.z;
      alpha[n] = p.def.alpha * Math.min(1, t * 6) * (1 - t);
      taille[n] = p.def.taille[0] + (p.def.taille[1] - p.def.taille[0]) * Math.sqrt(t);
      teinte[n * 3] = p.couleur.r; teinte[n * 3 + 1] = p.couleur.g; teinte[n * 3 + 2] = p.couleur.b;
      n++;
    }
    geo.setDrawRange(0, n);
    for (const nom of ['position', 'alpha', 'taille', 'teinte']) geo.attributes[nom].needsUpdate = true;

    // taille des points en pixels : dépend de la hauteur de l'écran et du champ de vision
    app.renderer.getDrawingBufferSize(taillePx);
    uniformes.echelle.value = (taillePx.y / 2) / Math.tan(THREE.MathUtils.degToRad(app.camera.fov / 2));
    const nuit = app.jourNuit?.etat.nuit ?? 0;
    uniformes.lumiere.value = 1 - 0.72 * nuit;
  });

  return {
    intensite,
    definirIntensite(valeurs) { Object.assign(intensite, valeurs); },
    nombre: () => geo.drawRange.count,
  };
}
