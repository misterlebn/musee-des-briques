'use strict';
/* ------------------------------------------------------------------
   effets.js : poussière, fumée, étincelles, bulles, brume de peinture
   et grains qui flottent dans les rayons du soleil
   ------------------------------------------------------------------ */
const Fx = (() => {
  const L = [], MAX = 520, A = () => Math.random() - .5; let grains = null;
  function add(o) { if (L.length >= MAX) return; const q = Moteur.niveau === 0 ? .45 : 1; if (Math.random() > q) return; L.push({ t: 0, d: 1, s0: .2, s1: .6, a: .2, c: [1, 1, 1], g: 0, f: 1.5, fume: true, ...o }); }
  const loin = p => { const c = Moteur.cam.p; return Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]) > 38; };
  function poussiere(p, n = 4, e = 1) { if (loin(p)) return; for (let i = 0; i < n; i++) add({ p: [p[0] + A() * e, p[1] + Math.random() * .3 * e, p[2] + A() * e], v: [A() * 1.5 * e, .25 + Math.random() * .7 * e, A() * 1.5 * e], d: .9 + Math.random() * 1.3, s0: .18 * e, s1: (.7 + Math.random() * .7) * e, a: .17, c: [.74, .69, .62], f: 2 }); }
  function etincelle(p, n = 6, c = [1, .75, .3]) { if (loin(p)) return; for (let i = 0; i < n; i++) add({ p: p.slice(), v: [A() * 3.4, 1 + Math.random() * 2.2, A() * 3.4], d: .3 + Math.random() * .4, s0: .035, s1: .008, a: 1.8, c, g: 7, f: .4, fume: false }); }
  function brume(p, c) { if (loin(p)) return; const h = hexRgb(COULEURS[c].hex); for (let i = 0; i < 2; i++) add({ p: [p[0] + A() * .5, p[1] + A() * .3, p[2]], v: [.5 + Math.random() * .5, .15 + Math.random() * .3, A() * .4], d: 1 + Math.random() * .8, s0: .12, s1: .6, a: .2, c: h.map(x => x * .8 + .12), f: 1.2 }); }
  function bulle(p) { if (loin(p)) return; add({ p: p.slice(), v: [A() * .4, .35 + Math.random() * .4, -.25 - Math.random() * .3], d: 1.6 + Math.random() * 1.6, s0: .05 + Math.random() * .05, s1: .1 + Math.random() * .06, a: .55, c: [.75, .92, 1], g: -.12, f: .8, bulle: true, fume: false }); }
  function vent(p, d, P) { const v = 7 + Math.random() * 5, a = [p[0] + A() * .1, p[1] + A() * .1, p[2] + A() * .1]; add({ p: a, v: d.map(k => k * v + A() * 1.6), d: P / 13 * (.7 + Math.random() * .5), s0: .05, s1: .55 + Math.random() * .4, a: .1, c: [.86, .92, 1], f: .9 }); }
  function onde(p) { add({ p: p.slice(), v: [0, 0, 0], d: .38, s0: .08, s1: .95, a: 1.3, c: [1, .86, .45], f: 0, onde: true, fume: false }); }
  /* petits filets d'air qui courent vers la buse */
  function succion(q, b, R) { for (let i = 0; i < 2; i++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * R, p = [q[0] + Math.cos(a) * r, q[1] + Math.random() * .3, q[2] + Math.sin(a) * r], d = .22 + Math.random() * .14; add({ p, v: [(b[0] - p[0]) / d, (b[1] - p[1]) / d, (b[2] - p[2]) / d], d, s0: .11, s1: .02, a: .5, c: [.85, .93, 1], f: 0, fume: false }); } if (Math.random() < .4) poussiere(q, 1, .5); }
  function ecroule(m) { for (let i = 0; i < 60; i++) add({ p: [m.x + Math.random() * m.l, m.y + Math.random() * m.h, m.zz + Math.random() * m.p], v: [A() * 5, Math.random() * 1.6, A() * 5], d: 1.6 + Math.random() * 2.4, s0: .4, s1: 1.9 + Math.random(), a: .26, c: [.7, .58, .5], f: 1.6 }); }
  function eclat(p, c) { if (loin(p)) return; const h = hexRgb(COULEURS[c].hex); etincelle(p, 5, h.map(x => x * .8 + .3)); }
  /* appelé à chaque image dessinée : tout est envoyé au moteur, rien n'est sauvegardé */
  function prepare(dt) {
    dt = Math.min(dt, .05); for (let i = L.length - 1; i >= 0; i--) { const q = L[i]; q.t += dt; if (q.t >= q.d) { L[i] = L[L.length - 1]; L.pop(); continue; } const fr = Math.exp(-q.f * dt); for (let k = 0; k < 3; k++) { q.v[k] *= fr; q.p[k] += q.v[k] * dt; } q.v[1] -= q.g * dt; const k = q.t / q.d, s = lerp(q.s0, q.s1, Math.sqrt(k)), a = q.a * (q.fume ? Math.min(1, k * 8) * (1 - k) * (1 - k) : 1 - k); Moteur.point(q.p[0], q.p[1], q.p[2], s, q.c[0], q.c[1], q.c[2], q.fume ? -a : q.bulle || q.onde ? a + 4 : a); }
    const n = [0, 90, 220, 380][Moteur.niveau], c = Moteur.cam.p; if (!n || c[1] < -2) return; if (!grains) { const r = rng(5); grains = Array.from({ length: 380 }, () => [r() * 18, r() * 9, r() * 18, .5 + r(), r() * TAU]); }
    const t = Jeu.temps, W = 18, w = (v, m) => ((v % m) + m) % m; for (let i = 0; i < n; i++) { const g = grains[i], x = c[0] - W / 2 + w(g[0] + t * .07 * g[3] + Math.sin(t * .3 + g[4]) * .3 - c[0], W), y = c[1] - 3 + w(g[1] - t * .035 * g[3] - c[1], 9), z = c[2] - W / 2 + w(g[2] + Math.cos(t * .23 + g[4]) * .4 - c[2], W); if (y < .05) continue; Moteur.point(x, y, z, -(.012 + .012 * g[3]), 1, .88, .66, .5 + .4 * Math.sin(t * 1.7 + g[4] * 5)); }
  }
  return { poussiere, etincelle, brume, bulle, vent, onde, succion, ecroule, eclat, prepare, vide() { L.length = 0; }, get n() { return L.length; } };
})();
