'use strict';
/* ------------------------------------------------------------------
   briques.js : les couleurs, les recettes, le modeleur en voxels et
   la découpe automatique d'un volume en briques à tenons
   Unités : 1 tenon = 10 cm, 1 brique = 12 cm de haut
   ------------------------------------------------------------------ */
const PAS = .1, HAUT = .12;

/* type 0 = plastique, 1 = transparent, 2 = doré */
const COULEURS = [
  null,
  { id: 1, l: 'R', nom: 'Rouge', hex: '#D8121C', type: 0, base: true },
  { id: 2, l: 'J', nom: 'Jaune', hex: '#FFC90A', type: 0, base: true },
  { id: 3, l: 'B', nom: 'Bleu', hex: '#0A55C8', type: 0, base: true },
  { id: 4, l: 'W', nom: 'Blanc', hex: '#F3F3EE', type: 0, base: true },
  { id: 5, l: 'O', nom: 'Orange', hex: '#FF7410', type: 0, mix: [1, 2] },
  { id: 6, l: 'V', nom: 'Vert', hex: '#0B9A3C', type: 0, mix: [2, 3] },
  { id: 7, l: 'M', nom: 'Violet', hex: '#7A2CC4', type: 0, mix: [1, 3] },
  { id: 8, l: 'K', nom: 'Rose', hex: '#FF7DB4', type: 0, mix: [1, 4] },
  { id: 9, l: 'A', nom: 'Azur', hex: '#55B4F2', type: 0, mix: [3, 4] },
  { id: 10, l: 'C', nom: 'Crème', hex: '#F0D6A2', type: 0, mix: [2, 4] },
  { id: 11, l: 'N', nom: 'Marron', hex: '#7B4320', type: 0, mix: [1, 6] },
  { id: 12, l: 'T', nom: 'Turquoise', hex: '#06A9A6', type: 0, mix: [3, 6] },
  { id: 13, l: 'L', nom: 'Citron vert', hex: '#A4D312', type: 0, mix: [2, 6] },
  { id: 14, l: 'X', nom: 'Noir', hex: '#1D1E22', type: 0, mix: [3, 11] },
  { id: 15, l: 'G', nom: 'Gris', hex: '#8B949B', type: 0, mix: [4, 14] },
  { id: 16, l: 'Q', nom: 'Transparent', hex: '#BFE9FF', type: 1, trouve: 'sous-sol' },
  { id: 17, l: 'D', nom: 'Doré', hex: '#FFC234', type: 2, trouve: 'chambre forte' },
];
const NBC = COULEURS.length;
const LETTRE = {}; COULEURS.forEach(c => { if (c) LETTRE[c.l] = c.id; });
const melange = (a, b) => { const c = COULEURS.find(c => c && c.mix && ((c.mix[0] === a && c.mix[1] === b) || (c.mix[0] === b && c.mix[1] === a))); return c ? c.id : 0; };
/* rareté d'une couleur : fait monter la valeur des œuvres */
const RARETE = [0, 1, 1, 1, 1, 1.15, 1.15, 1.15, 1.15, 1.15, 1.15, 1.3, 1.3, 1.3, 1.45, 1.6, 1.9, 2.6];

/* ---------- le modeleur : volume dense partagé, 128 x 112 x 128 ---------- */
const VX = 128, VH = 112, VO = 64;
const volume = new Uint8Array(VX * VX * VH);
const vi = (x, y, z) => ((y * VX + (z + VO)) * VX + (x + VO));

