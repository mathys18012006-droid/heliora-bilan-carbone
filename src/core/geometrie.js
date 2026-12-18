// Outils 2D sur le plan du sol (x vers l'est, z vers le sud).

// Remplace chaque angle d'une polyligne par une courbe douce de rayon donné.
export function arrondirPolyligne(points, rayon = 10, pas = 3) {
  if (points.length < 3) return points.map((p) => [p[0], p[1]]);
  const sortie = [[points[0][0], points[0][1]]];
  for (let i = 1; i < points.length - 1; i++) {
    const [ax, az] = points[i - 1], [cx, cz] = points[i], [bx, bz] = points[i + 1];
    const l1 = Math.hypot(cx - ax, cz - az), l2 = Math.hypot(bx - cx, bz - cz);
    const d1x = (cx - ax) / l1, d1z = (cz - az) / l1;
    const d2x = (bx - cx) / l2, d2z = (bz - cz) / l2;
    const cos = Math.max(-1, Math.min(1, d1x * d2x + d1z * d2z));
    const theta = Math.acos(cos);
    if (theta < 1e-3) { sortie.push([cx, cz]); continue; }
    const t = Math.min(rayon * Math.tan(theta / 2), l1 / 2, l2 / 2);
    const p1 = [cx - d1x * t, cz - d1z * t], p2 = [cx + d2x * t, cz + d2z * t];
    const n = Math.max(3, Math.ceil((theta * rayon) / pas));
    for (let k = 0; k <= n; k++) {
      const u = k / n, v = 1 - u;
      sortie.push([
        v * v * p1[0] + 2 * v * u * cx + u * u * p2[0],
        v * v * p1[1] + 2 * v * u * cz + u * u * p2[1],
      ]);
    }
  }
  const der = points[points.length - 1];
  sortie.push([der[0], der[1]]);
  return sortie;
}

// Polyligne mesurée : position et orientation à une distance donnée depuis le début.
export class Polyligne {
  constructor(points, boucle = false) {
    this.points = points.slice();
    if (boucle) this.points.push(points[0]);
    this.cumul = [0];
    for (let i = 1; i < this.points.length; i++) {
      const [ax, az] = this.points[i - 1], [bx, bz] = this.points[i];
      this.cumul.push(this.cumul[i - 1] + Math.hypot(bx - ax, bz - az));
    }
    this.longueur = this.cumul[this.cumul.length - 1];
    this.boucle = boucle;
  }

  // Renvoie { x, z, angle } ; angle = cap (rotation autour de y) pour un objet orienté selon +x.
  point(d, sortie = {}) {
    if (this.boucle) d = ((d % this.longueur) + this.longueur) % this.longueur;
    else d = Math.max(0, Math.min(this.longueur, d));
    let lo = 0, hi = this.cumul.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (this.cumul[m] <= d) lo = m; else hi = m;
    }
    const [ax, az] = this.points[lo], [bx, bz] = this.points[hi];
    const seg = this.cumul[hi] - this.cumul[lo] || 1;
    const u = (d - this.cumul[lo]) / seg;
    sortie.x = ax + (bx - ax) * u;
    sortie.z = az + (bz - az) * u;
    sortie.angle = Math.atan2(-(bz - az), bx - ax);
    return sortie;
  }

  // Distance le long de la polyligne du point le plus proche de (x, z).
  projeter(x, z) {
    let meilleure = Infinity, dist = 0;
    for (let i = 1; i < this.points.length; i++) {
      const [ax, az] = this.points[i - 1], [bx, bz] = this.points[i];
      const vx = bx - ax, vz = bz - az, l2 = vx * vx + vz * vz || 1;
      const u = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / l2));
      const px = ax + vx * u, pz = az + vz * u;
      const e = (px - x) ** 2 + (pz - z) ** 2;
      if (e < meilleure) { meilleure = e; dist = this.cumul[i - 1] + Math.sqrt(l2) * u; }
    }
    return dist;
  }
}
