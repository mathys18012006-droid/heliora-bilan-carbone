// Réseau de chaleur urbain : canalisations qui s'illuminent, la chaleur
// part de l'incinérateur et de la chaufferie biomasse vers les quartiers.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Lot } from '../core/construction.js';
import { temps } from '../core/temps.js';

const O = 10.75; // décalage depuis l'axe de l'avenue : bordure du trottoir

// Tracés (coordonnées au sol). Chaque branche part d'un point d'une branche
// précédente, pour que la chaleur « coule » de façon continue.
const BRANCHES = [
  { nom: 'tronc', depart: null, points: [[178, 116], [178, 100 + O], [-100 - O, 100 + O], [-100 - O, 0 + O]] },
  { nom: 'chaufferie', source: true, points: [[133, 40], [133, 100 + O]] },
  { nom: 'habitat-ouest', depart: 'tronc', points: [[-100 + O, 100 + O], [-100 + O, -200 + O]] },
  { nom: 'habitat-centre', depart: 'tronc', points: [[0 - O, 100 + O], [0 - O, -200 + O]] },
  { nom: 'habitat-nord', depart: 'habitat-centre', points: [[0 - O, -100 - O], [-200 + O, -100 - O]] },
  { nom: 'habitat-nord-est', depart: 'habitat-centre', points: [[0 - O, -100 - O], [100 - O, -100 - O]] },
  { nom: 'habitat-milieu', depart: 'habitat-ouest', points: [[-100 + O, -100 + O], [-200 + O, -100 + O]] },
];

function longueurJusqua(points, cible) {
  // distance le long de la polyligne jusqu'au point le plus proche de la cible
  let cumul = 0, meilleure = Infinity, res = 0;
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1], [bx, bz] = points[i];
    const L = Math.hypot(bx - ax, bz - az);
    const u = Math.max(0, Math.min(1, ((cible[0] - ax) * (bx - ax) + (cible[1] - az) * (bz - az)) / (L * L)));
    const d = Math.hypot(ax + (bx - ax) * u - cible[0], az + (bz - az) * u - cible[1]);
    if (d < meilleure) { meilleure = d; res = cumul + L * u; }
    cumul += L;
  }
  return res;
}

export function creerReseauChaleur(app) {
  const debuts = {};
  const geos = [];
  let longueurTotale = 0;
  for (const br of BRANCHES) {
    let s0 = 0;
    if (br.depart) {
      const parent = BRANCHES.find((b) => b.nom === br.depart);
      s0 = debuts[parent.nom] + longueurJusqua(parent.points, br.points[0]);
    }
    debuts[br.nom] = s0;
    let s = s0;
    for (let i = 1; i < br.points.length; i++) {
      const [ax, az] = br.points[i - 1], [bx, bz] = br.points[i];
      const L = Math.hypot(bx - ax, bz - az);
      const dx = (bx - ax) / L, dz = (bz - az) / L;
      const lot = new Lot();
      lot.pave(ax - dx * 0.5, az - dz * 0.5, bx + dx * 0.5, bz + dz * 0.5, 1.0, 0.06, 0.62);
      const g = lot.geometrie();
      // abscisse curviligne de chaque sommet (pour faire défiler les pulsations)
      const p = g.attributes.position;
      const abs = new Float32Array(p.count);
      for (let k = 0; k < p.count; k++) abs[k] = s + (p.getX(k) - ax) * dx + (p.getZ(k) - az) * dz;
      g.setAttribute('abscisse', new THREE.BufferAttribute(abs, 1));
      g.deleteAttribute('normal');
      geos.push(g);
      s += L;
      longueurTotale += L;
    }
  }
  const geo = mergeGeometries(geos);

  const uniformes = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
    temps: { value: 0 }, intensite: { value: 1 },
    base: { value: new THREE.Color('#5b2c17') }, chaud: { value: new THREE.Color('#ff8a3d') },
  }]);
  const mat = new THREE.ShaderMaterial({
    uniforms: uniformes, fog: true,
    vertexShader: `
      attribute float abscisse; varying float vS;
      #include <common>
      #include <fog_pars_vertex>
      void main() {
        vS = abscisse;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float temps; uniform float intensite; uniform vec3 base; uniform vec3 chaud;
      varying float vS;
      #include <common>
      #include <fog_pars_fragment>
      void main() {
        float p = fract(vS / 16.0 - temps * 0.9);
        float pulse = smoothstep(0.0, 0.12, p) * smoothstep(0.55, 0.12, p);
        vec3 c = mix(base, chaud, 0.3 + 0.7 * pulse * intensite);
        gl_FragColor = vec4(c * (1.0 + 0.6 * pulse * intensite), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const m = new THREE.Mesh(geo, mat);
  m.name = 'reseau-de-chaleur';
  app.scene.add(m);

  const pic = (h, c, l) => Math.exp(-(((h - c) / l) ** 2));
  let facteur = 1; // ex. : moins de logements à chauffer après rénovation
  app.surMiseAJour((dt, t) => {
    if (!temps.pause) uniformes.temps.value = t;
    const h = temps.heure;
    const besoin = 0.45 + 0.55 * Math.max(pic(h, 7.5, 1.5), pic(h, 20, 2.5));
    uniformes.intensite.value = besoin * facteur;
  });

  return { longueur: Math.round(longueurTotale), maillage: m, definirIntensite(f) { facteur = f; } };
}
