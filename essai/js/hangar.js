'use strict';
/* ------------------------------------------------------------------
   hangar.js : le hangar des géants, derrière le musée. On achète une
   place, on y verse des briques par centaines, le géant monte couche
   par couche, puis il rapporte pour toujours
   ------------------------------------------------------------------ */
const Hangar = {
  PRIX: 150000, SEUIL: 15, FOIS: 2, w: [], K: [], coll: [], q: 0, vu: [], acc: 0,
  porte: { p: [6, 1.6, -92.55], r: 1.5 },
  init() { this.sync(); this.vu.length = 0; },
  sync() { this.coll = []; GEANTS.forEach((_, i) => { if (!E.hg.s[i]) return; const [x, z] = LIEU.hangar.place(i); this.coll.push([x - 6.8, z - 6.8, x + 6.8, z + 6.8]); }); },
  site: i => E.hg.s[i], total: i => fiche(GEANTS[i].id).n * Hangar.FOIS, fini: i => !!(E.hg.s[i] && E.hg.s[i].fin), nb() { let n = 0; for (const i in E.hg.s) if (E.hg.s[i].fin) n++; return n; },
  verse_(i) { const s = E.hg.s[i]; let n = 0; if (s) for (const v of s.n) n += v; return n; },
  gain: i => Eco.base(GEANTS[i].id) * GEANTS[i].mult, revenu() { let s = 0; for (const i in E.hg.s) if (E.hg.s[i].fin) s += this.gain(i); return s; },
  /* chantier que les navettes alimentent : le premier commencé */
  actif() { for (let i = 0; i < GEANTS.length; i++) if (E.hg.s[i] && !E.hg.s[i].fin) return i; return -1; },
  ouvre() { if (Reseau.invite) return Reseau.acte('hgOuvre'); if (E.hg.ouvert || nbFaits() < this.SEUIL || !Eco.paie(this.PRIX)) return false; E.hg.ouvert = true; E.jalons.hg = 1; Son.ecroule([6, 2, -92]); Son.fanfare(true); Interface.grand('Le hangar des géants', 'Huit places. Des œuvres hautes comme des immeubles.'); Interface.sale(); Sauve.bientot(); return true; },
  achete(i) { if (Reseau.invite) return Reseau.acte('hgSite', i); if (!E.hg.ouvert || E.hg.s[i] || !Eco.paie(GEANTS[i].prix)) return false; E.hg.s[i] = { n: new Array(NBC).fill(0), fin: false }; this.sync(); this.pousse(Joueur.p); Son.fanfare(false); Interface.toast(`${GEANTS[i].nom} : ${nf(this.total(i))} briques à verser. Maintenez le clic devant l'écran.`, 'oui', 6); Interface.sale(); Sauve.bientot(); return true; },
  pousse(p) { for (const [a, b, c, d] of this.coll) if (p[0] > a - .35 && p[0] < c + .35 && p[2] > b - .35 && p[2] < d + .35) p[0] = a > 0 ? a - .4 : c + .4; },
  /* prend dans le stock de quoi avancer ; garde : ce qu'on laisse par couleur. Rend [couleur, nombre...] */
  verse(i, max, garde) {
    const s = E.hg.s[i]; if (!s || s.fin || !(max > 0)) return null; const q = fiche(GEANTS[i].id).parCouleur, L = []; let r = max; const g = c => garde ? garde + (this._d ? this._d[c] : 0) : 0; const cs = []; for (let c = 1; c < NBC; c++) if (q[c] * this.FOIS > s.n[c]) cs.push(c); if (!cs.length) return this.finit(i); cs.sort((a, b) => s.n[a] / q[a] - s.n[b] / q[b]);
    for (const c of cs) { if (r <= 0) break; const k = Math.min(r, q[c] * this.FOIS - s.n[c], Math.max(0, Math.floor(E.stock[c] - g(c)))); if (k > 0) { E.stock[c] -= k; s.n[c] += k; r -= k; L.push(c, k); } }
    // couleur absente : peinte sur place à partir du blanc
    for (const c of cs) { if (r <= 0 || c < 5) continue; const k = Math.min(r, q[c] * this.FOIS - s.n[c], Math.max(0, Math.floor(E.stock[4] - g(4))), Math.floor(E.argent / 3)); if (k > 0) { E.stock[4] -= k; E.argent -= k * 3; s.n[c] += k; r -= k; L.push(c, k); } }
    if (L.length) { Interface.stockSale = true; if (this.verse_(i) >= this.total(i)) this.finit(i); } return L;
  },
  finit(i) {
    const s = E.hg.s[i], G = GEANTS[i]; if (s.fin) return null; s.fin = true; const b = Math.round(this.gain(i) * 300 * Eco.conforts()); Eco.gagne(b); E.renom += 120; Interface.grand(G.nom, `Terminé ! Prime : ${euros(b)}`); Son.fanfare(true); Son.applaudit(3, .5); Jeu.flash(.4); this.fete(i); Interface.sale(); Sauve.bientot(); return null;
  },
  fete(i) { const [x, z] = LIEU.hangar.place(i), h = this.hauteur(i); if (Moteur.cam.p[2] < -170) for (let k = 0; k < 260; k++) Vol.libre([x + (Math.random() - .5) * 9, 2 + Math.random() * h, z + (Math.random() - .5) * 9], [(Math.random() - .5) * 8, 4 + Math.random() * 7, (Math.random() - .5) * 8], 1 + Math.floor(Math.random() * 9), 4, 5 + Math.random() * 3, 1, { leger: true }); },
  /* maintien du clic devant l'écran */
  tient(i, dt) {
    const s = E.hg.s[i]; if (!s || s.fin) return; this.acc += dt * Math.max(350, this.total(i) / 14); if ((this.tq = (this.tq || 0) - dt) > 0) return; this.tq = .18; const n = Math.min(600, Math.floor(this.acc)); this.acc = 0; if (Reseau.invite) { Reseau.acte('hgVerse', i, n); this.jet(i, [1, 8, 3, 8, 2, 8]); return; } const L = this.verse(i, n, 0); if (L && L.length) this.jet(i, L, true); else if (L && !s.fin && !(this.tx > Jeu.temps)) { this.tx = Jeu.temps + 4; Son.refus(); Interface.toast('Votre stock n\'a plus les bonnes couleurs. Rouge, jaune, bleu et blanc viennent de l\'entrepôt, le reste se peint ici avec du blanc.', 'non', 5); }
  },
  jet(i, L, main) { const [x, z] = LIEU.hangar.place(i), h = Math.max(.4, this.niveau(i) * this.hauteur(i)), d = main ? Joueur.main([.12, -.35, -.8]) : [x > 0 ? 8.6 : -8.6, 1.4, z + 5.4]; let n = 0; for (let k = 0; k < L.length && n < 16; k += 2) for (let j = 0; j < Math.min(7, 1 + L[k + 1] / 20) && n < 16; j++, n++) Vol.vers({ p: d, c: L[k], f: 0, cible: [x + (Math.random() - .5) * 5, h, z + (Math.random() - .5) * 5], dur: .7 + Math.random() * .2, arc: 1.5 + h * .2, e0: .6, e1: 1.9, ret: n * .012, cache: true }); if (!(this.ts > Jeu.temps)) { this.ts = Jeu.temps + .14; Son.clac(.7 + this.niveau(i) * .7, .55); } },
  /* ---------- à chaque image ---------- */
  maj(dt) {
    if (!E.jalons.hg && (this.ta = (this.ta || 0) - dt) < 0) { this.ta = 3; if (nbFaits() >= this.SEUIL && !E.hg.ouvert) { E.jalons.hg = 1; Interface.toast('Au fond de la nef, à droite, une porte mène à un hangar immense. Il est à vendre.', 'oui', 9); } }
    if (Reseau.invite) return; const v = val('navette'), i = v ? this.actif() : -1; if (i < 0) return; this.nq = Math.min(v * 2, (this.nq || 0) + v * dt); if ((this.nt = (this.nt || 0) - dt) > 0) return; this.nt = .5; this._d = Chantier.demande(); const L = this.verse(i, Math.floor(this.nq), 120); if (L) for (let k = 1; k < L.length; k += 2) this.nq -= L[k]; if (L && L.length && Moteur.cam.p[2] < -170) this.jet(i, L);
  },
  niveau(i) { const s = E.hg.s[i]; return !s ? 0 : s.fin ? 1 : Math.min(1, this.verse_(i) / this.total(i)); },
  echelle(i) { const d = fiche(GEANTS[i].id).dim; return Math.min(13 / (Math.max(d[0], d[2]) * PAS), 19.4 / (d[1] * HAUT)); }, hauteur: i => fiche(GEANTS[i].id).dim[1] * HAUT * Hangar.echelle(i),
  /* couche où s'arrête la construction */
  coupe(i) { const w = this.w[i], t = this.niveau(i); if (t >= 1) return 1e4; const C = w.d.couches; let n = t * w.d.n, k = 0; while (k < C.length && (n -= C[k]) >= 0) k++; return k - .5; },
  charge() { for (let i = 0; i < GEANTS.length; i++) if (E.hg.s[i] && !this.w[i]) { const d = decoupePlan(GEANTS[i].id), w = this.w[i] = Moteur.oeuvre(d), K = this.echelle(i), [x, z] = LIEU.hangar.place(i); w.a = x > 0 ? -Math.PI / 2 : Math.PI / 2; w.M = M4.mul(M4.trs([x, .07, z], w.a, K), M4.trs([-d.dim[0] * PAS / 2, 0, -d.dim[2] * PAS / 2])); w.K = K; w.R = Math.hypot(d.dim[0] * PAS, d.dim[1] * HAUT, d.dim[2] * PAS) / 2 * K; w.H = d.dim[1] * HAUT * K; return true; } return false; },
  ecran(i) { const G = GEANTS[i], s = E.hg.s[i], n = this.verse_(i), t = !s ? G.nom + euros(G.prix) : s.fin ? 'fin' + Math.round(Eco.rev / 50) : Math.floor(n / this.total(i) * 200); if (this.vu[i] === t) return false; this.vu[i] = t; const nom = G.nom.replace(/^(Le|La|L') ?/, ''); if (!s) Panneaux.ecran(Panneaux.S.geant[i], euros(G.prix), nom, '#FFC90A'); else if (s.fin) Panneaux.ecran(Panneaux.S.geant[i], nom, `+${euros(Math.round(this.gain(i) * Eco.conforts()))} par seconde`, '#7CFF9B'); else Panneaux.ecran(Panneaux.S.geant[i], Math.floor(n / this.total(i) * 100) + ' %', `${nf(n)} / ${nf(this.total(i))} briques`, '#7fd4ff'); return true; },
  dedans: () => Moteur.cam.p[2] < -170,
  opaque(f) {
    if (!this.dedans()) { this.portail(f); return; } if (!this.charge() && Jeu.trame % 8 === 0) for (let i = 0; i < GEANTS.length; i++) if (this.ecran(i)) break;
    const c = Moteur.cam.p, T = Moteur.reglage.tenons; for (let i = 0; i < GEANTS.length; i++) { const w = this.w[i], [x, z] = LIEU.hangar.place(i); if (!E.hg.s[i] || !w) continue; const t = this.niveau(i), h = Math.max(1, w.H * t); if (!Frustum.sphere(f, x, w.H / 2, z, Math.max(w.R, 10))) continue; const D = Math.hypot(x - c[0], z - c[2]) - w.R * .6; if (t > 0) Moteur.traceOeuvre(w, w.M, w.a, { detail: D < T * w.K * .7 ? 1 : 0, coupe: this.coupe(i) }); if (t < 1) this.echafaud(x, z, h, (m, M) => Moteur.decor(m, M)); }
  },
  /* échafaudage qui monte avec l'œuvre */
  echafaud(x, z, h, tr) { const H = h + 2.2, U = Unites, r = 6.75; for (const a of [-1, 1]) for (const b of [-1, 1]) tr(U.poteau, M4.trs([x + a * r, .06, z + b * r], 0, [2, H / 1.04, 2])); for (let y = 2.6; y < H; y += 3.2) for (const s of [-1, 1]) { tr(U.tube, M4.trs([x, y, z + s * r], 0, [2 * r, 1.6, 1.6])); tr(U.tube, M4.trs([x + s * r, y, z], Math.PI / 2, [2 * r, 1.6, 1.6])); } tr(U.jaune, M4.trs([x, H - .2, z - r], 0, [2 * r, .09, .9])); tr(U.jaune, M4.trs([x, H - .2, z + r], 0, [2 * r, .09, .9])); },
  ombre(SP, k, f) { if (!this.dedans()) return; for (let i = 0; i < GEANTS.length; i++) { const w = this.w[i], [x, z] = LIEU.hangar.place(i); if (!w || !E.hg.s[i] || !Frustum.sphere(f, x, w.H / 2, z, w.R) || !(this.niveau(i) > 0)) continue; Moteur.ombreOeuvre(w, w.M, SP, this.coupe(i)); } },
  /* la porte, au fond de la nef */
  portail(f) { const z = Moteur.cam.p[2]; if (z > -14 || z < -94 || !Frustum.sphere(f, 6, 2, -92.5, 2.4)) return; if (!this.mp) { const g = new Geo(), Z = -92.6; g.s(MAT.acier, '#F6B90A', { ro: .35 }).boiteCh(4.55, 0, Z, 4.75, 3.5, Z + .16, .02).boiteCh(7.25, 0, Z, 7.45, 3.5, Z + .16, .02).boiteCh(4.55, 3.3, Z, 7.45, 3.5, Z + .16, .02); g.s(MAT.lisse, '#EF6A12', { ro: .3 }).boiteCh(4.76, 0, Z, 5.99, 3.3, Z + .09, .03).boiteCh(6.01, 0, Z, 7.24, 3.3, Z + .09, .03); for (let i = 0; i < 2; i++) for (let j = 0; j < 5; j++) for (const x of [5.08, 5.68, 6.32, 6.92]) if (i === 0) { g.tr(M4.trs([x, .4 + j * .62, Z + .09], 0, 1, Math.PI / 2)); g.cyl(0, 0, 0, .19, .07, 18); g.tr(null); } g.s(MAT.acier, '#30343a').tube([5.86, 1, Z + .16], [5.86, 1.7, Z + .16], .03, 8).tube([6.14, 1, Z + .16], [6.14, 1.7, Z + .16], .03, 8); this.mp = Moteur.maillage(g); const s = new Geo(); Panneaux.pose(s, Panneaux.S.hangar, [4.55, 4.05, Z + .05], [2.9, 0, 0], [0, -.42, 0], .5); this.ms = Moteur.maillage(s); } Moteur.decor(this.mp); },
  signes() { if (!this.dedans() && this.ms && Moteur.cam.p[2] < -14 && Moteur.cam.p[2] > -94) Moteur.signes(this.ms); },
  /* on passe par un court fondu : pendant le noir, les géants arrivent sur la carte graphique */
  passe(vers) { if (this.go) return; this.go = true; const v = document.getElementById('fondu'); v.classList.add('la'); Son.robot(.5); setTimeout(() => { this.va(vers); setTimeout(() => { v.classList.remove('la'); this.go = false; }, 180); }, 330); },
  va(vers) { Convoyeurs.mode && Convoyeurs.ouvre(0); if (vers) { Joueur.teleporte(0, LIEU.hangar.z1 - 2, 0); while (this.charge()); this.vu.length = 0; } else Joueur.teleporte(6, -90.6, Math.PI); },
  actions(zone, j, a, T) {
    if (zone === 'nef' && j[2] < -84) a({ ...this.porte, d: 4, prio: .6, texte: () => E.hg.ouvert ? T('Entrer dans le hangar des géants') : nbFaits() < this.SEUIL ? T(`Hangar des géants : après ${this.SEUIL} œuvres (${nbFaits()} / ${this.SEUIL})`, '') : T(`Acheter le hangar des géants : ${euros(this.PRIX)}`), fait: () => E.hg.ouvert ? this.passe(true) : this.ouvre() });
    if (zone !== 'hangar') return; a({ p: [0, 1.7, LIEU.hangar.z1], r: 2, d: 4, texte: () => T('Retourner au musée'), fait: () => this.passe(false) });
    GEANTS.forEach((G, i) => { const [x, z] = LIEU.hangar.place(i), s = x > 0 ? 1 : -1; if (Math.hypot(s * 8.2 - j[0], z + 5.4 - j[2]) > 9) return; a({ p: [s * 8.1, 1.6, z + 5.4], r: 1.3, d: 5, bruit: 0, texte: () => { const q = E.hg.s[i]; return !q ? T(`${G.nom} : lancer le chantier, ${euros(G.prix)}`) : q.fin ? T(`${G.nom} rapporte ${euros(Math.round(this.gain(i) * Eco.conforts()))} par seconde`, '') : T(`Maintenir pour verser votre stock (${nf(this.total(i) - this.verse_(i))} briques manquantes)`, 'Clic'); }, fait: () => { if (!E.hg.s[i]) this.achete(i); }, tient: dt => this.tient(i, dt) }); });
  },
};
