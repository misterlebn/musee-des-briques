'use strict';
/* ------------------------------------------------------------------
   chantier.js : la construction brique par brique.
   Le plateau descend dans une fosse d'une couche à l'autre, on travaille
   donc toujours à hauteur de main ; à la fin, l'œuvre remonte entière.
   ------------------------------------------------------------------ */
const Unites = { // petits maillages réutilisés partout
  fait() {
    const m = (f) => { const g = new Geo(); f(g); return Moteur.maillage(g); };
    this.larme = m(g => g.s(MAT.larme, '#aeb6bd').boite(-.5, -.5, -.5, .5, .5, .5)); this.jaune = m(g => g.s(MAT.acier, '#F6B90A', { ro: .35 }).boite(-.5, -.5, -.5, .5, .5, .5)); this.acier = m(g => g.s(MAT.acier, '#c9ced3', { met: .8, ro: .25 }).boite(-.5, -.5, -.5, .5, .5, .5)); this.noir = m(g => g.s(MAT.lisse, '#1d1e22', { ro: .45 }).boite(-.5, -.5, -.5, .5, .5, .5)); this.blanc = m(g => g.s(MAT.lisse, '#ffffff', { ro: .4 }).boiteCh(-.5, -.5, -.5, .5, .5, .5, .02)); this.lum = m(g => g.s(MAT.lisse, '#ffffff', { lum: 2.4 }).boite(-.5, -.5, -.5, .5, .5, .5));
    this.tube = m(g => g.s(MAT.acier, '#D8121C', { ro: .3 }).tube([-.5, 0, 0], [.5, 0, 0], .028, 8, .028, true)); this.poteau = m(g => g.s(MAT.acier, '#D8121C', { ro: .3 }).tube([0, 0, 0], [0, 1.04, 0], .03, 8, .03, true)); this.piston = m(g => g.s(MAT.acier, '#c9ced3', { met: .9, ro: .15 }).cyl(0, -1, 0, .3, 0, 20)); this.disque = m(g => g.s(MAT.larme, '#8f98a0').cyl(0, -.14, 0, 1, 0, 48).s(MAT.acier, '#c89b3c', { met: .8, ro: .25 }).tour(0, 0, 0, [[1, -.14], [1.012, -.07], [1, .004], [.97, .006]], 48)); this.projo = m(g => { g.s(MAT.acier, '#30343a').cyl(0, 0, 0, .05, .92, 10).cyl(0, 0, 0, .2, .04, 18).tour(0, .92, 0, [[.05, 0], [.22, .1], [.22, .14], [.001, .14]], 20); g.s(MAT.lisse, '#8fd0ff', { lum: 2 }).tour(0, 1.065, 0, [[.19, 0], [.001, 0]], 18); });
  },
};
class Site {
  constructor(o) { Object.assign(this, { x: 0, z: 0, rmax: 4.1, rond: false, fond: -7.4 }, o); this.r = this.rc = o.rond ? o.rmax : 1.6; this.yP = this.yC = .3; this.etat = 'vide'; this.vol = 0; this.rythme = 0; this.dern = -9; this.vk = -1; this.rot = 0; this.att = 0; }
  get plan() { return this.S().plan; }
  S() { return this.hall ? (E.chantierHall || (E.chantierHall = { plan: null, fait: [] })) : E.chantier; }
  /* prépare un plan (ou reprend un chantier sauvegardé) */
  charge(id, reprise) {
    this.vide(); const S = this.S(), d = decoupePlan(id); if (!d) { S.plan = null; return false; } if (!reprise) { S.plan = id; S.c = 0; S.fait = []; } this.d = d; this.gl = Moteur.chantier(d); this.couche = clamp(S.c || 0, 0, d.couches.length - 1); this.pose = new Uint8Array(d.n); this.lance = new Uint8Array(d.n);
    const a = this.gl.deb[this.couche]; for (let i = 0; i < a; i++) this.pose[i] = this.lance[i] = 1; for (const k of S.fait || []) if (a + k < this.gl.deb[this.couche + 1]) this.pose[a + k] = this.lance[a + k] = 1; for (let i = 0; i < d.n; i++) if (this.pose[i]) { this.gl.bd[i * 8 + 7] = 0; for (let k = this.gl.tpos[i]; k < this.gl.tpos[i + 1]; k++) this.gl.td[k * 8 + 7] = 0; } Moteur.envoiChantier(this.gl);
    this.reste = d.n - this.pose.reduce((s, v) => s + v, 0); this.compte(); if (!this.rond) this.rc = clamp(Math.max(d.dim[0], d.dim[2]) * PAS / 2 + .5, .95, this.rmax); this.etat = 'construit'; this.holo = Moteur.oeuvre(d); this.vise1(-1); this.cible(); if (this.reste === 0) this.etat = 'pret'; return true;
  }
  vide() { if (this.gl) Moteur.libereChantier(this.gl); if (this.holo) Moteur.libereOeuvre(this.holo); this.gl = this.holo = this.d = null; this.vk = -1; this.etat = 'vide'; this.yC = .1; this.vol = 0; }
  compte() { const p = this.parCoul = new Array(NBC).fill(0), q = this.parCouche = new Array(NBC).fill(0), B = this.d.briques; for (let i = 0; i < this.d.n; i++) if (!this.lance[i]) { p[B[i * 6 + 5]]++; if (i < this.gl.deb[this.couche + 1]) q[B[i * 6 + 5]]++; } }
  cible() { this.yC = this.etat === 'construit' ? Math.max(this.fond + .4, Math.min(.78, 1.1 - this.couche * HAUT)) : this.etat === 'revele' || this.etat === 'pret' ? (this.rond ? .02 : .3) : this.etat === 'descend' ? Math.max(this.fond, -(this.d ? this.d.dim[1] * HAUT : 2) - .6) : .1; }
  origine() { return [this.x - this.d.dim[0] * PAS / 2, this.yP, this.z - this.d.dim[2] * PAS / 2]; }
  centre(i) { const B = this.d.briques, o = this.origine(), j = i * 6; return [o[0] + (B[j] + B[j + 3] / 2) * PAS, o[1] + (B[j + 1] + .5) * HAUT, o[2] + (B[j + 2] + B[j + 4] / 2) * PAS]; }
  /* brique manquante la plus proche du viseur ; c : couleur imposée ou 0 */
  cherche(p, d, c, stock) {
    if (this.etat !== 'construit' || !this.gl) return -1; const B = this.d.briques, o = this.origine(), a = this.gl.deb[this.couche], b = this.gl.deb[this.couche + 1]; let best = 1e9, bi = -1; for (let i = a; i < b; i++) { if (this.lance[i]) continue; const j = i * 6, k = B[j + 5]; if (c && k !== c) continue; if (stock && E.stock[k] < 1) continue; const hx = B[j + 3] * PAS / 2, hz = B[j + 4] * PAS / 2, v = [o[0] + B[j] * PAS + hx - p[0], o[1] + (B[j + 1] + .5) * HAUT - p[1], o[2] + B[j + 2] * PAS + hz - p[2]], t = V.dot(v, d); if (t < .1) continue; const q = [p[0] + d[0] * t - p[0] - v[0], d[1] * t - v[1], d[2] * t - v[2]]; const ex = Math.max(0, Math.abs(q[0]) - hx * .8), ez = Math.max(0, Math.abs(q[2]) - hz * .8), ey = Math.max(0, Math.abs(q[1]) - .05); const s = (ex * ex + ey * ey + ez * ez) / (t * t) + t * 1e-6 + (q[0] * q[0] + q[2] * q[2]) * 1e-4 / (t * t); if (s < best) { best = s; bi = i; } } this.ecart = Math.sqrt(best); return bi;
  }
  vise1(i) { if (i === this.vk) return; if (this.vk >= 0 && this.gl && !this.lance[this.vk]) Moteur.etatBrique(this.gl, this.vk, -1); this.vk = i; if (i >= 0) Moteur.etatBrique(this.gl, i, -2); }
  /* envoie la brique i vers sa place. src : 'clic', 'main', 'robot' */
  envoie(i, src, dep) {
    const gl = this.gl, B = this.d.briques, j = i * 6, c = B[j + 5]; if (this.lance[i]) return false; if (E.stock[c] < 1) return false; const fin = this.reste - this.vol === 1; if (fin && src !== 'clic' && src !== 'ami' && !(src === 'robot' && !this.hall && E.rob.archi > 1 && E.auto.archi)) { this.attend = true; return false; } if (this.vk === i) this.vk = -1; this.lance[i] = 1; this.vol++; E.stock[c]--; this.parCoul[c]--; this.parCouche[c]--; Moteur.etatBrique(this.gl, i, -3);
    if (Reseau.invite) Reseau.brique(this, i); const t = E.t, k = t - this.dern < 1.1 ? 1 : 0; if (src !== 'robot' && src !== 'ami') { this.rythme = k ? Math.min(90, this.rythme + 1) : Math.max(0, this.rythme * .3); this.dern = t; } const r = Math.max(1, val('pose')), forme = B[j + 3] * B[j + 4] >= 8 ? 0 : B[j + 3] * B[j + 4] >= 6 ? 1 : B[j + 3] * B[j + 4] >= 4 ? 2 : B[j + 3] * B[j + 4] >= 2 ? 3 : 4; const lg = B[j + 4] >= B[j + 3];
    if (fin) { this.derniere = true; if (!Reseau.actif) Jeu.ralenti = 1.5; Son.note(523, .12, 1.6); }
    Vol.vers({ p: dep, q: Q4.random(), q1: lg ? [0, 0, 0, 1] : Q4.axis([0, 1, 0], Math.PI / 2), c, f: forme, cible: () => this.gl === gl ? this.centre(i) : dep, dur: fin ? .75 : src === 'robot' ? .55 : clamp(.30 - r * .003, .13, .3), arc: fin ? 1 : src === 'robot' ? 1.2 : .28, vite: src !== 'robot', e0: fin ? 1.2 : .75, lum: fin ? 1 : 0, fin: () => { if (this.gl === gl) this.arrive(i, src); } }); return true;
  }
  rate(c, i, dep) { // mauvaise couleur : la brique rebondit, sans pénalité
    const t = this.centre(i); Vol.vers({ p: dep, c, f: 2, cible: t, dur: .2, arc: .15, e0: .7, fin: () => { Son.toc(); Vol.libre([t[0], t[1] + .1, t[2]], [(Math.random() - .5) * 2, 3, (Math.random() - .5) * 2], c, 2, 1.1); } }); this.rythme = 0;
  }
  arrive(i, src) {
    if (!this.gl || this.pose[i]) return; this.pose[i] = 1; this.vol--; this.reste--; E.poses++; if (src !== 'robot' || Math.random() < .2) Fx.eclat(this.centre(i), this.d.briques[i * 6 + 5]); Moteur.etatBrique(this.gl, i, 0, Jeu.temps); const S = this.S(), loin = src === 'robot' || src === 'ami', k = loin ? 1 : Math.pow(2, Math.min(24, Math.floor(this.rythme / 3.5)) * .7 / 12), c = this.centre(i); Son.clac(k * (.96 + Math.random() * .08), loin ? .5 : .95, loin ? c : null); if (src === 'clic' || Math.random() < .3) Jeu.eclat(c, 3);
    if (Reseau.invite) return; S.fait.push(i - this.gl.deb[this.couche]); if (this.reste === 0) return this.termine(); let q = 0; for (let j = this.gl.deb[this.couche]; j < this.gl.deb[this.couche + 1]; j++) if (!this.pose[j]) { q = 1; break; }
    if (!q) { this.couche++; S.c = this.couche; S.fait = []; this.cible(); if (val('pose') < 20 || this.couche % 4 === 0) Son.couche(this.couche); this.compte(); Interface.sale(); }
  }
  termine() {
    this.etat = 'revele'; this.derniere = false; this.cible(); this.rot = 0; this.tr = 0; const id = this.d.id, n = this.d.n, neuve = !E.faits[id]; E.faits[id] = (E.faits[id] || 0) + 1; if (neuve) E.renom += Math.round(4 + n / 9); Son.fanfare(n > 600); setTimeout(() => Son.applaudit(1.6, .35), 500); this.confettis(); Interface.grand((PLAN[id] ? PLAN[id].nom : E.creations[id].nom), neuve ? `Terminé ! ${nf(n)} briques posées` : `${nf(n)} briques, et un exemplaire de plus`); Histoire.surFin(id, neuve); Interface.sale(); Sauve.bientot();
  }
  confettis() { Jeu.flash(.55); const c = [this.x, this.yP + this.d.dim[1] * HAUT, this.z]; for (let i = 0; i < 110; i++) Vol.libre([c[0] + (Math.random() - .5), c[1] + .4, c[2] + (Math.random() - .5)], [(Math.random() - .5) * 7, 4 + Math.random() * 5, (Math.random() - .5) * 7], 1 + Math.floor(Math.random() * 9), 4, 4.5 + Math.random() * 2, .55, { leger: true }); }
  /* le joueur valide : l'œuvre part au musée ou chez un client */
  expedie() { if (this.etat !== 'pret') return; if (Reseau.invite) return Reseau.acte('expedie', this.hall ? 1 : 0); this.etat = 'descend'; this.cible(); Son.robot(.7); }
  maj(dt) {
    this.r = damp(this.r, this.rc, 5, dt); const v = this.etat === 'construit' ? 6 : 2.1, y = this.yP; if (this.rond && this.etat !== 'construit') this.yP += clamp(this.yC - this.yP, -dt * 2.4, dt * 1.15); else this.yP = damp(this.yP, this.yC, v, dt); const vit = Math.abs(this.yP - y) / Math.max(dt, 1e-3); this.bruit = vit > .12 && this.etat !== 'construit' ? .3 : 0;
    if (this.etat === 'revele') { this.tr += dt; this.rot += dt * Math.min(.5, this.tr * .2) * (this.rond ? 0 : 1); if (Math.abs(this.yP - this.yC) < .03 && this.tr > 1.4 && !Reseau.invite) { this.etat = 'pret'; Histoire.surPret(this); } } else if (this.etat === 'pret') { if (!this.rond) this.rot += dt * .5; }
    else if (this.etat === 'descend' && Math.abs(this.yP - this.yC) < .06 && !Reseau.invite) { const S = this.S(), id = this.d.id, cl = S.client; this.vide(); S.plan = null; S.fait = []; S.client = null; if (cl !== undefined && cl !== null) Commandes.livreOeuvre(cl, id); else Musee.recoit(id); this.rc = this.rond ? this.rmax : 1.6; Interface.sale(); Sauve.bientot(); }
    if (E.t - this.dern > 1.4) this.rythme = Math.max(0, this.rythme - dt * 40);
  }
  M(rot = 0) { const d = this.d.dim, c = [this.x, this.yP, this.z]; return rot ? M4.mul(M4.trs(c, rot), M4.trs([-d[0] * PAS / 2, 0, -d[2] * PAS / 2])) : M4.trs(this.origine()); }
  /* ---------- dessin ---------- */
  structure(tr) { // plateau, trappes et garde-corps ; tr(mesh, matrice)
    const U = Unites, { x, z, r, yP } = this, b = (m, x0, y0, z0, x1, y1, z1) => tr(m, M4.trs([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], 0, [Math.max(.001, x1 - x0), Math.max(.001, y1 - y0), Math.max(.001, z1 - z0)]));
    if (this.rond) { tr(U.disque, M4.trs([x, yP, z], 0, [r - .05, 1, r - .05])); tr(U.piston, M4.trs([x, yP - .1, z], 0, [3, -this.fond + 1 + yP, 3])); return; }
    const p = r - .05; b(U.larme, x - p, yP - .12, z - p, x + p, yP, z + p); b(U.jaune, x - p, yP - .16, z - p, x + p, yP - .12, z + p); tr(U.piston, M4.trs([x, yP - .16, z], 0, [1, Math.max(.1, yP - this.fond), 1])); const R = this.rmax; if (R - r > .02) { b(U.larme, x - R, -.07, z - R, x + R, .004, z - r); b(U.larme, x - R, -.07, z + r, x + R, .004, z + R); b(U.larme, x - R, -.07, z - r, x - r, .004, z + r); b(U.larme, x + r, -.07, z - r, x + R, .004, z + r); } const q = r + .1; b(U.jaune, x - q, .003, z - q, x + q, .012, z - r); b(U.jaune, x - q, .003, z + r, x + q, .012, z + q); b(U.jaune, x - q, .003, z - r, x - r, .012, z + r); b(U.jaune, x + r, .003, z - r, x + q, .012, z + r);
    const g = r + .32; for (const y of [.55, 1.02]) for (const s of [-1, 1]) { tr(U.tube, M4.trs([x, y, z + s * g], 0, [2 * g, 1, 1])); tr(U.tube, M4.trs([x + s * g, y, z], Math.PI / 2, [2 * g, 1, 1])); } const n = Math.max(1, Math.round(g)); for (let i = 0; i <= n; i++) { const t = -g + 2 * g * i / n; for (const s of [-1, 1]) { tr(U.poteau, M4.trs([x + t, 0, z + s * g])); if (i && i < n) tr(U.poteau, M4.trs([x + s * g, 0, z + t])); } } tr(U.projo, M4.trs([x - g - .45, 0, z + g + .1]));
  }
  proche() { const c = Moteur.cam.p, d = Math.hypot(c[0] - this.x, c[2] - this.z); return d < 26 && Moteur.cam.fru && Frustum.box(Moteur.cam.fru, this.x - this.rmax - 1.4, this.fond, this.z - this.rmax - 1.4, this.x + this.rmax + 1.4, 9, this.z + this.rmax + 1.4); }
  opaque() { this.structure((m, M) => Moteur.decor(m, M)); if (!this.gl) return; const det = Moteur.reglage.tenons + 6; if (this.etat === 'construit') Moteur.traceChantier(this.gl, this.M(), this.couche, { temps: Jeu.temps, loin: Math.hypot(Moteur.cam.p[0] - this.x, Moteur.cam.p[2] - this.z) > det }); else { Moteur.traceOeuvre(this.holo, this.M(this.rot), this.rot, { detail: 2 }); if (this.holo.n > this.holo.no) Jeu.verres.push([this.holo, this.M(this.rot), this.rot, { detail: 2 }]); } }
  ombre(SP) { this.structure((m, M) => Moteur.decorOmbre(m, M, SP)); if (!this.gl) return; if (this.etat === 'construit') Moteur.ombreChantier(this.gl, this.M(), this.couche, SP); else Moteur.ombreOeuvre(this.holo, this.M(this.rot), SP); }
  transparent() {
    if (!this.gl) return; if (this.etat === 'construit') { Moteur.traceChantier(this.gl, this.M(), this.couche, { fantome: true, alpha: .42, eclat: .55 + .3 * Math.sin(Jeu.temps * 3.2), temps: Jeu.temps }); const w = this.holo, L = w.l, s = .8 / Math.max(L[0], L[1], L[2]), a = Jeu.temps * .7, g = this.rond ? this.rmax + 1.4 : this.r + .32; const c = this.rond ? [this.x - 9.6, 1.12, this.z + 9.6] : [this.x - g - .45, 1.12, this.z + g + .1]; Moteur.traceOeuvre(w, M4.mul(M4.trs(c, a, s), M4.trs([-L[0] / 2, 0, -L[2] / 2])), a, { fantome: true, alpha: .8, eclat: .7, detail: 0 }); }
  }
}
const Chantier = {
  sites: [], atelier: null, hall: null,
  init() { this.atelier = new Site({ x: 0, z: 0, rmax: LIEU.fosse.r, fond: LIEU.fosse.fond }); this.hall = new Site({ x: 0, z: (LIEU.hall.z0 + LIEU.hall.z1) / 2, rmax: LIEU.fosseHall.r, fond: LIEU.fosseHall.fond, rond: true, hall: true }); this.sites = [this.atelier, this.hall]; if (E.chantier.plan) this.atelier.charge(E.chantier.plan, true); if (E.hall && E.chantierHall && E.chantierHall.plan) this.hall.charge(E.chantierHall.plan, true); },
  /* le site le plus proche du joueur, s'il est à portée */
  pres(p, m = 3.4) { for (const s of this.sites) { if (s.hall && !E.hall) continue; const d = s.rond ? Math.hypot(p[0] - s.x, p[2] - s.z) - s.r : Math.max(Math.abs(p[0] - s.x), Math.abs(p[2] - s.z)) - s.r; if (d < m) return s; } return null; },
  /* briques demandées par les chantiers et les colis acceptés */
  demande() { const b = new Array(NBC).fill(0); for (const s of this.sites) if (s.d && s.etat === 'construit') for (let c = 1; c < NBC; c++) b[c] += s.parCoul[c]; for (const o of E.commandes) if (o.prise && o.type === 'vrac') for (const [c, n] of o.lot) b[c] += n; return b; },
  /* ce qui manque, au-delà du stock */
  besoins() { const b = this.demande(); for (let c = 1; c < NBC; c++) b[c] = Math.max(0, b[c] - E.stock[c]); return b; },
  /* même chose en remontant les recettes jusqu'aux couleurs de la montagne : un noir demande du marron, donc du vert... */
  besoinsBase() { const n = this.demande(), r = new Array(NBC).fill(0); for (let c = NBC - 1; c > 0; c--) { const m = COULEURS[c].mix, q = r[c] = Math.max(0, n[c] - E.stock[c] - (m ? Peinture.enCours(c) : 0)); if (m && q > 0) { n[4] += q; for (const k of m) n[k] += Math.max(0, Math.ceil((q - E.pigment[k]) / 5)); } } return r; },
  _maj() { if (this._t !== Jeu.trame) { this._t = Jeu.trame; if (!this._u || Jeu.trame % 20 === 0) { this._u = this.besoinsBase(); this._f = this._u[1] + this._u[2] + this._u[3] + this._u[4]; } } }, utile(c) { this._maj(); return this._u[c] > 0; },
  /* il manque des briques : les machines creusent alors dans n'importe quelle couleur pour en faire remonter d'autres */
  faim() { this._maj(); return this._f > 0; },
  choisit(id, client = null) { if (Reseau.invite) return Reseau.acte('choisit', id); const s = PLAN[id] && PLAN[id].final ? this.hall : this.atelier, S = s.S(); if (s === this.atelier && Editeur.actif) { Interface.toast('Terminez ou abandonnez d\'abord la création libre qui est sur le plateau.', 'non'); return false; } if (s.d && s.etat === 'construit') { const B = s.d.briques; for (let i = 0; i < s.d.n; i++) if (s.lance[i]) E.stock[B[i * 6 + 5]]++; if (S.client !== null && S.client !== undefined) Commandes.libere(S.client); } else if (s.etat !== 'vide' && s.d) { Interface.toast('Terminez d\'abord l\'œuvre qui est sur le plateau.', 'non'); return false; } S.client = client; s.charge(id); S.client = client; Son.papier(); Interface.sale(); Sauve.bientot(); return true; },
};