class Modele {
  constructor(ech = 1) { volume.fill(0); this.ech = ech; /* grand format : la même sculpture, taillée plus finement */ this.sym = false; this.mode = 0; this.b = [VO, VH, VO, -VO, -1, -VO]; }
  /* écriture d'un voxel. mode 0 : ajoute, 1 : repeint l'existant, 2 : creuse, 3 : ajoute seulement dans le vide */
  put(x, y, z, c) {
    if (x < -VO || x >= VO || z < -VO || z >= VO || y < 0 || y >= VH) return;
    const i = vi(x, y, z), was = volume[i];
    if (this.mode === 1 && !was) return;
    if (this.mode === 3 && was) return;
    volume[i] = this.mode === 2 ? 0 : c;
    const b = this.b; if (x < b[0]) b[0] = x; if (y < b[1]) b[1] = y; if (z < b[2]) b[2] = z; if (x > b[3]) b[3] = x; if (y > b[4]) b[4] = y; if (z > b[5]) b[5] = z;
  }
  w(x, y, z, c) { this.put(x, y, z, c); if (this.sym) this.put(-x - 1, y, z, c); }
  v(x, y, z, c) { const k = this.ech, r = Math.round; if (k === 1) this.w(x, y, z, c); else for (let j = r(y * k); j < r((y + 1) * k); j++) for (let q = r(z * k); q < r((z + 1) * k); q++) for (let i = r(x * k); i < r((x + 1) * k); i++) this.w(i, j, q, c); return this; }
  /* remplissage général : bornes en tenons, test au centre du voxel */
  f(x0, y0, z0, x1, y1, z1, t, c) {
    const k = this.ech, a = Math.floor(x0 * k), b = Math.ceil(x1 * k), e = Math.floor(z0 * k), f = Math.ceil(z1 * k), g = Math.max(0, Math.floor(y0 * k / 1.2)), h = Math.ceil(y1 * k / 1.2), F = Math.floor;
    const fn = typeof c === 'function';
    for (let y = g; y < h; y++) for (let z = e; z < f; z++) for (let x = a; x < b; x++) {
      const X = (x + .5) / k, Y = (y + .5) * 1.2 / k, Z = (z + .5) / k;
      if (t(X, Y, Z)) { const q = fn ? c(X, Y, Z, F(x / k), F(y / k), F(z / k)) : c; if (q) this.w(x, y, z, q); }
    }
    return this;
  }
  /* ellipsoïde */
  e(cx, cy, cz, rx, ry, rz, c) { return this.f(cx - rx, cy - ry, cz - rz, cx + rx, cy + ry, cz + rz, (x, y, z) => { x = (x - cx) / rx; y = (y - cy) / ry; z = (z - cz) / rz; return x * x + y * y + z * z <= 1; }, c); }
  /* boîte [x0,x1[ */
  q(x0, y0, z0, x1, y1, z1, c) { return this.f(x0, y0, z0, x1, y1, z1, (x, y, z) => x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1, c); }
  /* cylindre ou cône vertical */
  c(cx, cz, y0, y1, r0, r1, c) { const R = Math.max(r0, r1); return this.f(cx - R, y0, cz - R, cx + R, y1, cz + R, (x, y, z) => { if (y < y0 || y > y1) return false; const r = r0 + (r1 - r0) * (y - y0) / (y1 - y0); x -= cx; z -= cz; return x * x + z * z <= r * r; }, c); }
  /* cylindre couché selon x ou z */
  cx(cy, cz, x0, x1, r, c) { return this.f(x0, cy - r, cz - r, x1, cy + r, cz + r, (x, y, z) => x > x0 && x < x1 && (y - cy) ** 2 + (z - cz) ** 2 <= r * r, c); }
  cz(cx, cy, z0, z1, r, c, r1 = r) { const R = Math.max(r, r1); return this.f(cx - R, cy - R, z0, cx + R, cy + R, z1, (x, y, z) => { if (z < z0 || z > z1) return false; const q = r + (r1 - r) * (z - z0) / (z1 - z0); return (x - cx) ** 2 + (y - cy) ** 2 <= q * q; }, c); }
  /* capsule effilée entre deux points */
  t(ax, ay, az, bx, by, bz, r0, r1, c) {
    const R = Math.max(r0, r1), dx = bx - ax, dy = by - ay, dz = bz - az, L = dx * dx + dy * dy + dz * dz || 1;
    return this.f(Math.min(ax, bx) - R, Math.min(ay, by) - R, Math.min(az, bz) - R, Math.max(ax, bx) + R, Math.max(ay, by) + R, Math.max(az, bz) + R, (x, y, z) => {
      const t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / L, 0, 1), r = r0 + (r1 - r0) * t;
      return (x - ax - dx * t) ** 2 + (y - ay - dy * t) ** 2 + (z - az - dz * t) ** 2 <= r * r;
    }, c);
  }
  /* chemin de capsules : points [x,y,z,r] */
  p(pts, c) { for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; this.t(a[0], a[1], a[2], b[0], b[1], b[2], a[3], b[3], c); } return this; }
  /* tore horizontal (axe y) ou vertical (axe z / x) */
  o(cx, cy, cz, R, r, ax, c) {
    const E = R + r;
    return this.f(cx - E, cy - E, cz - E, cx + E, cy + E, cz + E, (x, y, z) => {
      x -= cx; y -= cy; z -= cz; const [a, b, h] = ax === 'y' ? [x, z, y] : ax === 'z' ? [x, y, z] : [y, z, x];
      const q = Math.hypot(a, b) - R; return q * q + h * h <= r * r;
    }, c);
  }
  /* image en pixels : lignes du haut vers le bas, une lettre par voxel, extrudée sur prof */
  img(rows, x0, y0, z0, prof, axe = 'z') {
    const H = rows.length;
    rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = LETTRE[row[i]]; if (c) for (let d = 0; d < prof; d++) axe === 'z' ? this.v(x0 + i, y0 + H - 1 - j, z0 + d, c) : axe === 'x' ? this.v(x0 + d, y0 + H - 1 - j, z0 + i, c) : this.v(x0 + i, y0 + d, z0 + j, c); } });
    return this;
  }
  miroir(fn) { this.sym = true; fn(this); this.sym = false; return this; }
  peint(fn) { const m = this.mode; this.mode = 1; fn(this); this.mode = m; return this; }
  creuse(fn) { const m = this.mode; this.mode = 2; fn(this); this.mode = m; return this; }
  vide(fn) { const m = this.mode; this.mode = 3; fn(this); this.mode = m; return this; }
}

