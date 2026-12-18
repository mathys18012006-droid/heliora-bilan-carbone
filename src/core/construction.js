// Accumulateur de géométrie low-poly : on empile des bandes et des pavés,
// puis on produit UNE seule BufferGeometry (un seul appel de dessin).
import * as THREE from 'three';

export class Lot {
  constructor() {
    this.pos = [];
    this.nor = [];
    this.col = [];
    this.idx = [];
    this.avecCouleurs = false;
  }

  get nbSommets() { return this.pos.length / 3; }

  // Quadrilatère a,b,c,d (chacun [x,y,z]) dans le sens trigonométrique vu depuis la normale n.
  quad(a, b, c, d, n, couleur) {
    const i = this.nbSommets;
    for (const p of [a, b, c, d]) {
      this.pos.push(p[0], p[1], p[2]);
      this.nor.push(n[0], n[1], n[2]);
      if (couleur) this.col.push(couleur.r, couleur.g, couleur.b);
      else this.col.push(1, 1, 1);
    }
    if (couleur) this.avecCouleurs = true;
    this.idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }

  // Bande horizontale de largeur l entre (x1,z1) et (x2,z2), à la hauteur y.
  bande(x1, z1, x2, z2, l, y, couleur) {
    const L = Math.hypot(x2 - x1, z2 - z1) || 1;
    const px = (-(z2 - z1) / L) * l / 2;
    const pz = ((x2 - x1) / L) * l / 2;
    this.quad(
      [x1 + px, y, z1 + pz], [x2 + px, y, z2 + pz],
      [x2 - px, y, z2 - pz], [x1 - px, y, z1 - pz],
      [0, 1, 0], couleur
    );
  }

  // Rectangle horizontal aligné sur les axes.
  rect(x0, z0, x1, z1, y, couleur) {
    const zm = (z0 + z1) / 2;
    this.bande(x0, zm, x1, zm, Math.abs(z1 - z0), y, couleur);
  }

