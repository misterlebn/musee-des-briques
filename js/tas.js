'use strict';
/* ------------------------------------------------------------------
   tas.js : un tas de briques qui se creuse vraiment.
   Le volume est un champ de hauteur qui s'éboule ; seules les briques
   de surface existent, et une nouvelle apparaît dessous à chaque prise.
   ------------------------------------------------------------------ */
const VOL_BRIQUE = .0165; // volume en vrac d'une brique (m3)
class Tas {
  constructor(o) {
    Object.assign(this, { x0: 0, z0: 0, nx: 10, nz: 10, pas: .4, sol: 0, tan: .72, dens: 13, tuile: 4, vol: VOL_BRIQUE }, o);
    const n = this.nx * this.nz; this.h = new Float32Array(n); this.a = new Float32Array(n); this.r = rng(o.graine || 7);
    for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) this.h[j * this.nx + i] = Math.max(0, o.forme(this.x0 + (i + .5) * this.pas, this.z0 + (j + .5) * this.pas));
    if (o.n) this.cale(o.n); this.a.set(this.h); this.x1 = this.x0 + this.nx * this.pas; this.z1 = this.z0 + this.nz * this.pas; this.surf = this.pas * this.pas;
    // emplacements de surface, sur une grille décalée au hasard
    const e = this.e = 1 / Math.sqrt(this.dens), sx = this.sx = Math.floor((this.x1 - this.x0) / e), sz = this.sz = Math.floor((this.z1 - this.z0) / e), m = this.ns = sx * sz; this.px = new Float32Array(m); this.pz = new Float32Array(m); this.dy = new Float32Array(m); this.q = new Float32Array(m * 4); this.c = new Uint8Array(m); this.f = new Uint8Array(m); this.t = new Float32Array(m).fill(1);
    for (let j = 0; j < sz; j++) for (let i = 0; i < sx; i++) { const k = j * sx + i; this.px[k] = this.x0 + (i + .1 + this.r() * .8) * e; this.pz[k] = this.z0 + (j + .1 + this.r() * .8) * e; }
    const tx = this.tx = Math.ceil((this.x1 - this.x0) / this.tuile), tz = this.tz = Math.ceil((this.z1 - this.z0) / this.tuile); this.tl = Array.from({ length: tx * tz }, () => []); for (let k = 0; k < m; k++) this.tl[Math.min(tz - 1, Math.floor((this.pz[k] - this.z0) / this.tuile)) * tx + Math.min(tx - 1, Math.floor((this.px[k] - this.x0) / this.tuile))].push(k);
    for (let k = 0; k < m; k++) this.nait(k, true); this.sale = [0, 0, this.nx - 1, this.nz - 1]; this.vis = [0, 0, this.nx - 1, this.nz - 1]; this.gen = 1; this.anim = new Set(); this.compte();
    this.vb = null;
  }
  /* le tas contient exactement n briques : on règle le volume que chacune occupe */
  cale(n) { let s = 0; const h = this.h; for (let i = 0; i < h.length; i++) { if (h[i] < .06) h[i] = 0; s += h[i]; } this.vol = s * this.pas * this.pas / n; }
  /* autre forme, autre nombre : l'écran titre s'en sert en direct */
  reforme(forme, n) { this.forme = forme; for (let j = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++) this.h[j * this.nx + i] = Math.max(0, forme(this.x0 + (i + .5) * this.pas, this.z0 + (j + .5) * this.pas)); this.cale(n); this.a.set(this.h); for (let k = 0; k < this.ns; k++) this.nait(k, true); this.lignes = [0, this.nz - 1]; this.sale = this.vis = null; this.total = n; this.gen++; }
  /* une couche trop mince pour se voir ne doit pas rester au compteur */
  balaie() { const h = this.h, der = this.total < 1500, lim = der ? .14 : .06; let s = 0, q = 0; for (let i = 0; i < h.length; i++) if (h[i] > 0 && h[i] < lim) { s += h[i]; h[i] = 0; q++; } if (!q) return; this.recale(der ? Math.max(0, this.total - s * this.surf / this.vol) : this.total); this.vis = [0, 0, this.nx - 1, this.nz - 1]; }
  /* le compteur fait foi : on ajuste le volume d'une brique, jamais le nombre */
  recale(n) { let s = 0; for (let i = 0; i < this.h.length; i++) s += this.h[i]; if (s < .06) { this.total = 0; return; } this.total = n; this.vol = s * this.surf / Math.max(1, n); }
  compte() { let s = 0; for (let i = 0; i < this.h.length; i++) s += this.h[i]; return this.total = Math.round(s * this.surf / this.vol); }
  haut(x, z, t = this.a) { // hauteur interpolée au-dessus du sol
    const u = (x - this.x0) / this.pas - .5, v = (z - this.z0) / this.pas - .5; if (u < -1 || v < -1 || u > this.nx || v > this.nz) return 0; const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, n = this.nx, A = (a, b) => a < 0 || b < 0 || a >= n || b >= this.nz ? 0 : t[b * n + a];
    return (A(i, j) * (1 - f) + A(i + 1, j) * f) * (1 - g) + (A(i, j + 1) * (1 - f) + A(i + 1, j + 1) * f) * g;
  }
  normale(x, z) { const d = this.pas, a = this.haut(x - d, z) - this.haut(x + d, z), b = this.haut(x, z - d) - this.haut(x, z + d); return V.norm([a, 2 * d, b]); }
  /* une nouvelle brique affleure à l'emplacement k */
  nait(k, debut) {
    const r = this.r, x = this.px[k], z = this.pz[k], y = this.haut(x, z, this.h), n = this.normale(x, z); this.c[k] = this.couleur(x, y, z, r); const u = r(); this.f[k] = u < .34 ? 0 : u < .52 ? 1 : u < .76 ? 2 : u < .9 ? 3 : 5; this.dy[k] = -.015 + r() * .055;
    let q; if (r() < .14) q = Q4.random(r); else { const a = V.cross([0, 1, 0], n), s = V.len(a), t = Math.asin(clamp(s, 0, 1)); q = Q4.axis([0, 1, 0], r() * TAU); q = Q4.mul(Q4.axis(V.norm([r() - .5, 0, r() - .5]), r() * .5), q); if (s > .01) q = Q4.mul(Q4.axis(V.norm(a), t), q); }
    this.q.set(q, k * 4); if (!debut) { this.t[k] = 0; this.anim.add(k); this.gen++; }
  }
  marque(R, i0, j0, i1, j1) { R[0] = Math.max(0, Math.min(R[0], i0)); R[1] = Math.max(0, Math.min(R[1], j0)); R[2] = Math.min(this.nx - 1, Math.max(R[2], i1)); R[3] = Math.min(this.nz - 1, Math.max(R[3], j1)); }
  /* enlève (n > 0) ou ajoute (n < 0) des briques autour d'un point ; renvoie le nombre réellement déplacé */
  creuse(x, z, n) {
    const i = Math.floor((x - this.x0) / this.pas), j = Math.floor((z - this.z0) / this.pas); if (i < 0 || j < 0 || i >= this.nx || j >= this.nz) return 0; if (Reseau.invite) { if (Reseau.fige) return 0; Reseau.creuse(this, i, j, n); } let v = n * this.vol / this.surf, fait = 0; const P = [[0, 0, .4], [1, 0, .15], [-1, 0, .15], [0, 1, .15], [0, -1, .15]];
    for (const [a, b, p] of P) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= this.nx || J >= this.nz) continue; const k = J * this.nx + I, d = clamp(v * p, -9, this.h[k]); this.h[k] -= d; fait += d; }
    this.total = Math.max(0, this.total - fait * this.surf / this.vol); if (!this.sale) this.sale = [i, j, i, j]; this.marque(this.sale, i - 2, j - 2, i + 2, j + 2); if (!this.vis) this.vis = [i, j, i, j]; this.marque(this.vis, i - 2, j - 2, i + 2, j + 2); return fait * this.surf / this.vol;
  }
  /* prend la brique k ; renvoie sa place dans le monde */
  prend(k, garde) {
    const x = this.px[k], z = this.pz[k], o = { x, y: this.sol + this.haut(x, z) + this.dy[k], z, q: Array.from(this.q.subarray(k * 4, k * 4 + 4)), c: this.c[k], f: this.f[k] };
    if (!garde) { this.creuse(x, z, 1); if (this.principal) E.sorti++; } if (this.haut(x, z, this.h) < .05) this.total = Math.max(0, this.total); this.nait(k); return o;
  }
  present(k) { return this.t[k] > .5 && this.haut(this.px[k], this.pz[k]) > .055; }
  /* éboulement : la matière glisse quand la pente dépasse l'angle naturel */
  eboule(it) {
    const S = this.sale; if (!S) return; const { h, nx, nz } = this, lim = this.tan * this.pas, ld = lim * 1.414;
    for (let q = 0; q < it && this.sale; q++) {
      let [i0, j0, i1, j1] = this.sale, m = [1e9, 1e9, -1, -1]; const inv = q & 1;
      for (let jj = j0; jj <= j1; jj++) { const j = inv ? j1 + j0 - jj : jj; for (let ii = i0; ii <= i1; ii++) { const i = inv ? i1 + i0 - ii : ii, k = j * nx + i, v = h[k]; if (v <= 0) continue; let best = 0, bk = -1, bi = 0, bj = 0;
        for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { if (!a && !b) continue; const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= nx || J >= nz) continue; if (this.bloc && this.bloc(this.x0 + (I + .5) * this.pas, this.z0 + (J + .5) * this.pas)) continue; const d = v - h[J * nx + I] - (a && b ? ld : lim); if (d > best) { best = d; bk = J * nx + I; bi = I; bj = J; } }
        if (best > .004) { const d = Math.min(v, best * .42); h[k] -= d; h[bk] += d; m[0] = Math.min(m[0], i, bi); m[1] = Math.min(m[1], j, bj); m[2] = Math.max(m[2], i, bi); m[3] = Math.max(m[3], j, bj); } } }
      if (m[2] < 0) { this.sale = null; break; } this.sale = [Math.max(0, m[0] - 1), Math.max(0, m[1] - 1), Math.min(nx - 1, m[2] + 1), Math.min(nz - 1, m[3] + 1)]; if (!this.vis) this.vis = this.sale.slice(); this.marque(this.vis, ...this.sale);
    }
  }
  maj(dt) {
    if (Reseau.invite) this.sale = null; else this.eboule(4);
    if (this.vis) { // la surface affichée suit le volume en douceur
      const [i0, j0, i1, j1] = this.vis, k = 1 - Math.exp(-9 * dt), m = [1e9, 1e9, -1, -1], { h, a, nx } = this; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const q = j * nx + i, d = h[q] - a[q]; if (Math.abs(d) > .0015) { a[q] += d * k; if (i < m[0]) m[0] = i; if (j < m[1]) m[1] = j; if (i > m[2]) m[2] = i; if (j > m[3]) m[3] = j; } else a[q] = h[q]; }
      this.lignes = this.lignes ? [Math.min(this.lignes[0], j0 - 1), Math.max(this.lignes[1], j1 + 1)] : [j0 - 1, j1 + 1]; this.vis = m[2] < 0 ? null : m; this.gen++;
    }
    if (this.anim.size) { for (const k of this.anim) { this.t[k] = Math.min(1, this.t[k] + dt * 5.5); if (this.t[k] >= 1) this.anim.delete(k); } this.gen++; }
  }
  /* premier contact d'un rayon avec la surface */
  rayon(p, d, max) {
    let t = 0, av = 0; const pas = .12; if (p[1] - this.sol < this.haut(p[0], p[2]) - .3) return null; while (t < max) { const x = p[0] + d[0] * t, y = p[1] + d[1] * t - this.sol, z = p[2] + d[2] * t, H = this.haut(x, z); if (H > .05 && y < H + .04) { let a = av, b = t; for (let i = 0; i < 6; i++) { const m = (a + b) / 2; (p[1] + d[1] * m - this.sol < this.haut(p[0] + d[0] * m, p[2] + d[2] * m) + .04) ? b = m : a = m; } return { t: b, x: p[0] + d[0] * b, y: p[1] + d[1] * b, z: p[2] + d[2] * b }; } if (y < 0) return null; av = t; t += pas; } return null;
  }
  autour(x, z, r, fn) { const e = this.e, i0 = Math.max(0, Math.floor((x - r - this.x0) / e)), i1 = Math.min(this.sx - 1, Math.floor((x + r - this.x0) / e)), j0 = Math.max(0, Math.floor((z - r - this.z0) / e)), j1 = Math.min(this.sz - 1, Math.floor((z + r - this.z0) / e)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const k = j * this.sx + i, a = this.px[k] - x, b = this.pz[k] - z; if (a * a + b * b < r * r) fn(k, a * a + b * b); } }
  /* la brique la plus proche du viseur */
  vise(p, d, max) {
    const c = this.rayon(p, d, max); if (!c) return null; let best = 1e9, bk = -1; this.autour(c.x, c.z, .5, k => { if (!this.present(k)) return; const v = [this.px[k] - p[0], this.sol + this.haut(this.px[k], this.pz[k]) + this.dy[k] + .03 - p[1], this.pz[k] - p[2]], t = V.dot(v, d), q = V.dot(v, v) - t * t; const s = q + Math.max(0, t - c.t - .1) * .15; if (s < best) { best = s; bk = k; } }); return bk < 0 ? null : { k: bk, ...c };
  }
  /* ---------- affichage ---------- */
  prepare(cam, vrac, dTenon, vise) { // remplit la liste des briques visibles
    const f = cam.fru, [ex, ey, ez] = cam.p, d2 = dTenon * dTenon, { px, pz, dy, q, c, t, a, nx, nz } = this, inv = 1 / this.pas, T = this.tuile;
    /* du plus proche au plus lointain : la carte graphique saute ce qui est caché */
    const O = this.ordre || (this.ordre = Array.from({ length: this.tx * this.tz }, (_, k) => [k % this.tx, Math.floor(k / this.tx), 0])), ct = Math.floor(ex / T) + ',' + Math.floor(ez / T); if (ct !== this.ct) { this.ct = ct; for (const o of O) o[2] = Math.hypot(this.x0 + (o[0] + .5) * T - ex, this.z0 + (o[1] + .5) * T - ez); O.sort((a, b) => a[2] - b[2]); }
    for (const [i, j] of O) {
      const X = this.x0 + i * T, Z = this.z0 + j * T; if (!Frustum.box(f, X - .3, this.sol - .2, Z - .3, X + T + .3, this.sol + 11, Z + T + .3)) continue; const cx = X + T / 2 - ex, cz = Z + T / 2 - ez, loin = cx * cx + cz * cz > 676; const L = this.tl[j * this.tx + i];
      for (let n = 0; n < L.length; n++) {
        const k = L[n]; if (loin && (k % 3 === 0)) continue; const x = px[k], z = pz[k]; let u = (x - this.x0) * inv - .5, v = (z - this.z0) * inv - .5; if (u < 0) u = 0; if (v < 0) v = 0; if (u > nx - 1.001) u = nx - 1.001; if (v > nz - 1.001) v = nz - 1.001; const I = u | 0, J = v | 0, fu = u - I, fv = v - J, o = J * nx + I; const H = (a[o] * (1 - fu) + a[o + 1] * fu) * (1 - fv) + (a[o + nx] * (1 - fu) + a[o + nx + 1] * fu) * fv; if (H < .055) continue;
        const y = this.sol + H + dy[k], dx = x - ex, dyy = y - ey, dz = z - ez, dd = dx * dx + dyy * dyy + dz * dz, s = t[k] * (loin ? 1.22 : 1), b = k * 4; vrac.add(this.f[k], dd < d2, x, y - (1 - t[k]) * .12, z, s, q[b], q[b + 1], q[b + 2], q[b + 3], c[k], k === vise ? 2 : 0);
      }
    }
  }
  /* nappe de fond, sous les briques */
  nappe() {
    const gl = Moteur.gl, { nx, nz } = this; if (!this.vb) {
      this.buf = new ArrayBuffer(nx * nz * 32); this.F = new Float32Array(this.buf); this.I8 = new Int8Array(this.buf); this.U8 = new Uint8Array(this.buf); for (let i = 0; i < nx * nz; i++) { this.U8.set(this.fond || [150, 150, 150, 0, MAT.vrac, 0, 0, 0], i * 32 + 24); }
      const id = []; for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) { const k = j * nx + i; id.push(k, k + nx, k + nx + 1, k, k + nx + 1, k + 1); } const vao = gl.createVertexArray(); gl.bindVertexArray(vao); this.vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferData(gl.ARRAY_BUFFER, this.buf.byteLength, gl.DYNAMIC_DRAW); const at = (l, n, ty, no, of, en) => { gl.enableVertexAttribArray(l); en ? gl.vertexAttribIPointer(l, n, ty, 32, of) : gl.vertexAttribPointer(l, n, ty, no, 32, of); }; at(0, 3, gl.FLOAT, false, 0); at(1, 4, gl.BYTE, true, 12); at(2, 2, gl.FLOAT, false, 16); at(3, 4, gl.UNSIGNED_BYTE, true, 24); at(4, 4, gl.UNSIGNED_BYTE, false, 28, true); const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(id), gl.STATIC_DRAW); gl.bindVertexArray(null); this.mesh = { vao, n: id.length, type: gl.UNSIGNED_SHORT }; this.lignes = [0, nz - 1];
    }
    if (this.lignes) { const j0 = Math.max(0, this.lignes[0]), j1 = Math.min(nz - 1, this.lignes[1]), F = this.F, a = this.a, p2 = 2 * this.pas; for (let j = j0; j <= j1; j++) for (let i = 0; i < nx; i++) { const k = j * nx + i, o = k * 8, h = a[k], x = this.x0 + (i + .5) * this.pas, z = this.z0 + (j + .5) * this.pas; F[o] = x; F[o + 1] = this.sol + (h > .05 ? h - .055 : -.12); F[o + 2] = z; const l = i ? a[k - 1] : h, r = i < nx - 1 ? a[k + 1] : h, u = j ? a[k - nx] : h, d = j < nz - 1 ? a[k + nx] : h; let nxx = l - r, ny = p2, nzz = u - d; const q = 127 / Math.hypot(nxx, ny, nzz); this.I8[k * 32 + 12] = nxx * q; this.I8[k * 32 + 13] = ny * q; this.I8[k * 32 + 14] = nzz * q; F[o + 4] = x / 2.2 + h * .3; F[o + 5] = z / 2.2 + h * .3; }
      gl.bindBuffer(gl.ARRAY_BUFFER, this.vb); gl.bufferSubData(gl.ARRAY_BUFFER, j0 * nx * 32, new Uint8Array(this.buf, j0 * nx * 32, (j1 - j0 + 1) * nx * 32)); this.lignes = null; }
    return this.mesh;
  }
  /* sauvegarde compacte : hauteurs par pas de 4 cm, en base 64 */
  exporte() { const b = new Uint8Array(this.h.length); for (let i = 0; i < b.length; i++) b[i] = Math.min(255, Math.round(this.h[i] / .04)); let s = '', n = 0, v = b[0]; const o = []; for (let i = 0; i <= b.length; i++) { if (i < b.length && b[i] === v && n < 255) n++; else { o.push(n, v); v = b[i]; n = 1; } } for (let i = 0; i < o.length; i += 8192) s += String.fromCharCode.apply(null, o.slice(i, i + 8192)); return btoa(s); }
  importe(t) { try { const s = atob(t); let k = 0; for (let i = 0; i < s.length; i += 2) { const n = s.charCodeAt(i), v = s.charCodeAt(i + 1) * .04; for (let j = 0; j < n && k < this.h.length; j++) this.h[k++] = v; } this.a.set(this.h); for (let i = 0; i < this.ns; i++) this.nait(i, true); this.lignes = [0, this.nz - 1]; this.sale = [0, 0, this.nx - 1, this.nz - 1]; this.compte(); this.gen++; } catch (e) { console.warn('tas illisible', e); } }
}