/* ---------- découpe en briques ---------- */
const TAILLES = [[2, 4], [4, 2], [2, 3], [3, 2], [2, 2], [1, 4], [4, 1], [1, 3], [3, 1], [1, 2], [2, 1], [1, 1]];
const GRANDES = [[4, 8], [8, 4], [4, 6], [6, 4], [4, 4], [2, 8], [8, 2], [2, 6], [6, 2]].concat(TAILLES);

/* rattache les morceaux qui flottent : on trace le plus court chemin vide jusqu'à la partie posée au sol */
function relie(v, W, H, D) {
  const at = (x, y, z) => (y * D + z) * W + x, N = v.length, sol = new Uint8Array(N), V6 = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0, 1, 0]];
  const propage = p => { while (p.length) { const z = p.pop(), y = p.pop(), x = p.pop(); for (const [i, j, k] of V6) { const X = x + i, Y = y + j, Z = z + k; if (X < 0 || Y < 0 || Z < 0 || X >= W || Y >= H || Z >= D) continue; const q = at(X, Y, Z); if (v[q] && !sol[q]) { sol[q] = 1; p.push(X, Y, Z); } } } };
  const p0 = []; for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) if (v[at(x, 0, z)]) { sol[at(x, 0, z)] = 1; p0.push(x, 0, z); } propage(p0);
  for (let garde = 0; garde < 60; garde++) {
    let dep = -1; for (let i = 0; i < N; i++) if (v[i] && !sol[i]) { dep = i; break; } if (dep < 0) return;
    const pr = new Int32Array(N).fill(-2), file = [dep]; pr[dep] = -1; const amas = [dep]; // 1. le morceau entier
    const xyz = i => [i % W, Math.floor(i / (W * D)), Math.floor(i / W) % D];
    for (let h = 0; h < amas.length; h++) { const [x, y, z] = xyz(amas[h]); for (const [i, j, k] of V6) { const X = x + i, Y = y + j, Z = z + k; if (X < 0 || Y < 0 || Z < 0 || X >= W || Y >= H || Z >= D) continue; const q = at(X, Y, Z); if (v[q] && pr[q] === -2) { pr[q] = -1; amas.push(q); } } }
    const f = amas.slice(); let fin = -1; // 2. le chemin
    for (let h = 0; h < f.length && fin < 0; h++) { const [x, y, z] = xyz(f[h]); for (const [i, j, k] of V6) { const X = x + i, Y = y + j, Z = z + k; if (X < 0 || Y < 0 || Z < 0 || X >= W || Y >= H || Z >= D) continue; const q = at(X, Y, Z); if (pr[q] !== -2) continue; pr[q] = f[h]; if (sol[q]) { fin = q; break; } f.push(q); } }
    if (fin < 0) return; let a = pr[fin]; const ch = []; while (a >= 0 && !v[a]) { ch.push(a); a = pr[a]; } const c = a >= 0 ? v[a] : 1; for (const i of ch) v[i] = c;
    const [x, y, z] = xyz(fin); propage([x, y, z]);
  }
}
/* retourne { n, briques:[x,y,z,sx,sz,c]..., tenons:[x,y,z,c]..., dim:[l,h,p], couches, parCouleur } */
function decoupe(m, opt = {}) {
  let [x0, y0, z0, x1, y1, z1] = m.b;
  const get = (x, y, z) => (x < -VO || x >= VO || z < -VO || z >= VO || y < 0 || y >= VH) ? 0 : volume[vi(x, y, z)];
  // resserre la boîte
  let a = [VO, VH, VO, -VO, -1, -VO];
  for (let y = Math.max(0, y0); y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (get(x, y, z)) {
    if (x < a[0]) a[0] = x; if (y < a[1]) a[1] = y; if (z < a[2]) a[2] = z; if (x > a[3]) a[3] = x; if (y > a[4]) a[4] = y; if (z > a[5]) a[5] = z;
  }
  [x0, y0, z0, x1, y1, z1] = a;
  const W = x1 - x0 + 1, H = y1 - y0 + 1, D = z1 - z0 + 1;
  // évide l'intérieur : on garde une coque
  const ep = opt.coque || 2, plein = new Uint8Array(W * H * D), at = (x, y, z) => (y * D + z) * W + x;
  let src = new Uint8Array(W * H * D);
  for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) src[at(x, y, z)] = get(x + x0, y + y0, z + z0);
  relie(src, W, H, D); plein.set(src);
  if (!opt.plein) {
    let cur = src.map(v => v ? 1 : 0);
    for (let k = 0; k < ep; k++) {
      const nx = new Uint8Array(cur.length);
      for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
        if (!cur[at(x, y, z)]) continue;
        if (x > 0 && z > 0 && x < W - 1 && z < D - 1 && y < H - 1 && cur[at(x - 1, y, z)] && cur[at(x + 1, y, z)] && cur[at(x, y, z - 1)] && cur[at(x, y, z + 1)] && cur[at(x, y + 1, z)] && (y === 0 || cur[at(x, y - 1, z)])
          && cur[at(x - 1, y, z - 1)] && cur[at(x + 1, y, z + 1)] && cur[at(x - 1, y, z + 1)] && cur[at(x + 1, y, z - 1)]) nx[at(x, y, z)] = 1;
      }
      cur = nx;
    }
    for (let i = 0; i < cur.length; i++) if (cur[i]) src[i] = 0;
  }
  const tailles = opt.grandes ? GRANDES : TAILLES, br = [], pc = new Array(NBC).fill(0), couches = [];
  const pris = new Uint8Array(W * D);
  for (let y = 0; y < H; y++) {
    pris.fill(0); const debut = br.length / 6;
    const libre = (x, z, sx, sz, c) => { if (x + sx > W || z + sz > D) return false; for (let j = 0; j < sz; j++) for (let i = 0; i < sx; i++) if (pris[(z + j) * W + x + i] || src[at(x + i, y, z + j)] !== c) return false; return true; };
    const pose = (x, z, sx, sz, c) => { for (let j = 0; j < sz; j++) for (let i = 0; i < sx; i++) pris[(z + j) * W + x + i] = 1; br.push(x, y, z, sx, sz, c); pc[c]++; };
    const alterne = y & 1;
    // 1. grandes briques alignées sur une trame décalée d'une couche à l'autre
    const pref = alterne ? [[2, 4], [4, 2]] : [[4, 2], [2, 4]];
    if (opt.grandes) pref.unshift(...(alterne ? [[4, 8], [8, 4], [4, 4]] : [[8, 4], [4, 8], [4, 4]]));
    for (const [sx, sz] of pref) {
      const ox = alterne ? sx >> 1 : 0, oz = alterne ? sz >> 1 : 0;
      for (let z = 0; z < D; z++) { if ((z + oz) % sz) continue; for (let x = 0; x < W; x++) { if ((x + ox) % sx) continue; const c = src[at(x, y, z)]; if (c && !pris[z * W + x] && libre(x, z, sx, sz, c)) pose(x, z, sx, sz, c); } }
    }
    // 2. le reste, de la plus grande à la plus petite, sens préféré alterné
    for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) {
      const c = src[at(x, y, z)]; if (!c || pris[z * W + x]) continue;
      for (let k = 0; k < tailles.length; k++) {
        const t = tailles[k]; let sx = t[0], sz = t[1]; if (alterne) { sx = t[1]; sz = t[0]; }
        if (libre(x, z, sx, sz, c)) { pose(x, z, sx, sz, c); break; }
      }
    }
    couches.push(br.length / 6 - debut);
  }
  // tenons visibles
  const te = [];
  for (let y = 0; y < H; y++) for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) { const c = src[at(x, y, z)]; if (c && (y === H - 1 || !plein[at(x, y + 1, z)])) te.push(x, y, z, c); }
  // morceaux qui flottent : utile pour vérifier les plans
  const vu = new Uint8Array(plein.length), pile = []; let nv = 0, reliés = 0;
  for (let i = 0; i < plein.length; i++) if (plein[i]) nv++;
  for (let z = 0; z < D; z++) for (let x = 0; x < W; x++) if (plein[at(x, 0, z)]) { vu[at(x, 0, z)] = 1; pile.push(x, 0, z); }
  while (pile.length) { const z = pile.pop(), y = pile.pop(), x = pile.pop(); reliés++; for (const [i, j, k] of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) { const X = x + i, Y = y + j, Z = z + k; if (X < 0 || Y < 0 || Z < 0 || X >= W || Y >= H || Z >= D) continue; const q = at(X, Y, Z); if (plein[q] && !vu[q]) { vu[q] = 1; pile.push(X, Y, Z); } } }
  return { n: br.length / 6, briques: new Int16Array(br), tenons: new Int16Array(te), dim: [W, H, D], couches, parCouleur: pc, orig: [x0, y0, z0], flottants: nv - reliés };
}

/* accord au féminin (une brique) : accord(3, 2) donne « bleues » */
const ACCORD = [, 'rouge', 'jaune', 'bleue', 'blanche', 'orange', 'verte', 'violette', 'rose', 'azur', 'crème', 'marron', 'turquoise', 'citron vert', 'noire', 'grise', 'transparente', 'dorée'], INVARIABLE = [5, 9, 10, 11, 13];
const accord = (c, n = 1) => ACCORD[c] + (n > 1 && !INVARIABLE.includes(c) ? 's' : '');
