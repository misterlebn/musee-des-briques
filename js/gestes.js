'use strict';
/* ------------------------------------------------------------------
   gestes.js : ce qui donne du poids aux mouvements. Ressorts de la main,
   coup de main de la touche E, objets attrapés, vibrations d'aspirateur
   ------------------------------------------------------------------ */
const Gestes = {
  x: 0, y: 0, vx: 0, vy: 0, dip: 0, vd: 0, e: 0, lev: 1, genre: '', g: 0, vg: 0, fov: 0, roul: 0, cy: 0, cp: 0, P: [], calme: matchMedia('(prefers-reduced-motion:reduce)').matches,
  /* touche E ou clic sur une machine */
  presse(c) { this.e = 1; this.fov = Math.max(this.fov, 2.2); if (c && c.p) { const p = Moteur.cam.p, q = V.sub(c.p, p), D = V.len(q), k = Math.max(.6, D - Math.min(c.r || .5, D * .5)) / D; const z = [p[0] + q[0] * k, p[1] + q[1] * k, p[2] + q[2] * k]; Fx.onde(z); Fx.etincelle(z, 5, [1, .85, .4]); } this.pop('mire', 1.7, 180); },
  /* un objet ramassé saute, tourne et file dans la main */
  prise(m, p, e = 1, c) { if (this.P.length < 24) this.P.push({ m, p: p.slice(), t: 0, d: .55 + Math.random() * .08, e, a: Math.random() * 6, c }); },
  brique() { this.vg += .55; }, atterrit(v) { this.vd -= Math.min(2.6, v * .22); if (v > 4) for (let i = 0; i < 5; i++) Fx.poussiere([Joueur.p[0] + (Math.random() - .5) * .7, Joueur.p[1] + .06, Joueur.p[2] + (Math.random() - .5) * .7], 1, .6); },
  pop(id, k = 1.05, d = 160) { const e = document.getElementById(id), t = performance.now(); if (!e || !e.animate || this.calme || t - (this['_' + id] || 0) < d * .8) return; this['_' + id] = t; e.animate([{ scale: 1 }, { scale: k, offset: .3 }, { scale: 1 }], { duration: d, easing: 'ease-out' }); },
  maj(dt) {
    dt = Math.min(dt, .04); const J = Joueur, k = this.calme ? .25 : 1, dy = wrapPi(J.yaw - this.cy), dp = J.pitch - this.cp; this.cy = J.yaw; this.cp = J.pitch; const res = (x, v, but, r, a) => { v += (r * (but - x) - a * v) * dt; return [x + v * dt, v]; };
    const w = Math.max(dt, .004); [this.x, this.vx] = res(this.x, this.vx, clamp(dy / w * .011, -.09, .09) * k, 170, 17); [this.y, this.vy] = res(this.y, this.vy, clamp(-dp / w * .010, -.07, .07) * k, 170, 17); [this.dip, this.vd] = res(this.dip, this.vd, 0, 150, 14); [this.g, this.vg] = res(this.g, this.vg, 0, 420, 16); this.g = clamp(this.g, -.06, .16);
    this.e = Math.max(0, this.e - dt * 3.4); this.lev = damp(this.lev, 0, 9, dt); this.fov = damp(this.fov, Souffle.on ? 3.5 : 0, Souffle.on ? 6 : 8, dt) * k; const lat = J.v[0] * Math.cos(J.yaw) - J.v[2] * Math.sin(J.yaw); this.roul = damp(this.roul, clamp(lat * .012, -.09, .09) * k, 8, dt);
    for (let i = this.P.length - 1; i >= 0; i--) { const q = this.P[i]; q.t += dt; if (q.t >= q.d) { this.P.splice(i, 1); const z = J.main([.2, -.2, -.6]); Fx.etincelle(z, 4, [1, .8, .35]); this.vd -= .25; } }
  },
  /* un nouvel outil arrive dans la main : il monte d'en bas */
  tient(g) { if (g !== this.genre) { this.genre = g; this.lev = 1; } },
  /* décalage de la main : [x, y, z, lacet, tangage, roulis] */
  main() { const e = Math.sin(Math.min(1, this.e) * Math.PI) * (1.15 - .3 * this.e); return [this.x * .5 - e * .05, this.y * .5 + this.dip * .06 - this.lev * .34 + e * .035, -e * .13 + this.lev * .05, this.x * 1.5 + e * .12, this.y * 1.3 - e * .3 + this.dip * .1 - this.lev * .5, -this.x * .9 - this.roul]; },
  opaque() {
    const C = Moteur.cam; for (const q of this.P) { const u = q.t / q.d, a = clamp(u / .38, 0, 1), b = clamp((u - .3) / .7, 0, 1), k = b * b * (3 - 2 * b), z = Joueur.main([.16 * (1 - k) + .22 * k, -.04 - .26 * k, -.75 + .12 * k]), h = Math.sin(a * Math.PI / 2) * .42, p = [q.p[0] + (z[0] - q.p[0]) * k, q.p[1] + h * (1 - k) + (z[1] - q.p[1]) * k, q.p[2] + (z[2] - q.p[2]) * k], s = q.e * (1 + .35 * Math.sin(a * Math.PI)) * (1 - k * .72); Moteur.decor(q.m, M4.trs(p, q.a + u * 15, s, .5 * (1 - k)), q.c); if (u < .8) Moteur.point(p[0], p[1], p[2], .5 * s, 1, .75, .3, .35); }
  },
};