  // Pavé (boîte) posé le long du segment (x1,z1)→(x2,z2), de largeur l, entre y0 et y1.
  pave(x1, z1, x2, z2, l, y0, y1, couleur, sansDessous = true) {
    const L = Math.hypot(x2 - x1, z2 - z1) || 1;
    const dx = (x2 - x1) / L, dz = (z2 - z1) / L;
    const px = -dz * l / 2, pz = dx * l / 2;
    // s = début / fin, t = côté +p / -p, h = bas / haut
    const P = (fin, plus, haut) => [
      (fin ? x2 : x1) + (plus ? px : -px),
      haut ? y1 : y0,
      (fin ? z2 : z1) + (plus ? pz : -pz),
    ];
    const np = [-dz, 0, dx];
    // dessus
    this.quad(P(0, 1, 1), P(1, 1, 1), P(1, 0, 1), P(0, 0, 1), [0, 1, 0], couleur);
    if (!sansDessous) this.quad(P(0, 0, 0), P(1, 0, 0), P(1, 1, 0), P(0, 1, 0), [0, -1, 0], couleur);
    // côté +p
    this.quad(P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), P(0, 1, 1), np, couleur);
    // côté -p
    this.quad(P(1, 0, 0), P(0, 0, 0), P(0, 0, 1), P(1, 0, 1), [dz, 0, -dx], couleur);
    // bout (fin)
    this.quad(P(1, 1, 0), P(1, 0, 0), P(1, 0, 1), P(1, 1, 1), [dx, 0, dz], couleur);
    // bout (début)
    this.quad(P(0, 0, 0), P(0, 1, 0), P(0, 1, 1), P(0, 0, 1), [-dx, 0, -dz], couleur);
  }

  // Boîte alignée sur les axes.
  boite(x0, y0, z0, x1, y1, z1, couleur) {
    const zm = (z0 + z1) / 2;
    this.pave(x0, zm, x1, zm, Math.abs(z1 - z0), y0, y1, couleur);
  }

  // Face plane (3 ou 4 points [x,y,z]) ; « dehors » = vecteur indiquant le côté visible.
  // L'ordre des sommets est corrigé automatiquement.
  face(points, dehors, couleur) {
    let [a, b, c] = points;
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[0] * dehors[0] + n[1] * dehors[1] + n[2] * dehors[2] < 0) {
      points = points.slice().reverse();
      n = n.map((x) => -x);
    }
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    n = n.map((x) => x / l);
    if (points.length === 4) { this.quad(points[0], points[1], points[2], points[3], n, couleur); return; }
    const i = this.nbSommets;
    for (const p of points) {
      this.pos.push(p[0], p[1], p[2]);
      this.nor.push(n[0], n[1], n[2]);
      if (couleur) this.col.push(couleur.r, couleur.g, couleur.b); else this.col.push(1, 1, 1);
    }
    if (couleur) this.avecCouleurs = true;
    this.idx.push(i, i + 1, i + 2);
  }

  // Toit à deux pans posé sur le rectangle, faîtage parallèle au plus grand côté.
  toitDeuxPans(x0, z0, x1, z1, y, h, couleur, debord = 0.4) {
    x0 -= debord; z0 -= debord; x1 += debord; z1 += debord;
    if (x1 - x0 >= z1 - z0) {
      const zm = (z0 + z1) / 2, H = y + h;
      this.face([[x0, y, z0], [x1, y, z0], [x1, H, zm], [x0, H, zm]], [0, 1, -1], couleur);
      this.face([[x0, y, z1], [x1, y, z1], [x1, H, zm], [x0, H, zm]], [0, 1, 1], couleur);
      this.face([[x0, y, z0], [x0, y, z1], [x0, H, zm]], [-1, 0, 0], couleur);
      this.face([[x1, y, z0], [x1, y, z1], [x1, H, zm]], [1, 0, 0], couleur);
    } else {
      const xm = (x0 + x1) / 2, H = y + h;
      this.face([[x0, y, z0], [x0, y, z1], [xm, H, z1], [xm, H, z0]], [-1, 1, 0], couleur);
      this.face([[x1, y, z0], [x1, y, z1], [xm, H, z1], [xm, H, z0]], [1, 1, 0], couleur);
      this.face([[x0, y, z0], [x1, y, z0], [xm, H, z0]], [0, 0, -1], couleur);
      this.face([[x0, y, z1], [x1, y, z1], [xm, H, z1]], [0, 0, 1], couleur);
    }
  }

  // Pyramide (toit de beffroi, tas de copeaux…).
  pyramide(x0, z0, x1, z1, y, h, couleur) {
    const s = [(x0 + x1) / 2, y + h, (z0 + z1) / 2];
    this.face([[x0, y, z0], [x1, y, z0], s], [0, 1, -1], couleur);
    this.face([[x1, y, z0], [x1, y, z1], s], [1, 1, 0], couleur);
    this.face([[x1, y, z1], [x0, y, z1], s], [0, 1, 1], couleur);
    this.face([[x0, y, z1], [x0, y, z0], s], [-1, 1, 0], couleur);
  }

  // Cylindre à facettes (cheminées, silos).
  cylindre(x, z, r, y0, y1, couleur, segments = 10) {
    const P = (k, y) => {
      const a = (k / segments) * Math.PI * 2;
      return [x + Math.cos(a) * r, y, z + Math.sin(a) * r];
    };
    for (let k = 0; k < segments; k++) {
      const a = ((k + 0.5) / segments) * Math.PI * 2;
      this.face([P(k, y0), P(k + 1, y0), P(k + 1, y1), P(k, y1)], [Math.cos(a), 0, Math.sin(a)], couleur);
      this.face([[x, y1, z], P(k, y1), P(k + 1, y1)], [0, 1, 0], couleur);
    }
  }

  geometrie() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3));
    if (this.avecCouleurs) g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    g.computeBoundingSphere();
    return g;
  }

  maillage(materiau) {
    return new THREE.Mesh(this.geometrie(), materiau);
  }
}

// Générateur pseudo-aléatoire reproductible : la ville est identique à chaque chargement.
export function aleatoire(graine = 1) {
  let a = graine >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