/* ------------------------------------------------------------------
   Vol : les briques en mouvement. Soit elles rejoignent une cible en
   suivant une courbe, soit elles tombent et rebondissent
   ------------------------------------------------------------------ */
const Vol = (() => {
  const A = []; const MAX = 1400;
  /* o : p, q, c, f, cible (point ou fonction), dur, arc, e0, e1, q1, fin(cb), ret(ard) */
  function vers(o) { if (A.length >= MAX) { o.fin && o.fin(o); return; } A.push({ m: 0, t: -(o.ret || 0), dur: .45, arc: .5, e0: 1, e1: 1, q: [0, 0, 0, 1], f: 2, ...o, p0: o.p.slice(), tour: (Math.random() - .5) * 9 }); }
  function libre(p, v, c, f = 2, vie = 3, e = 1, o = {}) { if (A.length >= MAX) return; A.push({ m: 1, p: p.slice(), v: v.slice(), c, f, vie, e0: e, e1: e, q: Q4.random(), w: [(Math.random() - .5) * 12, (Math.random() - .5) * 12, (Math.random() - .5) * 12], t: 0, ...o }); }
  function maj(dt, sol) {
    for (let i = A.length - 1; i >= 0; i--) {
      const b = A[i]; b.t += dt;
      if (b.m === 0) { if (b.t < 0) continue; const k = Math.min(1, b.t / b.dur), c = typeof b.cible === 'function' ? b.cible() : b.cible, e = k * k * (3 - 2 * k), w = b.vite ? Math.pow(k, 1.7) : e; const a = b.p0; b.p = [a[0] + (c[0] - a[0]) * w, a[1] + (c[1] - a[1]) * w + Math.sin(Math.PI * k) * b.arc, a[2] + (c[2] - a[2]) * w]; if (b.spi) { const r = b.spi * Math.sin(Math.PI * k), g = b.tour * 1.3 + k * 11; b.p[0] += Math.cos(g) * r; b.p[1] += Math.sin(g) * r * .7; b.p[2] += Math.sin(g + 1) * r; } if (k >= 1) { A.splice(i, 1); b.fin && b.fin(b); } }
      else { b.v[1] -= 12 * dt * (b.leger ? .22 : 1); if (b.leger) { b.v[0] *= 1 - 1.4 * dt; b.v[2] *= 1 - 1.4 * dt; b.v[1] = Math.max(b.v[1], -1.7); } for (let q = 0; q < 3; q++) b.p[q] += b.v[q] * dt; const y = (sol ? sol(b.p[0], b.p[2], b.p[1]) : 0) + .05 * b.e0; if (b.p[1] < y) { b.p[1] = y; if (Math.abs(b.v[1]) > 1.2) { if (b.v[1] < -4.5 && Math.random() < .25) Fx.poussiere(b.p, 1, .45); b.v[1] *= -.34; b.v[0] *= .62; b.v[2] *= .62; b.w = b.w.map(x => x * .5); if (b.bruit && Math.random() < .3) Son.clic(.12, .7 + Math.random() * .6); } else { b.v = [0, 0, 0]; b.w = [0, 0, 0]; } } const s = Math.hypot(...b.w); if (s > .01) b.q = Q4.norm(Q4.mul(Q4.axis([b.w[0] / s, b.w[1] / s, b.w[2] / s], s * dt), b.q)); if (b.t > b.vie) A.splice(i, 1); }
    }
  }
  function prepare(vrac, cam, d) { const d2 = d * d; for (const b of A) { if (b.m === 0 && b.t < 0) { if (b.cache) continue; vrac.add(b.f, true, b.p0[0], b.p0[1], b.p0[2], b.e0, ...b.q, b.c, 0); continue; } let q = b.q, s = b.e0; if (b.m === 0) { const k = Math.min(1, b.t / b.dur); s = lerp(b.e0, b.e1, k * k); const a = Q4.axis([.6, .64, .48], b.tour * k * (1 - (b.q1 ? k : 0))); q = b.q1 ? nlerp(Q4.mul(a, b.q), b.q1, k * k) : Q4.mul(a, b.q); } else { const r = b.vie - b.t; if (r < .4) s *= Math.max(0, r / .4); } const x = b.p[0] - cam.p[0], y = b.p[1] - cam.p[1], z = b.p[2] - cam.p[2]; vrac.add(b.f, x * x + y * y + z * z < d2, b.p[0], b.p[1], b.p[2], s, q[0], q[1], q[2], q[3], b.c, b.lum || 0); } }
  const nlerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1; return Q4.norm([lerp(a[0], b[0] * s, t), lerp(a[1], b[1] * s, t), lerp(a[2], b[2] * s, t), lerp(a[3], b[3] * s, t)]); };
  /* souffle : ce qui est déjà en l'air ou par terre repart plus loin */
  function vent(o, d, P, dt) { for (const b of A) { if (b.m !== 1) continue; const k = Souffle.devant(o, d, b.p, P); if (!k) continue; for (let i = 0; i < 3; i++) b.v[i] += d[i] * 26 * k * dt; b.v[1] += 9 * k * dt; if (Math.hypot(...b.w) < 3) b.w = [(Math.random() - .5) * 12, (Math.random() - .5) * 12, (Math.random() - .5) * 12]; } }
  return { vers, libre, vent, maj, prepare, get n() { return A.length; }, vide() { A.length = 0; } };
})();
