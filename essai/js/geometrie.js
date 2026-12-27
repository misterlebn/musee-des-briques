'use strict';
/* ------------------------------------------------------------------
   geometrie.js : constructeur de maillages pour le décor et les objets
   matières : voir l'ordre dans shaders.js (FS_MATIERE)
   ------------------------------------------------------------------ */
const MAT = { beton: 0, murbrique: 1, tole: 2, acier: 3, bois: 4, parquet: 5, marbre: 6, platre: 7, carton: 8, paves: 9, vrac: 10, brut: 11, tapis: 12, damier: 13, lisse: 14, larme: 15 };
/* taille en mètres d'une répétition de chaque texture */
const TUILE = [4, 1.76, 2.2, 1.5, 1.2, 1.6, 2, 2.4, 1, 1.4, 2.2, 1.8, .9, 2, 1, 1];

class Geo {
  constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.m = []; this.i = []; this.mat = 14; this.col = [255, 255, 255, 0]; this.par = [0, 0, 0]; this.T = null; this.ech = 0; }
  /* réglage courant : matière, couleur, options { lum, ro, met, ech } */
  s(mat, hex = '#ffffff', o = {}) {
    this.mat = mat; const c = hexRgb(hex); this.col = [Math.round(c[0] * 255), Math.round(c[1] * 255), Math.round(c[2] * 255), Math.round(clamp((o.lum || 0) / 8, 0, 1) * 255)];
    this.par = [o.lum ? (o.bord ? 2 : 1) : 0, o.ro ? Math.max(1, Math.round(o.ro * 255)) : 0, Math.round((o.met || 0) * 255)]; this.ech = o.ech || TUILE[mat]; return this;
  }
  tr(M) { this.T = M; return this; }
  vert(p, n, u) {
    if (this.T) { p = M4.point(this.T, p); n = V.norm(M4.dir(this.T, n)); }
    this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.u.push(u[0], u[1]); this.c.push(...this.col); this.m.push(this.mat, ...this.par); return this.p.length / 3 - 1;
  }
  uv(p, n) { const a = Math.abs(n[0]), b = Math.abs(n[1]), c = Math.abs(n[2]), e = 1 / this.ech; return b >= a && b >= c ? [p[0] * e, p[2] * e] : a >= c ? [p[2] * e, p[1] * e] : [p[0] * e, p[1] * e]; }
  /* quadrilatère a b c d dans le sens direct vu de face */
  quad(a, b, c, d, uvs, n) {
    n = n || V.norm(V.cross(V.sub(c, a), V.sub(d, b))); const w = [a, b, c, d].map((p, i) => this.vert(p, n, uvs ? uvs[i] : this.uv(p, n)));
    this.i.push(w[0], w[1], w[2], w[0], w[2], w[3]); return this;
  }
  tri(a, b, c, n) { n = n || V.norm(V.cross(V.sub(b, a), V.sub(c, a))); const w = [a, b, c].map(p => this.vert(p, n, this.uv(p, n))); this.i.push(...w); return this; }
  /* boîte ; sauf : faces à omettre parmi 'xXyYzZ' ; ch : chanfrein */
  boite(x0, y0, z0, x1, y1, z1, sauf = '', ch = 0) {
    if (ch) return this.boiteCh(x0, y0, z0, x1, y1, z1, ch);
    if (!sauf.includes('X')) this.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    if (!sauf.includes('x')) this.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    if (!sauf.includes('Y')) this.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    if (!sauf.includes('y')) this.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
    if (!sauf.includes('Z')) this.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    if (!sauf.includes('z')) this.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    return this;
  }
  boiteCh(x0, y0, z0, x1, y1, z1, e) { // arêtes adoucies : accroche la lumière
    const c = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], h = [(x1 - x0) / 2, (y1 - y0) / 2, (z1 - z0) / 2]; e = Math.min(e, h[0] * .9, h[1] * .9, h[2] * .9);
    const P = (sx, sy, sz, ax) => { const r = [sx * h[0], sy * h[1], sz * h[2]]; for (let i = 0; i < 3; i++) if (i !== ax) r[i] -= Math.sign(r[i]) * e; return [c[0] + r[0], c[1] + r[1], c[2] + r[2]]; };
    const f = (a, b, d, w) => { if (V.dot(V.cross(V.sub(b, a), V.sub(d, a)), V.sub(a, c)) < 0) w ? this.quad(a, w, d, b) : this.tri(a, d, b); else w ? this.quad(a, b, d, w) : this.tri(a, b, d); };
    for (const s of [-1, 1]) { f(P(s, -1, -1, 0), P(s, 1, -1, 0), P(s, 1, 1, 0), P(s, -1, 1, 0)); f(P(-1, s, -1, 1), P(1, s, -1, 1), P(1, s, 1, 1), P(-1, s, 1, 1)); f(P(-1, -1, s, 2), P(1, -1, s, 2), P(1, 1, s, 2), P(-1, 1, s, 2)); }
    for (const a of [-1, 1]) for (const b of [-1, 1]) {
      f(P(-1, a, b, 1), P(1, a, b, 1), P(1, a, b, 2), P(-1, a, b, 2)); f(P(a, -1, b, 0), P(a, 1, b, 0), P(a, 1, b, 2), P(a, -1, b, 2)); f(P(a, b, -1, 0), P(a, b, 1, 0), P(a, b, 1, 1), P(a, b, -1, 1));
      for (const d of [-1, 1]) f(P(a, b, d, 0), P(a, b, d, 1), P(a, b, d, 2));
    }
    return this;
  }
  /* surface de révolution autour de Y : profil [[r,y],...] du bas vers le haut ; lisse */
  tour(cx, cy, cz, prof, n = 20, arc = TAU, dep = 0) {
    const base = this.p.length / 3, k = prof.length, nm = [];
    for (let j = 0; j < k; j++) { const a = prof[Math.max(0, j - 1)], b = prof[Math.min(k - 1, j + 1)]; const dr = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dr, dy) || 1; nm.push([dy / l, -dr / l]); }
    let L = 0; const lg = prof.map((p, j) => L += j ? Math.hypot(p[0] - prof[j - 1][0], p[1] - prof[j - 1][1]) : 0);
    for (let i = 0; i <= n; i++) { const a = dep + i / n * arc, c = Math.cos(a), s = Math.sin(a); for (let j = 0; j < k; j++) this.vert([cx + c * prof[j][0], cy + prof[j][1], cz + s * prof[j][0]], [c * nm[j][0], nm[j][1], s * nm[j][0]], [a * Math.max(.05, prof[j][0]) / this.ech, lg[j] / this.ech]); }
    for (let i = 0; i < n; i++) for (let j = 0; j < k - 1; j++) { const a = base + i * k + j, b = a + k; this.i.push(a, a + 1, b + 1, a, b + 1, b); }
    return this;
  }
  /* cylindre à arêtes vives */
  cyl(cx, y0, cz, r, y1, n = 16, r1 = r, bouts = true) {
    this.tour(cx, 0, cz, [[r, y0], [r1, y1]], n); if (bouts) { this.tour(cx, 0, cz, [[r1, y1], [0.0001, y1]], n); this.tour(cx, 0, cz, [[0.0001, y0], [r, y0]], n); } return this;
  }
  /* tube entre deux points */
  tube(a, b, r, n = 8, r1 = r, bouts = false) {
    const d = V.sub(b, a), l = V.len(d), w = V.mul(d, 1 / l), up = Math.abs(w[1]) > .95 ? [1, 0, 0] : [0, 1, 0], u = V.norm(V.cross(up, w)), v = V.cross(w, u), base = this.p.length / 3;
    for (let i = 0; i <= n; i++) { const t = i / n * TAU, c = Math.cos(t), s = Math.sin(t), q = V.add(V.mul(u, c), V.mul(v, s)); this.vert(V.mad(a, q, r), q, [i / n * r * 6 / this.ech, 0]); this.vert(V.mad(b, q, r1), q, [i / n * r * 6 / this.ech, l / this.ech]); }
    for (let i = 0; i < n; i++) { const k = base + i * 2; this.i.push(k, k + 2, k + 3, k, k + 3, k + 1); }
    if (bouts) for (const [p, q, s, rr] of [[a, V.mul(w, -1), -1, r], [b, w, 1, r1]]) { const c = this.vert(p, q, [0, 0]); for (let i = 0; i < n; i++) { const e = j => { const t = j / n * TAU; return this.vert(V.add(p, V.add(V.mul(u, Math.cos(t) * rr), V.mul(v, Math.sin(t) * rr))), q, [Math.cos(t), Math.sin(t)]); }; const A = e(i), B = e(i + 1); s > 0 ? this.i.push(c, A, B) : this.i.push(c, B, A); } }
    return this;
  }
  chemin(pts, r, n = 8) { for (let i = 1; i < pts.length; i++) { this.tube(pts[i - 1], pts[i], r, n); if (i < pts.length - 1) this.sphere(pts[i][0], pts[i][1], pts[i][2], r, n, 6); } return this; }
  sphere(cx, cy, cz, r, n = 16, k = 10, ry = r, a0 = 0, a1 = Math.PI) { const p = []; for (let j = 0; j <= k; j++) { const a = a1 + (a0 - a1) * j / k; p.push([Math.max(1e-4, Math.sin(a) * r), Math.cos(a) * ry]); } return this.tour(cx, cy, cz, p, n); }
  /* prisme : contour [[x,y]...] dans le plan XY, extrudé de z0 à z1 */
  prisme(pts, z0, z1) {
    const k = pts.length; let A = 0; for (let i = 0; i < k; i++) { const a = pts[i], b = pts[(i + 1) % k]; A += a[0] * b[1] - b[0] * a[1]; } if (A < 0) pts = pts.slice().reverse();
    for (let i = 0; i < k; i++) { const a = pts[i], b = pts[(i + 1) % k]; this.quad([a[0], a[1], z1], [a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1]); }
    for (let i = 1; i < k - 1; i++) { this.tri([...pts[0], z1], [...pts[i], z1], [...pts[i + 1], z1], [0, 0, 1]); this.tri([...pts[0], z0], [...pts[i + 1], z0], [...pts[i], z0], [0, 0, -1]); }
    return this;
  }
  bornes() { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (let i = 0; i < this.p.length; i += 3) for (let k = 0; k < 3; k++) { const v = this.p[i + k]; if (v < b[k]) b[k] = v; if (v > b[k + 3]) b[k + 3] = v; } return b; }
  pack() {
    const n = this.p.length / 3, B = new ArrayBuffer(n * 32), f = new Float32Array(B), b = new Int8Array(B), u = new Uint8Array(B);
    for (let i = 0; i < n; i++) {
      f[i * 8] = this.p[i * 3]; f[i * 8 + 1] = this.p[i * 3 + 1]; f[i * 8 + 2] = this.p[i * 3 + 2]; for (let k = 0; k < 3; k++) b[i * 32 + 12 + k] = Math.round(clamp(this.n[i * 3 + k], -1, 1) * 127);
      f[i * 8 + 4] = this.u[i * 2]; f[i * 8 + 5] = this.u[i * 2 + 1]; for (let k = 0; k < 4; k++) { u[i * 32 + 24 + k] = this.c[i * 4 + k]; u[i * 32 + 28 + k] = this.m[i * 4 + k]; }
    }
    return [new Uint8Array(B), n > 65535 ? new Uint32Array(this.i) : new Uint16Array(this.i), this.i.length];
  }
}
