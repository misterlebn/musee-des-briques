'use strict';
/* ------------------------------------------------------------------
   moteur.js : moteur WebGL2 écrit pour ce jeu
   passes : ombres (2 cascades) > scène HDR anticrénelée > occlusion et
   rayons de lumière > halo > image finale
   ------------------------------------------------------------------ */
const Moteur = (() => {
  let gl, toile, L = 0, H = 0, ok = false, maxAniso = null, hdr = true, msaa = 4;
  const P = {};                 // programmes
  const ubo = { b: null, d: new Float32Array(268), i: null };
  const fb = {};                // tampons de rendu
  const tx = {};                // textures
  const cam = { p: [0, 1.7, 0], yaw: 0, pitch: 0, fov: 72 * Math.PI / 180, vp: null, inv: null, vue: null, proj: null, dir: [0, 0, -1], fru: null };
  const stats = { appels: 0, tri: 0 };
  /* réglages par niveau : échelle max, MSAA, ombres, prises, occlusion, volume, halo, lampes, distance des tenons */
  const NIVEAUX = [
    { nom: 'Rapide', dpr: .8, msaa: 2, omb: 1024, prises: 4, ao: 0, vol: 0, halo: 1, lampes: 5, tenons: 5 },
    { nom: 'Moyen', dpr: 1, msaa: 4, omb: 1536, prises: 6, ao: 1, vol: 0, halo: 1, lampes: 8, tenons: 8 },
    { nom: 'Beau', dpr: 1.25, msaa: 4, omb: 2048, prises: 12, ao: 1, vol: 1, halo: 1, lampes: 12, tenons: 12 },
    { nom: 'Ultra', dpr: 2, msaa: 4, omb: 3072, prises: 18, ao: 1, vol: 1, halo: 1, lampes: 16, tenons: 18 },
  ];
  let q = 2, reg = NIVEAUX[2], echelle = 1;

  /* ---------- programmes ---------- */
  function shader(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    return s;
  }
  function programme(nom, vs, fs, def = '') {
    const tete = GL_TETE.replace('#version 300 es', '#version 300 es\n' + def);
    const p = gl.createProgram();
    const a = shader(gl.VERTEX_SHADER, vs.startsWith('#version') ? vs : tete + vs), b = shader(gl.FRAGMENT_SHADER, fs.startsWith('#version') ? fs : tete + fs);
    gl.attachShader(p, a); gl.attachShader(p, b); gl.linkProgram(p);
    const o = { p, nom, u: {}, a, b, pret: false }; P[nom] = o; return o;
  }
  function verifie(o) { // vérifie après coup : les compilations se font en parallèle
    if (o.pret) return o;
    if (!gl.getProgramParameter(o.p, gl.LINK_STATUS)) {
      const err = [gl.getShaderInfoLog(o.a), gl.getShaderInfoLog(o.b), gl.getProgramInfoLog(o.p)].filter(Boolean).join('\n');
      throw new Error('Programme ' + o.nom + ' : ' + err);
    }
    gl.useProgram(o.p);
    const n = gl.getProgramParameter(o.p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) { const f = gl.getActiveUniform(o.p, i); const nm = f.name.replace('[0]', ''); o.u[nm] = gl.getUniformLocation(o.p, f.name); }
    const bi = gl.getUniformBlockIndex(o.p, 'Trame'); if (bi !== gl.INVALID_INDEX) gl.uniformBlockBinding(o.p, bi, 0);
    const S = { uSh0: 0, uSh1: 1, uTa: 2, uTn: 3, uTx: 4, uA: 5, uB: 6, uC: 7, uZ: 8, uRf: 9 };
    for (const k in S) if (o.u[k]) gl.uniform1i(o.u[k], S[k]);
    if (o.u.uPal) gl.uniform4fv(o.u.uPal, palette());
    gl.deleteShader(o.a); gl.deleteShader(o.b); o.pret = true; return o;
  }
  let cour = null;
  function use(nom) { const o = P[nom]; if (!o.pret) { verifie(o); cour = null; } if (cour !== o) { gl.useProgram(o.p); cour = o; } return o; }
  function palette() { const d = new Float32Array(NBC * 4); for (let i = 1; i < NBC; i++) { const c = hexLin(COULEURS[i].hex); d.set([c[0], c[1], c[2], COULEURS[i].type], i * 4); } return d; }

  /* ---------- tampons et géométries ---------- */
  function vbo(data, usage) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, usage || gl.STATIC_DRAW); return b; }
  function attr(loc, n, type, norm, stride, off, div = 0, ent = false) { gl.enableVertexAttribArray(loc); if (ent) gl.vertexAttribIPointer(loc, n, type, stride, off); else gl.vertexAttribPointer(loc, n, type, norm, stride, off); if (div) gl.vertexAttribDivisor(loc, div); }

  /* cube unité et tenons */
  const geo = {};
  function cubeVerts(sx, sy, sz, cx, cy, cz) { // boîte, faces séparées ; renvoie [p n k]*
    const o = [], F = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]], S = [sx, sy, sz], C = [cx, cy, cz];
    for (const [a, b, c, s] of F) {
      const p = [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]; if (s < 0) p.reverse();
      for (const [u, v] of p) { const t = [0, 0, 0], n = [0, 0, 0]; t[a] = s > 0 ? 1 : 0; t[b] = u; t[c] = v; n[a] = s; o.push(t[0] * S[0] + C[0], t[1] * S[1] + C[1], t[2] * S[2] + C[2], n[0], n[1], n[2], 0, 0, 0); }
    }
    return o;
  }
  const RT = .03, HT = .0215; // rayon et hauteur du tenon
  function tenonVerts(cx, y, cz, n, lx, lz) { // cylindre ; aK = genre, centre dans le repère de vL
    const o = [];
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU, b = (i + 1) / n * TAU, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
      const A = [cx + ca * RT, cz + sa * RT], B = [cx + cb * RT, cz + sb * RT], y1 = y + HT;
      const w = (p, yy, nx, ny, nz, k) => o.push(p[0], yy, p[1], nx, ny, nz, k, lx, lz);
      w(A, y, ca, 0, sa, 1); w(A, y1, ca, 0, sa, 1); w(B, y1, cb, 0, sb, 1); w(A, y, ca, 0, sa, 1); w(B, y1, cb, 0, sb, 1); w(B, y, cb, 0, sb, 1);
      w([cx, cz], y1, 0, 1, 0, 2); w(B, y1, 0, 1, 0, 2); w(A, y1, 0, 1, 0, 2);
    }
    return o;
  }
  function vaoBrique(v, inst) { // sommets [p3 n3 k3] + instances
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); vbo(new Float32Array(v));
    attr(0, 3, gl.FLOAT, false, 36, 0); attr(1, 3, gl.FLOAT, false, 36, 12); attr(2, 3, gl.FLOAT, false, 36, 24);
    inst(); gl.bindVertexArray(null); return vao;
  }

  /* ---------- listes de briques libres (tas, briques en vol, convoyeurs) ---------- */
  const FORMES = [[2, 4], [2, 3], [2, 2], [1, 2], [1, 1], [1, 4]];
  class Liste { // une forme, un niveau de détail
    constructor(nx, nz, det) {
      this.nx = nx; this.nz = nz; this.det = det; this.cap = 256; this.n = 0; this.d = new Float32Array(this.cap * 10); this.gcap = 0;
      this.b = gl.createBuffer();
      const hx = nx * PAS / 2, hy = HAUT / 2, hz = nz * PAS / 2; this.demi = [hx, hy, hz];
      let v = cubeVerts(2 * hx, 2 * hy, 2 * hz, -hx, -hy, -hz); this.nBoite = 36;
      if (det) for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = -hx + (i + .5) * PAS, z = -hz + (j + .5) * PAS; v = v.concat(tenonVerts(x, hy, z, det, x + hx, z + hz)); }
      this.nv = v.length / 9;
      this.vao = vaoBrique(v, () => { gl.bindBuffer(gl.ARRAY_BUFFER, this.b); attr(5, 4, gl.FLOAT, false, 40, 0, 1); attr(6, 4, gl.FLOAT, false, 40, 16, 1); attr(7, 2, gl.FLOAT, false, 40, 32, 1); });
    }
    raz() { this.n = 0; }
    add(x, y, z, s, a, b, c, d, col, fx) {
      if (this.n >= this.cap) { this.cap *= 2; const e = new Float32Array(this.cap * 10); e.set(this.d); this.d = e; }
      const o = this.n++ * 10, t = this.d; t[o] = x; t[o + 1] = y; t[o + 2] = z; t[o + 3] = s; t[o + 4] = a; t[o + 5] = b; t[o + 6] = c; t[o + 7] = d; t[o + 8] = col; t[o + 9] = fx || 0;
    }
    envoi() { gl.bindBuffer(gl.ARRAY_BUFFER, this.b); if (this.cap !== this.gcap) { gl.bufferData(gl.ARRAY_BUFFER, this.d.byteLength, gl.DYNAMIC_DRAW); this.gcap = this.cap; } if (this.n) gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.d, 0, this.n * 10); }
    trace(o, ombre, peint) {
      if (!this.n) return; const u = o.u; if (u.uDemi) gl.uniform3fv(u.uDemi, this.demi); if (u.uFx) gl.uniform4f(u.uFx, 0, 1, 0, peint ? 1 : 0);
      gl.bindVertexArray(this.vao); const nv = ombre ? this.nBoite : this.nv; gl.drawArraysInstanced(gl.TRIANGLES, 0, nv, this.n); stats.appels++; stats.tri += nv / 3 * this.n;
    }
  }
  class Vrac { // toutes les formes, proche (tenons en relief) et loin (tenons peints)
    constructor() { this.pres = FORMES.map(f => new Liste(f[0], f[1], 10)); this.loin = FORMES.map(f => new Liste(f[0], f[1], 0)); }
    raz() { for (const l of this.pres) l.raz(); for (const l of this.loin) l.raz(); }
    add(f, pres, x, y, z, s, q0, q1, q2, q3, c, fx) { (pres ? this.pres : this.loin)[f].add(x, y, z, s, q0, q1, q2, q3, c, fx); }
    envoi() { for (const l of this.pres) l.envoi(); for (const l of this.loin) l.envoi(); }
    trace() { const o = use('brique'); for (const l of this.pres) l.trace(o, false, false); for (const l of this.loin) l.trace(o, false, true); }
    ombre(m) { const o = use('briqueO'); gl.uniformMatrix4fv(o.u.uSP, false, m); for (const l of this.pres) l.trace(o, true); for (const l of this.loin) l.trace(o, true); }
  }

  /* ---------- œuvres : boîtes + tenons sur la grille ---------- */
  const tenonsUnite = {};
  function oeuvre(d, opt = {}) { // d : résultat de decoupe()
    const n = d.n, nt = d.tenons.length / 4, B = d.briques, T = d.tenons;
    const estT = c => COULEURS[c].type === 1;
    const ob = [], tb = []; for (let i = 0; i < n; i++) (estT(B[i * 6 + 5]) ? tb : ob).push(i);
    const ordre = ob.concat(tb), rang = new Int32Array(n); ordre.forEach((i, k) => rang[i] = k);
    const bd = new Float32Array(n * 8), t0 = opt.vide ? -1 : 0;
    ordre.forEach((i, k) => { const o = k * 8, j = i * 6; bd[o] = B[j]; bd[o + 1] = B[j + 1]; bd[o + 2] = B[j + 2]; bd[o + 3] = B[j + 3]; bd[o + 4] = B[j + 4]; bd[o + 5] = B[j + 5]; bd[o + 6] = 0; bd[o + 7] = t0; });
    const os = [], ts = []; for (let i = 0; i < nt; i++) (estT(T[i * 4 + 3]) ? ts : os).push(i);
    const ot = os.concat(ts), td = new Float32Array(nt * 8);
    ot.forEach((i, k) => { const o = k * 8, j = i * 4; td[o] = T[j]; td[o + 1] = T[j + 1]; td[o + 2] = T[j + 2]; td[o + 3] = 1; td[o + 4] = 0; td[o + 5] = T[j + 3]; td[o + 6] = 0; td[o + 7] = t0; });
    const w = { d, n, nt, no: ob.length, nto: os.length, bd, td, rang, ordreT: ot, dyn: !!opt.vide, l: [d.dim[0] * PAS, d.dim[1] * HAUT, d.dim[2] * PAS] };
    w.bb = vbo(bd, opt.vide ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW); w.bt = vbo(td, opt.vide ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    const inst = (buf, dep) => () => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); attr(5, 4, gl.FLOAT, false, 32, dep * 32, 1); attr(6, 4, gl.FLOAT, false, 32, dep * 32 + 16, 1); };
    const cube = geo.cube || (geo.cube = cubeVerts(1, 1, 1, 0, 0, 0));
    const ten = nb => tenonsUnite[nb] || (tenonsUnite[nb] = tenonVerts(0, 0, 0, nb, PAS / 2, PAS / 2));
    w.vb = vaoBrique(cube, inst(w.bb, 0)); w.vt = vaoBrique(ten(12), inst(w.bt, 0)); w.vt2 = vaoBrique(ten(7), inst(w.bt, 0));
    if (tb.length) w.vbT = vaoBrique(cube, inst(w.bb, ob.length)); if (ts.length) w.vtT = vaoBrique(ten(12), inst(w.bt, os.length));
    return w;
  }
  function majOeuvre(w) { // renvoie les tampons modifiés (construction en cours)
    if (w.sale) { gl.bindBuffer(gl.ARRAY_BUFFER, w.bb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, w.bd); gl.bindBuffer(gl.ARRAY_BUFFER, w.bt); gl.bufferSubData(gl.ARRAY_BUFFER, 0, w.td); w.sale = false; }
  }
  function libereOeuvre(w) { if (!w) return; for (const k of ['vb', 'vt', 'vt2', 'vbT', 'vtT']) if (w[k]) gl.deleteVertexArray(w[k]); gl.deleteBuffer(w.bb); gl.deleteBuffer(w.bt); }
  /* opt : detail 0 (peint) 1 (léger) 2 (fin), temps, fantome, alpha, eclat, partie 'o' opaque 't' transparente */
  function traceOeuvre(w, M, rotY, opt = {}) {
    const o = use('oeuvre'), u = o.u, det = opt.detail === undefined ? 2 : opt.detail;
    gl.uniformMatrix4fv(u.uM, false, M); gl.uniform4f(u.uMq, 0, Math.sin(rotY / 2), 0, Math.cos(rotY / 2));
    const f = opt.fantome ? 1 : 0, t = opt.partie === 't', c = opt.coupe === undefined ? 1e4 : opt.coupe;
    gl.uniform4f(u.uFx, opt.verre || f, opt.alpha || .35, opt.eclat || 0, det === 0 ? 1 : 0);
    gl.uniform4f(u.uW, 0, 1, opt.temps || 0, c);
    const nb = t ? w.n - w.no : (f ? w.n : w.no), nt = t ? w.nt - w.nto : (f ? w.nt : w.nto);
    if (nb > 0) { gl.bindVertexArray(t ? w.vbT : w.vb); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, nb); stats.appels++; stats.tri += 12 * nb; }
    if (det > 0 && nt > 0) { const k = det === 1 && !t ? 63 : 108; gl.uniform4f(u.uW, 1, 1, opt.temps || 0, c); gl.bindVertexArray(t ? w.vtT : det === 1 ? w.vt2 : w.vt); gl.drawArraysInstanced(gl.TRIANGLES, 0, k, nt); stats.appels++; stats.tri += k / 3 * nt; }
  }
  /* briques transparentes : absorption multiplicative, puis une seule couche de reflets */
  function verre(items) { // items : [w, M, rotY, opt]
    if (!items.length) return; const tour = (m, d) => { for (const [w, M, r, o] of items) if (w.n > w.no) traceOeuvre(w, M, r, { ...o, detail: d === undefined ? (o && o.detail !== undefined ? o.detail : 2) : d, partie: 't', verre: m }); };
    gl.enable(gl.BLEND); gl.depthMask(false); gl.cullFace(gl.FRONT); gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); tour(2, 0);
    gl.cullFace(gl.BACK); gl.depthMask(true); gl.colorMask(false, false, false, false); tour(2); gl.colorMask(true, true, true, true);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); tour(3); gl.disable(gl.BLEND);
  }
  function ombreOeuvre(w, M, SP, coupe) {
    const o = use('oeuvreO'), u = o.u; gl.uniformMatrix4fv(u.uSP, false, SP); gl.uniformMatrix4fv(u.uM, false, M); gl.uniform4f(u.uW, 0, 1, 0, coupe === undefined ? 1e4 : coupe);
    if (w.no) { gl.bindVertexArray(w.vb); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, w.no); stats.appels++; }
  }

  /* œuvre en construction : toutes les briques dans l'ordre des couches, tenons de la couche en cours */
  function chantier(d) {
    const n = d.n, B = d.briques, nc = d.couches.length, w = { d, n, nc, deb: [0], debT: [0], debF: [0], tpos: new Int32Array(n + 1) }; let nt = 0; for (let i = 0; i < n; i++) { w.tpos[i] = nt; nt += B[i * 6 + 3] * B[i * 6 + 4]; } w.tpos[n] = nt; w.nt = nt;
    for (let c = 0, k = 0; c < nc; c++) { k += d.couches[c]; w.deb.push(k); w.debT.push(w.tpos[k]); }
    const bd = w.bd = new Float32Array(n * 8), td = w.td = new Float32Array(nt * 8); let q = 0; for (let i = 0; i < n; i++) { const j = i * 6, o = i * 8; bd.set([B[j], B[j + 1], B[j + 2], B[j + 3], B[j + 4], B[j + 5], 0, -1], o); for (let z = 0; z < B[j + 4]; z++) for (let x = 0; x < B[j + 3]; x++) { td.set([B[j] + x, B[j + 1], B[j + 2] + z, 1, 0, B[j + 5], 0, -1], q * 8); q++; } }
    const T = d.tenons, nf = T.length / 4, fd = new Float32Array(nf * 8); for (let i = 0; i < nf; i++) fd.set([T[i * 4], T[i * 4 + 1], T[i * 4 + 2], 1, 0, T[i * 4 + 3], 0, 0], i * 8); for (let c = 0, k = 0; c < nc; c++) { while (k < nf && T[k * 4 + 1] <= c) k++; w.debF.push(k); }
    w.bb = vbo(bd, gl.DYNAMIC_DRAW); w.bt = vbo(td, gl.DYNAMIC_DRAW); w.bf = vbo(fd); const inst = buf => () => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); attr(5, 4, gl.FLOAT, false, 32, 0, 1); attr(6, 4, gl.FLOAT, false, 32, 16, 1); }; const cube = geo.cube || (geo.cube = cubeVerts(1, 1, 1, 0, 0, 0)), ten = tenonsUnite[12] || (tenonsUnite[12] = tenonVerts(0, 0, 0, 12, PAS / 2, PAS / 2));
    w.vb = vaoBrique(cube, inst(w.bb)); w.vf = vaoBrique(ten, inst(w.bf)); w.vc = vaoBrique(cube, inst(w.bb)); w.vt = vaoBrique(ten, inst(w.bt)); w.couche = -1; return w;
  }
  function etatBrique(w, i, v, t) { // v : -2 visée, -1 absente, 0 posée
    w.bd[i * 8 + 6] = t || 0; w.bd[i * 8 + 7] = v; gl.bindBuffer(gl.ARRAY_BUFFER, w.bb); gl.bufferSubData(gl.ARRAY_BUFFER, i * 32, w.bd, i * 8, 8); const a = w.tpos[i], b = w.tpos[i + 1]; for (let k = a; k < b; k++) { w.td[k * 8 + 6] = t || 0; w.td[k * 8 + 7] = v; } gl.bindBuffer(gl.ARRAY_BUFFER, w.bt); gl.bufferSubData(gl.ARRAY_BUFFER, a * 32, w.td, a * 8, (b - a) * 8);
  }
  function envoiChantier(w) { gl.bindBuffer(gl.ARRAY_BUFFER, w.bb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, w.bd); gl.bindBuffer(gl.ARRAY_BUFFER, w.bt); gl.bufferSubData(gl.ARRAY_BUFFER, 0, w.td); }
  function traceChantier(w, M, c, opt = {}) {
    if (w.couche !== c) { const pt = (vao, buf, dep) => { gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.vertexAttribPointer(5, 4, gl.FLOAT, false, 32, dep * 32); gl.vertexAttribPointer(6, 4, gl.FLOAT, false, 32, dep * 32 + 16); }; pt(w.vc, w.bb, w.deb[c]); w.t0 = w.debT[Math.max(0, c - 1)]; pt(w.vt, w.bt, w.t0); w.couche = c; }
    const o = use('oeuvre'), u = o.u, t = opt.temps || 0, D = gl.drawArraysInstanced.bind(gl); gl.uniformMatrix4fv(u.uM, false, M); gl.uniform4f(u.uMq, 0, 0, 0, 1);
    if (!opt.fantome) { gl.uniform4f(u.uFx, 0, 1, 0, opt.loin ? 1 : 0); gl.uniform4f(u.uW, 0, 1, t, 1e4); const nb = w.deb[Math.min(w.nc, c + 1)]; if (nb) { gl.bindVertexArray(w.vb); D(gl.TRIANGLES, 0, 36, nb); } if (!opt.loin) { gl.uniform4f(u.uW, 1, 1, t, 1e4); const nf = w.debF[Math.max(0, c - 1)]; if (nf) { gl.bindVertexArray(w.vf); D(gl.TRIANGLES, 0, 108, nf); } const nt = w.debT[Math.min(w.nc, c + 1)] - w.t0; if (nt > 0) { gl.bindVertexArray(w.vt); D(gl.TRIANGLES, 0, 108, nt); } } stats.appels += 3; }
    else if (c < w.nc) { gl.uniform4f(u.uFx, 1, opt.alpha || .4, opt.eclat || 0, 0); gl.uniform4f(u.uW, 0, -1, t, 1e4); gl.bindVertexArray(w.vc); D(gl.TRIANGLES, 0, 36, w.d.couches[c]); const nt = w.debT[c + 1] - w.t0; gl.uniform4f(u.uW, 1, -1, t, 1e4); gl.bindVertexArray(w.vt); D(gl.TRIANGLES, 0, 108, nt); stats.appels += 2; }
  }
  function ombreChantier(w, M, c, SP) { const o = use('oeuvreO'), u = o.u; gl.uniformMatrix4fv(u.uSP, false, SP); gl.uniformMatrix4fv(u.uM, false, M); gl.uniform4f(u.uW, 0, 1, 0, 1e4); const nb = w.deb[Math.min(w.nc, c + 1)]; if (nb) { gl.bindVertexArray(w.vb); gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, nb); } }
  function libereChantier(w) { if (!w) return; for (const k of ['vb', 'vf', 'vc', 'vt']) gl.deleteVertexArray(w[k]); for (const k of ['bb', 'bt', 'bf']) gl.deleteBuffer(w[k]); }

  /* ---------- maillages du décor ---------- */
  function maillage(g) { // g : Geo (geometrie.js)
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const [vb, ib, n] = g.pack();
    const b0 = vbo(vb); attr(0, 3, gl.FLOAT, false, 32, 0); attr(1, 4, gl.BYTE, true, 32, 12); attr(2, 2, gl.FLOAT, false, 32, 16); attr(3, 4, gl.UNSIGNED_BYTE, true, 32, 24); attr(4, 4, gl.UNSIGNED_BYTE, false, 32, 28, 0, true);
    const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ib, gl.STATIC_DRAW); gl.bindVertexArray(null);
    return { vao, n, type: ib instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, bb: g.bornes(), bufs: [b0, e] };
  }
  const ID = M4.ident();
  function jette(m) { gl.deleteVertexArray(m.vao); for (const b of m.bufs) gl.deleteBuffer(b); }
  function decor(m, M, t, lum = 1) { const o = use('decor'); gl.uniformMatrix4fv(o.u.uM, false, M || ID); gl.uniform4f(o.u.uTeinte, t ? t[0] : 1, t ? t[1] : 1, t ? t[2] : 1, lum); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, m.type, 0); stats.appels++; stats.tri += m.n / 3; }
  function decorOmbre(m, M, SP) { const o = use('decorO'); gl.uniformMatrix4fv(o.u.uSP, false, SP); gl.uniformMatrix4fv(o.u.uM, false, M || ID); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, m.type, 0); stats.appels++; }
  function signes(m, M) { const o = use('signe'); gl.uniformMatrix4fv(o.u.uM, false, M || ID); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, tx.signe); gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, m.type, 0); stats.appels++; }
  /* version instanciée : matrice 3x4 + teinte */
  function multi(m) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao); const [vb, ib, n] = m.pack(); vbo(vb);
    attr(0, 3, gl.FLOAT, false, 32, 0); attr(1, 4, gl.BYTE, true, 32, 12); attr(2, 2, gl.FLOAT, false, 32, 16); attr(3, 4, gl.UNSIGNED_BYTE, true, 32, 24); attr(4, 4, gl.UNSIGNED_BYTE, false, 32, 28, 0, true);
    const e = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, e); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ib, gl.STATIC_DRAW);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); for (let i = 0; i < 4; i++) attr(5 + i, 4, gl.FLOAT, false, 64, i * 16, 1); gl.bindVertexArray(null);
    return { vao, n, b, type: ib instanceof Uint32Array ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, d: new Float32Array(16 * 32), nb: 0, cap: 0,
      raz() { this.nb = 0; },
      add(M, c) { if ((this.nb + 1) * 16 > this.d.length) { const e = new Float32Array(this.d.length * 2); e.set(this.d); this.d = e; } const o = this.nb++ * 16, d = this.d; for (let r = 0; r < 3; r++) { d[o + r * 4] = M[r]; d[o + r * 4 + 1] = M[4 + r]; d[o + r * 4 + 2] = M[8 + r]; d[o + r * 4 + 3] = M[12 + r]; } d[o + 12] = c[0]; d[o + 13] = c[1]; d[o + 14] = c[2]; d[o + 15] = 1; },
      envoi() { gl.bindBuffer(gl.ARRAY_BUFFER, this.b); if (this.cap !== this.d.length) { gl.bufferData(gl.ARRAY_BUFFER, this.d.byteLength, gl.DYNAMIC_DRAW); this.cap = this.d.length; } if (this.nb) gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.d, 0, this.nb * 16); } };
  }
  function traceMulti(m) { if (!m.nb) return; const o = use('multi'); gl.uniform4f(o.u.uTeinte, 1, 1, 1, 1); gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.type, 0, m.nb); stats.appels++; stats.tri += m.n / 3 * m.nb; }
  function ombreMulti(m, SP) { if (!m.nb) return; const o = use('multiO'); gl.uniformMatrix4fv(o.u.uSP, false, SP); gl.bindVertexArray(m.vao); gl.drawElementsInstanced(gl.TRIANGLES, m.n, m.type, 0, m.nb); stats.appels++; }

  /* ---------- points lumineux ---------- */
  const pts = { d: new Float32Array(8 * 2400), n: 0, b: null, vao: null };
  function point(x, y, z, t, r, g, b, a) { if (pts.n >= 2400 || sansPoints) return; const o = pts.n++ * 8, d = pts.d; d[o] = x; d[o + 1] = y; d[o + 2] = z; d[o + 3] = t; d[o + 4] = r; d[o + 5] = g; d[o + 6] = b; d[o + 7] = a; }
  let sansPoints = false;
  function tracePoints() {
    if (!pts.n) return; if (!pts.vao) { pts.vao = gl.createVertexArray(); gl.bindVertexArray(pts.vao); pts.b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pts.b); gl.bufferData(gl.ARRAY_BUFFER, pts.d.byteLength, gl.DYNAMIC_DRAW); attr(0, 4, gl.FLOAT, false, 32, 0, 1); attr(1, 4, gl.FLOAT, false, 32, 16, 1); }
    gl.bindVertexArray(pts.vao); gl.bindBuffer(gl.ARRAY_BUFFER, pts.b); gl.bufferSubData(gl.ARRAY_BUFFER, 0, pts.d, 0, pts.n * 8);
    const o = use('point'); gl.uniform3f(o.u.uEcran, H * .7, L, H); gl.disable(gl.CULL_FACE); lieTextures(); gl.uniform1f(o.u.uClair, cam.p[1] < -2 ? .16 : 1); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, pts.n); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.disable(gl.BLEND); stats.appels++; pts.n = 0;
  }

  /* ---------- textures ---------- */
  function texture2D(w, h, ifmt, fmt, type, filtre, wrap) { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, ifmt, w, h, 0, fmt, type, null); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtre); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtre); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap || gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap || gl.CLAMP_TO_EDGE); return t; }
  const NM = 16, TM = 512;
  function matieres() {
    const cree = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 10, gl.RGBA8, TM, TM, NM); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR); if (maxAniso) gl.texParameterf(gl.TEXTURE_2D_ARRAY, maxAniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t; };
    tx.ta = cree(); tx.tn = cree(); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, TM, TM);
    const o = use('matiere'); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(tx.vide);
    for (let i = 0; i < NM; i++) { gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, tx.ta, 0, i); gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, tx.tn, 0, i); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.uniform1i(o.u.uL, i); gl.drawArrays(gl.TRIANGLES, 0, 3); }
    for (const t of [tx.ta, tx.tn]) { gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }
    gl.deleteFramebuffer(f); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  function envoiSignes(c) { // toile 2D contenant tous les panneaux
    if (!tx.signe) { tx.signe = gl.createTexture(); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, tx.signe); gl.texStorage2D(gl.TEXTURE_2D, Math.floor(Math.log2(Math.max(c.width, c.height))) + 1, gl.RGBA8, c.width, c.height); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); if (maxAniso) gl.texParameterf(gl.TEXTURE_2D, maxAniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, tx.signe); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D);
  }
  function majSigne(c, x, y) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, tx.signe); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, c); tx.signeSale = true; }

  /* ---------- tampons de rendu ---------- */
  function libere(o) { if (!o) return; for (const k in o) { const v = o[k]; if (v instanceof WebGLTexture) gl.deleteTexture(v); else if (v instanceof WebGLFramebuffer) gl.deleteFramebuffer(v); else if (v instanceof WebGLRenderbuffer) gl.deleteRenderbuffer(v); } }
  const fmtHdr = () => hdr ? [gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT] : [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE];
  function cible(w, h, f) { const t = texture2D(w, h, f[0], f[1], f[2], gl.LINEAR), b = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, b); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f: b, w, h }; }
  function scene(w, h, ms) {
    const s = { w, h }, F = fmtHdr();
    s.rc = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, s.rc); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, F[0], w, h);
    s.rz = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, s.rz); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, ms, gl.DEPTH_COMPONENT24, w, h);
    s.fm = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, s.fm); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, s.rc); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, s.rz);
    s.tc = texture2D(w, h, F[0], F[1], F[2], gl.LINEAR); s.tz = texture2D(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
    s.f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, s.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, s.tc, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, s.tz, 0);
    return s;
  }
  function ombres() {
    libere(fb.o0); libere(fb.o1);
    for (const k of ['o0', 'o1']) {
      const n = reg.omb, t = texture2D(n, n, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL);
      const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); fb[k] = { t, f, w: n, h: n };
    }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fb.o0.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fb.o1.t);
  }
  function taille(force) {
    const r = Math.min(window.devicePixelRatio || 1, reg.dpr) * echelle, w = Math.max(64, Math.round(toile.clientWidth * r)), h = Math.max(64, Math.round(toile.clientHeight * r));
    if (w === L && h === H && !force) return; L = w; H = h; toile.width = w; toile.height = h;
    libere(fb.s); libere(fb.v); libere(fb.v2); (fb.b || []).forEach(libere); libereMiroir();
    gl.activeTexture(gl.TEXTURE15);
    const ms = Math.min(reg.msaa, msaa); fb.s = scene(w, h, ms);
    const w2 = Math.max(2, w >> 1), h2 = Math.max(2, h >> 1), rg = hdr ? [gl.RG16F, gl.RG, gl.HALF_FLOAT] : [gl.RG8, gl.RG, gl.UNSIGNED_BYTE]; fb.v = cible(w2, h2, rg); fb.v2 = cible(w2, h2, rg);
    fb.b = []; let a = w2, b = h2; for (let i = 0; i < 5; i++) { fb.b.push(cible(a, b, fmtHdr())); a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); cam.asp = w / h;
  }

  /* ---------- reflet des sols : la scène en miroir, au quart des points ---------- */
  function libereMiroir() { const m = fb.m; if (!m) return; gl.deleteTexture(m.t); gl.deleteRenderbuffer(m.z); gl.deleteFramebuffer(m.f); fb.m = null; }
  function miroir(scn) {
    if (!fb.m) {
      const w = Math.max(2, L >> 1), h = Math.max(2, H >> 1), F = fmtHdr(); gl.activeTexture(gl.TEXTURE15);
      const t = texture2D(w, h, F[0], F[1], F[2], gl.LINEAR), z = gl.createRenderbuffer(), f = gl.createFramebuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
      fb.m = { t, z, f, w, h };
    }
    const m = fb.m, vp = cam.vp, fru = cam.fru;
    cam.vp = M4.mul(vp, M4.trs([0, 0, 0], 0, [1, -1, 1])); cam.fru = Frustum.from(cam.vp);
    ecritTrame(temps0); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, null); lieTextures(); cour = null;
    gl.bindFramebuffer(gl.FRAMEBUFFER, m.f); gl.viewport(0, 0, m.w, m.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.frontFace(gl.CW); scn.reflet(); gl.frontFace(gl.CCW);
    cam.vp = vp; cam.fru = fru;
  }
  let temps0 = 0;

  /* ---------- initialisation ---------- */
  function init(c, niveau = 2) {
    toile = c; gl = c.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    if (!gl) throw new Error('webgl2');
    const e = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); hdr = !!e; gl.getExtension('OES_texture_float_linear');
    maxAniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const sm = gl.getInternalformatParameter(gl.RENDERBUFFER, hdr ? gl.RGBA16F : gl.RGBA8, gl.SAMPLES); msaa = sm && sm.length ? Math.min(4, sm[0]) : 0;
    ubo.b = gl.createBuffer(); gl.bindBuffer(gl.UNIFORM_BUFFER, ubo.b); gl.bufferData(gl.UNIFORM_BUFFER, 1072, gl.DYNAMIC_DRAW); gl.bindBufferBase(gl.UNIFORM_BUFFER, 0, ubo.b); ubo.i = new Int32Array(ubo.d.buffer);
    tx.vide = gl.createVertexArray();
    const plein = VS_PLEIN.replace('DEPTHZ', '0.'), fond = VS_PLEIN.replace('DEPTHZ', '1.');
    programme('decor', VS_DECOR, GL_LUMIERE + FS_DECOR); programme('multi', VS_DECOR, GL_LUMIERE + FS_DECOR, '#define INST');
    const nul = 'void main(){}'; programme('decorO', VS_DECOR, nul, '#define OMBRE'); programme('multiO', VS_DECOR, nul, '#define OMBRE\n#define INST');
    programme('brique', VS_BRIQUE, GL_LUMIERE + FS_BRIQUE); programme('briqueO', VS_BRIQUE, nul, '#define OMBRE');
    programme('oeuvre', VS_OEUVRE, GL_LUMIERE + FS_BRIQUE); programme('oeuvreO', VS_OEUVRE, nul, '#define OMBRE');
    programme('signe', VS_SIGNE, GL_LUMIERE + FS_SIGNE); programme('ciel', fond, FS_CIEL); programme('point', VS_POINT, FS_POINT);
    programme('vapeur', plein, FS_VAPEUR); programme('flou', plein, FS_FLOU); programme('baisse', plein, FS_BAISSE); programme('monte', plein, FS_MONTE); programme('final', plein, FS_FINAL);
    programme('vignette', plein, FS_VIGNETTE); programme('matiere', '#version 300 es\n' + plein, FS_MATIERE);
    niveaux(niveau); ok = true;
  }
  function niveaux(n) { q = clamp(n, 0, 3); reg = NIVEAUX[q]; ombres(); taille(true); }
  function compile(nom) { use(nom); }

  /* ---------- trame ---------- */
  const lum = []; // lampes candidates : {p, r, c, d, a (cos ext), b (cos int)}
  function lampes(l) { lum.length = 0; for (const x of l) lum.push(x); }
  let sp0 = null, sp1 = null, ombreAct = true;
  const eq = { expo: 1, voile: .62, halo: .07, vol: .0125, fondu: 1, flash: [1, 1, 1, 0], flou: 0, soleil: 6.1, couleur: [1, .86, .66] };
  function matOmbre(centre, demi, prof, n) { // projection orthographique calée sur la grille des texels
    const up = [0, 1, 0], v = M4.look([0, 0, 0], V.mul(SOLEIL, -1), up), c = M4.point(v, centre), t = 2 * demi / n;
    c[0] = Math.round(c[0] / t) * t; c[1] = Math.round(c[1] / t) * t;
    return M4.mul(M4.ortho(c[0] - demi, c[0] + demi, c[1] - demi, c[1] + demi, -c[2] - prof, -c[2] + prof), v);
  }
  function camera() {
    const cp = Math.cos(cam.pitch); cam.dir = [-Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), -Math.cos(cam.yaw) * cp];
    cam.vue = M4.look(cam.p, cam.dir, cam.roulis ? [Math.sin(cam.roulis) * Math.cos(cam.yaw), Math.cos(cam.roulis), -Math.sin(cam.roulis) * Math.sin(cam.yaw)] : [0, 1, 0]);
    cam.proj = M4.persp(cam.fov, cam.asp || 1.6, .05, 170); cam.vp = M4.mul(cam.proj, cam.vue); cam.inv = M4.inv(cam.vp); cam.fru = Frustum.from(cam.vp);
  }
  function ecritTrame(temps, opt = {}) {
    const d = ubo.d; d.set(cam.vp, 0); d.set(sp0 || ID, 16); d.set(sp1 || ID, 32);
    d.set([cam.p[0], cam.p[1], cam.p[2], temps], 48); d.set([SOLEIL[0], SOLEIL[1], SOLEIL[2], opt.soleil === undefined ? eq.soleil : opt.soleil], 52);
    d.set([eq.couleur[0], eq.couleur[1], eq.couleur[2], ombreAct && !opt.sansOmbre ? 1 : 0], 56); d.set([1 / reg.omb, 1 / reg.omb, reg.prises, 9], 60); d.set([eq.debug || 0, hdr ? 1 : .22, opt.studio ? 1 : 0, eq.neige ? 1 : 0], 64); d.set([cam.dir[0], cam.dir[1], cam.dir[2], 0], 68);
    const n = Math.min(lum.length, reg.lampes, 16);
    for (let i = 0; i < n; i++) { const l = lum[i], o = i * 4; d.set([l.p[0], l.p[1], l.p[2], l.r], 72 + o); d.set([l.c[0], l.c[1], l.c[2], l.d ? l.a : -1], 136 + o); d.set(l.d ? [l.d[0], l.d[1], l.d[2], l.b] : [0, -1, 0, 0], 200 + o); }
    ubo.i[264] = n; gl.bindBuffer(gl.UNIFORM_BUFFER, ubo.b); gl.bufferSubData(gl.UNIFORM_BUFFER, 0, d);
  }
  /* scn : { ombre(SP, cascade), opaque(), transparent(), arme() } */
  let nTrame = 0;
  function image(scn, temps) {
    taille(); stats.appels = 0; stats.tri = 0; nTrame++; camera(); cour = null;
    gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK);
    if (tx.signeSale && nTrame % 20 === 0) { gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, tx.signe); gl.generateMipmap(gl.TEXTURE_2D); tx.signeSale = false; }
    // ombres : la cascade proche à chaque image, la large une image sur deux
    if (ombreAct) {
      gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 2.5);
      const f = [cam.dir[0], 0, cam.dir[2]];
      sp0 = matOmbre(V.mad(cam.p, V.norm(f), 6.5), 9, 45, reg.omb); passeOmbre(fb.o0, sp0, 0, scn);
      if (!sp1 || nTrame % (q < 2 ? 3 : 2) === 0 || scn.force) { sp1 = matOmbre(V.mad(cam.p, V.norm(f), 20), 44, 70, reg.omb); passeOmbre(fb.o1, sp1, 1, scn); }
      gl.disable(gl.POLYGON_OFFSET_FILL);
    }
    temps0 = temps; const rf = !!(scn.miroir && scn.miroir()); if (rf) miroir(scn);
    ecritTrame(temps); if (rf) { ubo.d[71] = 1; gl.bufferSubData(gl.UNIFORM_BUFFER, 0, ubo.d); }
    lieTextures(); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, rf ? fb.m.t : null);
    const s = fb.s; gl.bindFramebuffer(gl.FRAMEBUFFER, s.fm); gl.viewport(0, 0, s.w, s.h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    scn.opaque();
    const c = use('ciel'); gl.uniformMatrix4fv(c.u.uInv, false, cam.inv); gl.bindVertexArray(tx.vide); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); scn.transparent(); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE);
    tracePoints();
    if (scn.arme) { gl.depthRange(0, .06); scn.arme(); gl.depthRange(0, 1); }
    // résolution de l'anticrénelage
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, s.fm); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, s.f); gl.blitFramebuffer(0, 0, s.w, s.h, 0, 0, s.w, s.h, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    post();
  }
  function lieTextures() {
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, fb.o0.t); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, fb.o1.t);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tx.ta); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D_ARRAY, tx.tn);
  }
  function passeOmbre(o, sp, k, scn) { gl.bindFramebuffer(gl.FRAMEBUFFER, o.f); gl.viewport(0, 0, o.w, o.h); gl.clear(gl.DEPTH_BUFFER_BIT); scn.ombre(sp, k, Frustum.from(sp)); }
  function plein(f, o) { gl.bindFramebuffer(gl.FRAMEBUFFER, f ? f.f : null); gl.viewport(0, 0, f ? f.w : L, f ? f.h : H); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  const lie = (u, t) => { gl.activeTexture(gl.TEXTURE0 + u); gl.bindTexture(gl.TEXTURE_2D, t); };
  function post() {
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); gl.bindVertexArray(tx.vide); const s = fb.s; let o;
    lie(8, s.tz); lie(5, s.tc);
    o = use('vapeur'); gl.uniformMatrix4fv(o.u.uInv, false, cam.inv); gl.uniform4f(o.u.uK, cam.proj[0], cam.proj[5], reg.ao, reg.vol && ombreAct ? eq.vol : 0); gl.uniform2f(o.u.uPx, 1 / s.w, 1 / s.h); plein(fb.v);
    if (reg.ao || reg.vol) { o = use('flou'); lie(5, fb.v.t); gl.uniform2f(o.u.uD, 1 / fb.v.w, 0); plein(fb.v2); lie(5, fb.v2.t); gl.uniform2f(o.u.uD, 0, 1 / fb.v.h); plein(fb.v); }
    o = use('baisse'); let src = s.tc, sw = s.w, sh = s.h; for (let i = 0; i < fb.b.length; i++) { lie(5, src); gl.uniform2f(o.u.uPx, 1 / sw, 1 / sh); gl.uniform1f(o.u.uSeuil, i ? 0 : 1.5 * (hdr ? 1 : .22)); plein(fb.b[i]); src = fb.b[i].t; sw = fb.b[i].w; sh = fb.b[i].h; }
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); o = use('monte'); for (let i = fb.b.length - 1; i > 0; i--) { lie(5, fb.b[i].t); gl.uniform2f(o.u.uPx, .5 / fb.b[i].w, .5 / fb.b[i].h); plein(fb.b[i - 1]); } gl.disable(gl.BLEND);
    o = use('final'); lie(5, s.tc); lie(6, fb.v.t); lie(7, fb.b[0].t); gl.uniform4f(o.u.uK, eq.expo, eq.halo, eq.voile, eq.fondu); gl.uniform4fv(o.u.uFlash, eq.flash); gl.uniform1f(o.u.uFl, eq.flou || 0); plein(null);
  }

  /* ---------- vignettes : une œuvre sur fond transparent ---------- */
  let vg = null;
  function vignette(w, l, h, ang = .7, opt = {}) {
    if (!vg || vg.w !== l * 2 || vg.h !== h * 2) { if (vg) { libere(vg); libere(vg.c); } gl.activeTexture(gl.TEXTURE15); vg = scene(l * 2, h * 2, Math.max(1, msaa)); vg.c = cible(l, h, [gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE]); vg.px = new Uint8Array(l * h * 4); }
    const sauve = { p: cam.p, yaw: cam.yaw, pitch: cam.pitch, fov: cam.fov, asp: cam.asp, roulis: cam.roulis }, D = w.l, ray = Math.hypot(D[0], D[1], D[2]) / 2 * (opt.marge || 1.02);
    const C = [16, 1.2, -36.5], fov = .42, dist = ray / Math.sin(fov / 2) * (l > h ? 1 : h / l); cam.fov = fov; cam.asp = l / h; cam.roulis = 0; cam.yaw = 0; cam.pitch = -(opt.plonge || .3);
    cam.p = [C[0], C[1] + Math.sin(-cam.pitch) * dist, C[2] + Math.cos(cam.pitch) * dist]; camera(); const kl = lum.slice(); lum.length = 0;
    lum.push({ p: V.add(C, [-ray * 1.6, ray * 1.5, ray * 1.7]), r: ray * 9 + 4, c: V.mul([1, .97, .92], 7 * ray * ray + 1.2) });
    cour = null; const kc = eq.couleur; eq.couleur = [1, .98, .95]; ecritTrame(0, { soleil: 3.3, sansOmbre: true, studio: true }); eq.couleur = kc; lieTextures(); gl.bindFramebuffer(gl.FRAMEBUFFER, vg.fm); gl.viewport(0, 0, vg.w, vg.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.enable(gl.CULL_FACE); gl.cullFace(gl.BACK); gl.disable(gl.BLEND);
    const M = M4.mul(M4.trs(C, ang), M4.trs([-D[0] / 2, -D[1] / 2, -D[2] / 2])); traceOeuvre(w, M, ang, { detail: 2 }); verre([[w, M, ang]]);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, vg.fm); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, vg.f); gl.blitFramebuffer(0, 0, vg.w, vg.h, 0, 0, vg.w, vg.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    gl.disable(gl.DEPTH_TEST); gl.disable(gl.CULL_FACE); const o = use('vignette'); lie(5, vg.tc); gl.uniform1f(o.u.uE, .84); gl.bindVertexArray(tx.vide); plein(vg.c);
    gl.readPixels(0, 0, l, h, gl.RGBA, gl.UNSIGNED_BYTE, vg.px); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const c = opt.toile || document.createElement('canvas'); if (c.width !== l || c.height !== h) { c.width = l; c.height = h; } const x = c.getContext('2d'), im = x.createImageData(l, h), a = im.data, b = vg.px;
    for (let y = 0; y < h; y++) { let i = (h - 1 - y) * l * 4, j = y * l * 4; for (let k = 0; k < l; k++, i += 4, j += 4) { const al = b[i + 3]; if (!al) continue; const f = 255 / al; a[j] = b[i] * f; a[j + 1] = b[i + 1] * f; a[j + 2] = b[i + 2] * f; a[j + 3] = al; } }
    x.putImageData(im, 0, 0); Object.assign(cam, sauve); lum.length = 0; for (const z of kl) lum.push(z); camera(); return c;
  }
  /* image de l'écran, pour le mode photo */
  function photo(scn, temps, l, h) {
    const c = document.createElement('canvas'); image(scn, temps); c.width = l; c.height = h; const x = c.getContext('2d'), k = Math.max(l / toile.width, h / toile.height), w = toile.width * k, hh = toile.height * k; x.drawImage(toile, (l - w) / 2, (h - hh) / 2, w, hh); return c;
  }
  return {
    init, image, matieres, envoiSignes, majSigne, oeuvre, majOeuvre, libereOeuvre, traceOeuvre, ombreOeuvre, verre, chantier, etatBrique, envoiChantier, traceChantier, ombreChantier, libereChantier, maillage, decor, decorOmbre, signes, multi, traceMulti, ombreMulti, point, lampes, vignette, photo, niveaux, compile, taille, camera,
    jette, Vrac, FORMES, cam, eq, stats, NIVEAUX, programmes: P,
    get gl() { return gl; }, get niveau() { return q; }, get reglage() { return reg; }, get largeur() { return L; }, get hauteur() { return H; }, get pret() { return ok; },
    set echelle(v) { echelle = v; }, get echelle() { return echelle; }, set ombre(v) { ombreAct = v; }, set sansPoints(v) { sansPoints = v; },
    lis(x, y) { const f = new Float32Array(4); gl.bindFramebuffer(gl.FRAMEBUFFER, fb.s.f); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.FLOAT, f); gl.bindFramebuffer(gl.FRAMEBUFFER, null); return [...f]; }, // mise au point
    tousPrets() { for (const k in P) verifie(P[k]); cour = null; },
  };
})();
const FS_VIGNETTE = `
in vec2 vU;uniform sampler2D uA;uniform float uE;out vec4 o;
vec3 neutre(vec3 c){const float s=.76,d=.15;float x=min(c.r,min(c.g,c.b));float f=x<.08?x-6.25*x*x:.04;c-=f;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float k=1.-s;float n=1.-k*k/(p+k-s);c*=n/p;float g=1.-1./(d*(p-n)+1.);return mix(c,vec3(n),g);}
void main(){vec4 t=texture(uA,vU);if(t.a<.004){o=vec4(0.);return;}vec3 c=neutre(max(t.rgb/uOpt.y/t.a,0.)*uE);c=mix(c*12.92,1.055*pow(max(c,vec3(.0031308)),vec3(1./2.4))-.055,step(.0031308,c));o=vec4(c*t.a,t.a);}`;
