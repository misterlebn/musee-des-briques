'use strict';
/* ------------------------------------------------------------------
   souffle.js : l'aspirateur à l'envers. Clic droit : il repousse les
   briques, les robots, les visiteurs et les amis
   ------------------------------------------------------------------ */
const Souffle = {
  t: 0, tr: 0, on: false, PORTEE: [0, 0, 5, 7, 10], DEBIT: [0, 0, 16, 40, 90],
  devant(o, d, p, port, larg = .42) { const v = [p[0] - o[0], p[1] - o[1], p[2] - o[2]], D = Math.hypot(...v); if (D > port || D < .05) return 0; const c = (v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / D; return c > Math.cos(larg) || D < 1.4 && c > .2 ? 1 - D / port * .7 : 0; },
  /* chaque image tant que le bouton est tenu */
  maj(dt) {
    const n = E.up.outil, P = this.PORTEE[n], C = Moteur.cam, o = C.p, d = C.dir, f = Math.hypot(d[0], d[2]) || 1, dx = d[0] / f, dz = d[2] / f, b = Joueur.bec(); this.on = true; Joueur.recul = Math.max(Joueur.recul, .25 + Math.random() * .15);
    for (let i = 0; i < 2; i++) Fx.vent(b, d, P); const T = Joueur.tas, h = Joueur.touche;
    if (T && !T.manuel && h) { // des briques décollent, le tas recule
      this.t += dt * this.DEBIT[n]; let k = Math.floor(this.t); this.t -= k; for (let i = 0; i < Math.min(5, k); i++) { const x = h.x + (Math.random() - .5) * 1.6, z = h.z + (Math.random() - .5) * 1.6; if (T.haut(x, z) < .06) continue; const v = 3 + Math.random() * 4 + n; Vol.libre([x, T.sol + T.haut(x, z) + .1, z], [dx * v + (Math.random() - .5) * 2, 1.5 + Math.random() * 2.5, dz * v + (Math.random() - .5) * 2], T.c[h.k] && Math.random() < .3 ? T.c[h.k] : T.sol < -1 ? 16 : 1 + Math.floor(Math.random() * 4), Math.floor(Math.random() * 4), 1.1 + Math.random() * .5, 1); }
      if (Math.random() < dt * 14) Fx.poussiere([h.x + dx, T.sol + T.haut(h.x, h.z) + .2, h.z + dz], 1, 1); }
    Vol.vent(o, d, P, dt); this.gens(o, d, P, dt); if (!Reseau.invite) this.robots(o, d, P, dt);
    if ((this.tr += dt) < .15) return; const q = Math.min(.4, this.tr); this.tr = 0; if (Reseau.invite) Reseau.acte('souffle', T && !T.manuel && h ? Monde3.lesTas.indexOf(T) : -1, h ? Math.round(h.x * 10) / 10 : 0, h ? Math.round(h.z * 10) / 10 : 0); else { if (T && !T.manuel && h) this.tas(T, h.x, h.z, dx, dz, q); Reseau.vent(o, d, P); }
  },
  /* le même nombre de briques, un peu plus loin */
  tas(T, x, z, dx, dz, s) {
    const n = this.DEBIT[E.up.outil] * s * 2.2, X0 = T.x0 + 1, X1 = T.x0 + T.nx * T.pas - 1, Z0 = T.z0 + 1, Z1 = T.z0 + T.nz * T.pas - 1; for (let i = 0; i < 4; i++) { const a = x + (Math.random() - .5) * 1.4, b = z + (Math.random() - .5) * 1.4, D = 1.6 + Math.random() * 2.2, e = clamp(a + dx * D, X0, X1), g = clamp(b + dz * D, Z0, Z1); if (T.bloc && T.bloc(e, g) || Math.hypot(e - a, g - b) < .7) continue; const q = T.creuse(a, b, n / 4); if (q > 0) T.creuse(e, g, -q); }
  },
  robots(o, d, P, dt) { for (const r of Robots.L) { const k = this.devant(o, d, [r.p[0], r.p[1] + .5, r.p[2]], P); if (!k) continue; const v = 5 * k * dt; r.p[0] += d[0] * v; r.p[2] += d[2] * v; r.a += dt * 9 * k; if (Math.random() < dt * 1.5) Son.robot(1.7, r.p); } },
  CRIS: ['Mes cheveux !', 'Hé, ça souffle !', 'C\'est compris dans le billet ?', 'Mon chapeau !', 'Encore !', 'Quel courant d\'air...'],
  gens(o, d, P, dt) { for (const v of Musee.Vis.L) { const k = this.devant(o, d, [v.p[0], 1, v.p[1]], P); if (!k) continue; v.p[0] += d[0] * 4 * k * dt; v.p[1] += d[2] * 4 * k * dt; v.a += dt * 7 * k; if (!v.dit || v._cri !== 1) { v.dit = 2.5; v.txt = pick(this.CRIS); v._cri = 1; setTimeout(() => v._cri = 0, 4000); } } },
  /* un ami nous souffle dessus */
  recoit(x, y, z) { const v = Joueur.v; v[0] = clamp(v[0] + x, -11, 11); v[2] = clamp(v[2] + z, -11, 11); if (Joueur.sol) { v[1] = 1.8 + Math.max(0, y) * .5; Joueur.sol = false; Joueur.p[1] += .02; } Joueur.recul = .4; Fx.poussiere([Joueur.p[0], Joueur.p[1] + .4, Joueur.p[2]], 1, .6); },
};
