'use strict';
/* ------------------------------------------------------------------
   usine.js : convoyeurs, griffes, aiguilleurs, ponts, répartiteurs,
   compteurs, monte-charge du sous-sol et grue du camion
   ------------------------------------------------------------------ */
const DIRS = [[0, -1], [1, 0], [0, 1], [-1, 0]];
/* pièces : 0 tapis, 1 griffe, 2 aiguilleur, 3 pont, 4 répartiteur, 5 compteur */
const PIECES = [
  { nom: 'Tapis', p: 6, up: ['tapis', 1] }, { nom: 'Griffe', p: 0, up: ['griffe', 1] }, { nom: 'Aiguilleur', p: 150, up: ['usine', 1] },
  { nom: 'Pont', p: 60, up: ['usine', 1] }, { nom: 'Répartiteur', p: 90, up: ['usine', 2] }, { nom: 'Compteur', p: 40, up: ['usine', 2] },
];
const Convoyeurs = {
  G: new Map(), mode: 0, dir: 0, but: null, tour: 0, pTapis: 6, der: null, coul: 1,
  MODE: { 1: 0, 2: 1, 4: 2, 5: 3, 6: 4, 7: 5 }, // touche du clavier -> pièce ; 3 : enlever, 8 : zone de la grue
  cle: (x, z) => x + ',' + z, neuve: (x, z, d, t, k, g) => ({ x, z, d, t, k: k || 0, g: g ? 1 : 0, L: [], M: [], f: [], a: 0, b: 0, i: 0, nb: 0, deb: 0, tc: 0, zf: 9, v: 0, o: 0, dl: 0, dm: 1 }),
  /* sorties possibles d'une case, puis forme de chaque tapis : droit, ouvert sur un côté, ou en virage */
  sorties(c) { return c.t === 2 ? [c.d, this.cote(c)] : c.t === 4 ? [c.d, (c.d + 1) & 3, (c.d + 3) & 3] : [c.d]; },
  formes() {
    for (const c of this.G.values()) { c.r = 0; c.pont = c.t === 3 ? 1 : 0; } const va = (c, d) => { const n = this.G.get(this.cle(c.x + DIRS[d][0], c.z + DIRS[d][1])); if (!n || n.t === 1) return; if (n.t === 3) { const b = 1 << d; if (!(n.pont & b << 4)) { n.pont |= b << 4; va(n, d); } return; } const rel = (n.d - d) & 3; n.r |= rel === 0 ? 1 : rel === 1 ? 2 : rel === 3 ? 4 : 0; if (c.t === 1 && rel) n.r |= 8; };
    for (const c of this.G.values()) if (c.t !== 3) for (const d of this.sorties(c)) va(c, d);
    for (const c of this.G.values()) { if (c.t === 1 || c.t === 3) continue; const s = c.r & 7, v = c.t === 0 && !(c.r & 8) ? s === 2 ? 1 : s === 4 ? 3 : 0 : 0; if (v !== c.v) { c.v = v; for (const q of c.L) q.l = 0; } c.o = (s & 2 ? 1 : 0) | (s & 4 ? 2 : 0); for (const d of this.sorties(c)) if (d !== c.d) c.o |= ((d - c.d) & 3) === 1 ? 1 : 2; }
  },
  /* briques en route sur les tapis : elles rejoignent le stock si la page est rechargée */
  compte() { const n = {}; let t = 0; for (const c of this.G.values()) { for (const q of [...c.L, ...(c.M || [])]) { n[q.c] = (n[q.c] || 0) + 1; t++; } for (const q of c.f) { n[q] = (n[q] || 0) + 1; t++; } } return t ? n : null; },
  init() { if (!Reseau.invite && E.route) { for (const c in E.route) if (E.stock[c] >= 0 && E.route[c] > 0) E.stock[c] = Math.min(Math.max(capStock(), E.stock[c]), E.stock[c] + E.route[c]); E.route = null; } this.G.clear(); for (const [x, z, d, t, k, g] of E.tapis) this.G.set(this.cle(x, z), this.neuve(x, z, d, t, k, g)); },
  liste() { return [...this.G.values()].map(c => c.t === 2 ? [c.x, c.z, c.d, c.t, c.k, c.g] : c.t === 1 && c.k ? [c.x, c.z, c.d, 1, c.k] : [c.x, c.z, c.d, c.t]); },
  sauve() { this.tf = 0; E.tapis = this.liste(); if (Reseau.invite) Reseau.tapis(); Sauve.bientot(); },
  sol: z => z > 66 ? -5 : 0,
  puits: (x, z) => x >= 6 && x <= 9 && z >= 13 && z <= 14, nbG() { let n = 0; for (const c of this.G.values()) if (c.t === 1) n++; return n; }, prixG(n = this.nbG()) { return Math.round(180 * Math.pow(1.55, n) / 10) * 10; }, prix(t) { return t === 1 ? this.prixG() : PIECES[t].p; },
  permis: t => { const [k, n] = PIECES[t].up; return E.up[k] >= n; },
  libre(x, z) {
    const cx = x + .5, cz = z + .5; if (z > 66) { if (!E.zones.sous || z < 87 || cz > 119 || Math.abs(cx) > 19.3) return false; for (const m of Monde.murs) if (m.actif && m.y0 < -4 && m.y1 > -4.9 && cx > m.x0 - .3 && cx < m.x1 + .3 && cz > m.z0 - .3 && cz < m.z1 + .3) return false; return Monde3.tasSous.haut(cx, cz) < .4; }
    if (z < 15 || z > 65) return false; if (cx < -22.4 || cx > 22.4) { if (cz < 22 || cz > 57) return false; if (cx < 0 ? !(E.zones.palettes && cx > -53) : !(E.zones.silo && cx < 53)) return false; if (Math.abs(Math.abs(cx) - 23.3) < 1 && (cz < 34.4 || cz > 43.6)) return false; } for (const m of Monde.murs) if (m.actif && m.y0 < 1 && m.y1 > .1 && cx > m.x0 - .3 && cx < m.x1 + .3 && cz > m.z0 - .3 && cz < m.z1 + .3) return false; return Monde3.tas.haut(cx, cz) < .4;
  },
  ouvre(m) {
    if (m === undefined && !this.mode && !E.up.tapis && E.up.grue) m = 8;
    if (!E.up.tapis && m !== 8 && m !== 0) { Interface.toast('Achetez d\'abord les convoyeurs à l\'établi (300 €).', 'non'); return; }
    if (m === 8 && !E.up.grue) { Interface.toast('La grue s\'achète à l\'établi (Tab, onglet Atelier).', 'non', 4); return; }
    const t = this.MODE[m]; if (t > 1 && !this.permis(t)) { Interface.toast(`${PIECES[t].nom} : achetez « ${AMELIO.usine.niv[PIECES[t].up[1]].n} » à l'établi.`, 'non', 4); return; }
    this.mode = m === undefined ? (this.mode ? 0 : 1) : m; this.but = null; this.der = null; Interface.convoyeurs(this.mode); Son.clic(.3, 1.4);
  },
  vise(p, d) { this.but = null; if (d[1] > -.02) return; const s = p[1] < -1 ? -5 : 0, t = (p[1] - s) / -d[1]; if (t > (this.mode === 8 ? 40 : 11)) return; const x = Math.floor(p[0] + d[0] * t), z = Math.floor(p[2] + d[2] * t); if ((z > 66) !== (s < 0)) return; this.but = { x, z, s, ok: this.mode === 8 ? Grue.peut(x + .5, z + .5) : this.libre(x, z), c: this.G.get(this.cle(x, z)) }; },
  tourne() { if (this.but && this.but.c) { this.but.c.d = (this.but.c.d + 1) % 4; this.sauve(); } this.dir = (this.dir + 1) % 4; Son.clic(.4, 1.1); },
  /* aiguilleur : couleur suivante, ou sortie de l'autre côté */
  couleurs() { const L = [1, 2, 3, 4]; for (let c = 5; c < 16; c++) if (E.connues.includes(c)) L.push(c); if (E.zones.sous) L.push(16); if (E.zones.coffre) L.push(17); return L; },
  teinte(c) { const L = this.couleurs(); this.coul = L[(L.indexOf(c ? c.k : this.coul) + 1) % L.length]; if (c) { c.k = this.coul; this.sauve(); } Son.clic(.3, 1.3); Interface.convoyeurs(this.mode); },
  /* griffe : 0, toutes les couleurs utiles ; sinon, une seule */
  coulG: 0, vise1(c) { const L = [0, ...this.couleurs()]; this.coulG = L[(L.indexOf(c ? c.k : this.coulG) + 1) % L.length]; if (c) { c.k = this.coulG; c.but = null; c.kx = null; this.sauve(); } Son.clic(.3, 1.3); Interface.convoyeurs(this.mode); if (c) Interface.toast(c.k ? `Cette griffe ne prend plus que : ${COULEURS[c.k].nom.toLowerCase()}.` : 'Cette griffe prend toutes les couleurs utiles.', 'oui', 2.2); },
  touche(k) {
    const c = this.but && this.but.c; if (k === 'KeyR') this.tourne(); else if (k === 'KeyB') this.ouvre(0); else if (/^Digit[1-8]$/.test(k)) this.ouvre(+k[5]);
    else if (k === 'KeyC') { if (this.mode === 8) Grue.bascule(); else if (c && c.t === 1 || this.mode === 2) this.vise1(c && c.t === 1 ? c : null); else if (c && c.t === 2) this.teinte(c); else if (this.mode === 4) this.teinte(); } else if (k === 'KeyV') { if (c && c.t === 2) { c.g ^= 1; this.sauve(); Son.clic(.4, 1.1); } }
  },
  agit(clic, tient, I) {
    if (I.molette) { this.tourne(); I.molette = 0; } const b = this.but; if (!b) return; if (this.mode === 8) { if (clic) Grue.vise(b.x + .5, b.z + .5); return; } if (this.mode === 3 || I.droit) { if (clic || tient || I.droit) this.enleve(b.x, b.z); return; } if (!clic && !(tient && this.mode === 1)) { if (!tient) this.der = null; return; }
    const k = this.cle(b.x, b.z), t = this.MODE[this.mode]; if (this.mode === 1 && tient && this.der && this.der !== k) { const [x, z] = this.der.split(',').map(Number), dx = b.x - x, dz = b.z - z; if (Math.abs(dx) + Math.abs(dz) === 1) { const n = DIRS.findIndex(q => q[0] === dx && q[1] === dz), c = this.G.get(this.der); if (c && c.t !== 1) c.d = n; this.dir = n; } }
    const change = b.c && t > 1 && b.c.t !== t && b.c.t !== 1; // une pièce se pose aussi sur un tapis déjà là
    if (!b.c && b.ok || change) { if (!this.permis(t)) { if (clic) Interface.toast(t === 1 ? 'Achetez d\'abord une griffe à l\'établi.' : 'Cette pièce s\'achète à l\'établi.', 'non'); return; } const px = this.prix(t) - (change ? this.prix(b.c.t) : 0); if (E.argent < px) { if (clic) Eco.paie(px); return; } E.argent -= px; if (change) this.rend(b.c); this.G.set(k, this.neuve(b.x, b.z, change ? b.c.d : this.dir, t, t === 2 ? this.coul : t === 1 ? this.coulG : 0, 0)); Son.clac(.7, .8); if (t > 1) Fx.etincelle([b.x + .5, b.s + .5, b.z + .5], 8); this.sauve(); }
    else if (b.c && clic && !this.der) { if (b.c.t === 2 && this.mode === 4) this.teinte(b.c); else { b.c.d = this.dir; this.sauve(); Son.clic(.3); } } this.der = k;
  },
  rend(c) { if (Reseau.invite) return; for (const i of [...c.L, ...c.M]) Tremie.entre(i.c, 1); for (const i of c.f) Tremie.entre(i, 1); },
  enleve(x, z) { const k = this.cle(x, z), c = this.G.get(k); if (!c) return; this.rend(c); this.G.delete(k); E.argent += this.prix(c.t); Son.clic(.4, .7); this.sauve(); },
  /* une brique entre sur la case ; retourne faux si elle est pleine */
  entre(c, col, cote, form, L = c.L) { const p = cote ? .5 : this.reste;  for (const i of L) if (Math.abs(i.p - p) < .23) return false; const it = { c: col, p, f: form === undefined ? 2 : form, l: cote ? cote * .5 : 0 }; let k = L.findIndex(i => i.p < p); if (k < 0) k = L.length; L.splice(k, 0, it); return true; },
  /* une brique qui voyage dans le sens d se présente sur la case n */
  recoit(n, col, form, d) {
    if (!n || n.t === 1 || n.f.length && n.zf < 2) return false; n.zf = 0; if (n.t === 3) { const L = d & 1 ? n.M : n.L, k = d & 1 ? 'dm' : 'dl'; if (L.length && n[k] !== d || !this.entre(n, col, 0, form, L)) return false; n[k] = d; return true; }
    const rel = (n.d - d + 4) % 4; if (n.v && rel === n.v) return this.entre(n, col, 0, form); return rel !== 2 && this.entre(n, col, rel === 0 ? 0 : rel === 1 ? 1 : -1, form);
  },
  /* elle quitte la case c dans le sens d : trémie, machine, monte-charge ou case suivante */
  sort(c, col, form, d) {
    const X = c.x + DIRS[d][0], Z = c.z + DIRS[d][1]; if (this.puits(X, Z)) { Tremie.entre(col, 1); Interface.stockSale = true; if (Math.random() < .15) { Son.clic(.2, 1, [X + .5, .6, Z + .5]); if (Math.random() < .3) Fx.poussiere([X + .5, .8, Z + .2], 1, .35); } return true; }
    if (d === 2 && E.zones.silo && Decolor.bouche(X, Z)) { if (!Decolor.bon(col)) { Tremie.entre(col, 1); return true; } return !!Decolor.entre(col, 1); } if (d === 0 && Monte.bouche(X, Z)) return Monte.entre(col); return this.recoit(this.G.get(this.cle(X, Z)), col, form, d);
  },
  /* une brique versée à la main se glisse dans le premier trou, même sur une ligne déjà occupée */
  glisse(c, col) { if (c.t === 3) return this.entre(c, col, 0); const e = c.v ? .3 : .235; for (const p of c.t === 2 ? [.4, .15] : [.5, .22, .78, 0]) { if (c.L.some(q => Math.abs(q.p - p) < e)) continue; let k = c.L.findIndex(i => i.p < p); if (k < 0) k = c.L.length; c.L.splice(k, 0, { c: col, p, f: 2, l: 0 }); return true; } return false; },
  /* où verser quand on vise cette case : une griffe ou un pont passent la main au tapis suivant */
  accueille(c) { for (let i = 0; c && i < 6; i++) { if (c.t !== 1 && c.t !== 3) return c; const S = c.t === 1 ? [c.d] : [0, 1, 2, 3].filter(d => c.pont & 1 << d + 4); let n = null; for (const d of S) { n = this.G.get(this.cle(c.x + DIRS[d][0], c.z + DIRS[d][1])); if (n) break; } c = n; } return null; },
  /* le tapis visé, ou le plus proche du regard */
  proche(p, d) {
    if (!this.G.size) return null; const s = this.sol(p[2]) , h = s + .32; let b = null, bs = .95; if (d[1] < -.04) { const t = Math.min(5.6, (p[1] - h) / -d[1]), c = this.G.get(this.cle(Math.floor(p[0] + d[0] * t), Math.floor(p[2] + d[2] * t))); if (c && (p[1] - h) / -d[1] <= 5.6) return this.accueille(c); }
    const X = Math.floor(p[0]), Z = Math.floor(p[2]); for (let x = X - 5; x <= X + 5; x++) for (let z = Z - 5; z <= Z + 5; z++) { const c = this.G.get(this.cle(x, z)); if (!c || this.sol(z) !== s) continue; const v = [x + .5 - p[0], h - p[1], z + .5 - p[2]], t = V.dot(v, d); if (t < .2 || t > 5.4) continue; const e = Math.sqrt(Math.max(0, V.dot(v, v) - t * t)); if (e < bs) { bs = e; b = c; } } return this.accueille(b);
  },
  reste: 0, // ce qu'une brique a parcouru au-delà du bord : elle le garde sur la case suivante, sans à-coup
  /* place libre au-delà du bord : la dernière brique de la case suivante */
  devant(c, d) { const n = this.G.get(this.cle(c.x + DIRS[d][0], c.z + DIRS[d][1])); if (!n || n.t === 1) return 9; const M = n.t === 3 && d & 1 ? n.M : n.L, rel = (n.d - d) & 3; if (n.t !== 3 && rel && rel !== n.v) return 9; let m = 9; for (const q of M) if (q.p < m) m = q.p; return m > 1 ? 9 : 1 + m * (n.v ? .785 : 1); },
  voie(c, L, v, dt, dir) { // fait avancer une file de briques ; dir(q) : liste des sorties à essayer
    let lim = 9; for (let i = 0; i < L.length; i++) { const q = L[i]; if (!i && c.t !== 4) lim = this.devant(c, dir(q)[0]); q.l = Math.abs(q.l) <= v * dt * 1.25 ? 0 : q.l - Math.sign(q.l) * v * dt * 1.25; q.p = Math.min(q.p + v * dt * (c.v ? 1.27 : Math.abs(q.l) > .2 ? .5 : 1), lim - (c.v ? .3 : .24)); lim = q.p; if (q.p < 1) continue; let ok = false; this.reste = clamp((q.p - 1) / (c.v ? 1.27 : 1), 0, .2); for (const d of dir(q)) if (this.sort(c, q.c, q.f, d)) { ok = true; break; } this.reste = 0; if (ok) { L.splice(i--, 1); lim = 9; c.nb++; } else { q.p = 1; lim = 1; c.b = 1; } } return L.length;
  },
  maj(dt) {
    if (!this.G.size) return; if ((this.tf = (this.tf || 0) - dt) <= 0) { this.tf = .4; this.formes(); } const r = Math.max(2, val('tapis')), v = r * .26; this.tour = (this.tour + dt * v) % 1; let act = 0, pr = null, dm = 1e9;
    for (const c of this.G.values()) {
      if (c.t === 1) { this.griffe(c, dt); continue; } if (c.f.length) { c.a += dt * r; while (c.a >= 1 && c.f.length) { if (!this.glisse(c, c.f[0])) { c.a = Math.min(c.a, 1); break; } c.f.shift(); c.zf++; c.a -= 1; } }
      const d = c.d; if (c.t === 3) { act += this.voie(c, c.L, v, dt, () => [c.dl]); act += this.voie(c, c.M, v, dt, () => [c.dm]); } else if (c.t === 2) act += this.voie(c, c.L, v, dt, q => [q.c === c.k ? this.cote(c) : d]); else if (c.t === 4) { act += this.voie(c, c.L, v, dt, () => { const S = [d, (d + 1) & 3, (d + 3) & 3], i = c.i = (c.i + 1) % 3; return [S[i], S[(i + 1) % 3], S[(i + 2) % 3]]; }); } else act += this.voie(c, c.L, v, dt, () => [d]);
      if (c.t === 5) { c.tc += dt; if (c.tc > 4) { c.deb = Math.round(lerp(c.deb, c.nb / c.tc * 60, c.deb ? .6 : 1)); c.nb = c.tc = 0; } } else c.nb = 0;
      if (c.L.length) { const q = Math.hypot(c.x - Joueur.p[0], c.z - Joueur.p[2]); if (q < dm) { dm = q; pr = c; } }
    } Son.boucle('tapis', act ? .10 : 0, 1, pr ? [pr.x, this.sol(pr.z) + .3, pr.z] : null);
  },
  cote: c => (c.d + (c.g ? 3 : 1)) & 3,
  veut(c, col) { return c.k ? col === c.k && (E.stock[col] < capStock() || val('quai') > 0) : this.bonne(col); },
  bonne: c => val('quai') > 0 && !Chantier.faim() || E.stock[c] < capStock() && (!E.up.trieur || !Chantier.faim() || Chantier.utile(c) || E.stock[c] < 60),
  griffe(c, dt) { // un bras qui pioche dans le tas voisin, ou dans les caisses du hangar
    if (c.x < -23) return this.griffeCaisse(c, dt); const T = c.z > 66 ? Monde3.tasSous : Monde3.tas, v = val('griffe'); if (!v) return; c.a = Math.min(c.a + dt * v, 8); c.q = (c.q || 0) + dt * (.8 + v * .09); const cx = c.x + .5, cz = c.z + .5; if (!c.but || c.q > 1) { c.q = 0; const L = [], tout = []; T.autour(cx, cz, 3.9, k => { if (T.present(k)) { tout.push(k); if (this.veut(c, T.c[k])) L.push(k); } }); if (!L.length && !c.k && Chantier.faim()) L.push(...tout); c.but = L.length ? pick(L) : null; if (c.but) c.ang = Math.atan2(-(T.px[c.but] - cx), -(T.pz[c.but] - cz)); }
    if (!c.but) { c.a = Math.min(c.a, .9); return; } while (c.a >= 1) { const k = c.but; if (!T.present(k)) { c.but = null; break; } const b = { c: T.c[k], x: T.px[k], z: T.pz[k] }; if (!this.sort(c, b.c, T.f[k], c.d)) { c.a = Math.min(c.a, 1.2); break; } T.prend(k); c.a -= 1; const L = []; T.autour(b.x, b.z, .8, q => { if (T.present(q) && this.veut(c, T.c[q])) L.push(q); }); c.but = L.length ? pick(L) : null; if (!c.but) break; }
  },
  griffeCaisse(c, dt) {
    const v = val('griffe'); if (!v || !E.zones.palettes) return; c.a = Math.min(c.a + dt * v, 8); c.q = (c.q || 0) + dt * (.8 + v * .09); const cx = c.x + .5, cz = c.z + .5; if (c.q > 1 || !c.kx || c.kx.n <= 0) { c.q = 0; const L = Caisses.L.filter(k => k.n > 0 && Math.hypot(k.x - cx, k.z - cz) < 3 && this.veut(c, k.c)); c.kx = L.length ? L.find(k => k === c.kx) || pick(L) : null; if (c.kx) c.ang = Math.atan2(-(c.kx.x - cx), -(c.kx.z - cz)); }
    const K = c.kx; c.but = K ? 1 : null; if (!K) { c.a = Math.min(c.a, .9); return; } if (!K.o) { if (Reseau.invite) return; Caisses.frappe(K); } while (c.a >= 1 && K.n > 0) { if (!this.sort(c, K.c, 2, c.d)) { c.a = Math.min(c.a, 1.2); break; } c.a -= 1; if (!Reseau.invite && --K.n <= 0) { K.t = 100 + Math.random() * 90; Caisses.sauve(); } }
  },
  verse() { // vide le sac sur la case visée
    const c = this.caseVisee; if (!c || !nbSac()) return; if (Reseau.invite) Reseau.acte('verseTapis', c.x, c.z, Reseau.lot(E.sac)); const h = Joueur.main([.12, -.5, -.8]); let n = 0; for (let k = 1; k < NBC; k++) { for (let i = 0; i < E.sac[k]; i++) c.f.push(k); n += E.sac[k]; E.sac[k] = 0; } const y = this.sol(c.z); for (let i = 0; i < Math.min(24, n); i++) Vol.vers({ p: h, c: c.f[i], f: 2, cible: [c.x + .5, y + .35, c.z + .5], dur: .35, e0: .3, ret: i * .012, cache: true }); Son.verse(Math.min(30, n), .5, [c.x, y + .3, c.z], .4); Interface.sale(); Histoire.surDepot(n);
  },
  prepare(vr, cam) {
    const D = Moteur.reglage.tenons; for (const c of this.G.values()) {
      if (c.t === 1 || !c.L.length && !(c.M && c.M.length) && !c.f.length) continue; const y = this.sol(c.z); if (!Frustum.sphere(cam.fru, c.x + .5, y + .3, c.z + .5, 1)) continue; const pr = Math.hypot(c.x - cam.p[0], c.z - cam.p[2]) < D * 1.1;
      if (c.f.length) { const n = Math.min(18, Math.ceil(c.f.length / 3) + 2, c.f.length); for (let i = 0; i < n; i++) { const e = i < 9 ? 0 : i < 14 ? 1 : 2, a = i * 2.4 + c.x, r = [.34, .22, .1][e] * Math.sqrt((i % 5 + .6) / 5), s = Math.sin(a * .7), w = Math.cos(a * .7); vr.add(2, pr, c.x + .5 + Math.cos(a) * r, y + .47 + e * .1, c.z + .5 + Math.sin(a) * r, .92, 0, s, 0, w, c.f[i], 0); } }
      const file = (L, d, haut) => { const [dx, dz] = DIRS[d], din = c.v ? (d - c.v) & 3 : 0, [ix, iz] = DIRS[din]; for (const q of L) { let t = q.p - .5, X = dx * t - dz * q.l, Z = dz * t + dx * q.l, Y = .375, a = -d * Math.PI / 2 + q.l * Math.PI; if (c.v) { const u = clamp(q.p, 0, 1) * Math.PI / 2, co = Math.cos(u) * .5, si = Math.sin(u) * .5; X = (dx - ix) * .5 - co * dx + si * ix; Z = (dz - iz) * .5 - co * dz + si * iz; a = -d * Math.PI / 2 + (c.v === 1 ? 1 : -1) * (Math.PI / 2 - u); } if (haut) Y += .46 * Math.sin(Math.PI * clamp(q.p, 0, 1)); if (c.t === 2 && q.c === c.k && t > 0) { const [ex, ez] = DIRS[this.cote(c)]; X = ex * t; Z = ez * t; a -= (c.g ? -1 : 1) * Math.min(1, t * 4) * Math.PI / 2; } const s = Math.sin(a / 2), w = Math.cos(a / 2); vr.add(q.f === 0 ? 2 : q.f, pr, c.x + .5 + X, y + Y, c.z + .5 + Z, .92, 0, s, 0, w, q.c, 0); } };
      if (c.t === 3) { file(c.L, c.dl || 0); file(c.M, c.dm || 1, true); } else file(c.L, c.d);
    }
  },
  SEG: [0x77, 0x24, 0x5d, 0x6d, 0x2e, 0x6b, 0x7b, 0x25, 0x7f, 0x6f],
  chiffres(n, x, y, z) { // petit afficheur à segments, tourné vers le joueur
    const p = Moteur.cam.p, a = Math.atan2(p[0] - x, p[2] - z), T = String(Math.min(9999, n)), B = M4.trs([x, y, z], a), l = .125, s = .095, k = .014; Moteur.decor(Unites.blanc, M4.mul(B, M4.trs([0, 0, -.02], 0, [.62, .3, .03])), [.03, .035, .045]);
    for (let i = 0; i < T.length; i++) { const g = this.SEG[+T[i]], X = (i - (T.length - 1) / 2) * l; for (const [b, u, v, h] of [[0, 0, 1, 1], [1, -.5, .5, 0], [2, .5, .5, 0], [3, 0, 0, 1], [4, -.5, -.5, 0], [5, .5, -.5, 0], [6, 0, -1, 1]]) if (g >> b & 1) Moteur.decor(Unites.lum, M4.mul(B, M4.trs([X + u * s * .8, v * s, 0], 0, h ? [s * .62, k * 1.5, .012] : [k * 1.5, s * .82, .012])), [1.5, .85, .12]); }
  },
  pieceDe(c, tr, SP, fant) { // le dessus d'une pièce spéciale
    const x = c.x + .5, z = c.z + .5, y = this.sol(c.z), a = -c.d * Math.PI / 2, M = M4.trs([x, y, z], a), hex = i => hexRgb(COULEURS[i].hex); if (c.t === 3) { tr(Objets.pont, M4.trs([x, y, z], 0)); return; } tr(Objets.portique, M);
    if (c.t === 2) { const s = this.cote(c), b = -s * Math.PI / 2; tr(Objets.bavette, M4.trs([x, y, z], b)); if (!SP) { Moteur.decor(Unites.blanc, M4.mul(M, M4.trs([0, .93, 0], 0, [.5, .2, .26])), hex(c.k || 1)); for (const q of [-.12, .12]) Moteur.decor(Unites.blanc, M4.mul(M, M4.trs([q, 1.06, 0], 0, [.15, .06, .15])), hex(c.k || 1)); Moteur.decor(Objets.chevron, M4.mul(M4.trs([x, y, z], b), M4.trs([0, .78, -.42], 0, 1.3))); } }
    if (c.t === 4) { tr(Objets.moulinet, M4.trs([x, y + .56, z], this.tour * TAU + (c.i || 0) * 2.09)); }
    if (c.t === 5 && !SP && !fant && Math.hypot(x - Moteur.cam.p[0], z - Moteur.cam.p[2]) < 16) this.chiffres(c.deb, x, y + 1.02, z);
  },
  opaque(f, SP) {
    const tr = (m, M) => SP ? Moteur.decorOmbre(m, M, SP) : Moteur.decor(m, M), B1 = [1, 1, 1], I = [...Objets.tapisM, ...Objets.tapisV, Objets.latte].map(m => m.i); for (const i of I) i.raz();
    for (const c of this.G.values()) {
      const x = c.x + .5, z = c.z + .5, y = this.sol(c.z); if (!Frustum.sphere(f, x, y + .6, z, 1.7)) continue; const a = -c.d * Math.PI / 2;
      if (c.t === 1) { tr(Objets.griffe, M4.trs([x, y, z], a)); const k = c.q || 0, e = c.but ? Math.sin(Math.min(1, k) * Math.PI) : 0, an = c.but ? lerp(a, a + wrapPi((c.ang || 0) - a), Math.min(1, e * 1.4)) : a, A = M4.trs([x, y + .54, z], an), B = M4.mul(A, M4.trs([0, 0, 0], 0, 1, -.15 - e * .5)); tr(Objets.brasA, B); tr(Objets.brasB, M4.mul(B, M4.trs([0, 1.15, 0], 0, 1, .1 - e * .28))); if (c.k && !SP) { const K = hexRgb(COULEURS[c.k].hex); for (const s of [-1, 1]) Moteur.decor(Unites.blanc, M4.trs([x + s * .43, y + .24, z], 0, [.03, .2, .5]), K); Moteur.decor(Unites.blanc, M4.trs([x, y + .24, z + .43], 0, [.5, .2, .03]), K); Moteur.decor(Unites.blanc, M4.trs([x, y + .24, z - .43], 0, [.5, .2, .03]), K); } continue; }
      const M = M4.trs([x, y, z], c.t === 3 ? 0 : a); (c.v ? Objets.tapisV[c.v === 1 ? 0 : 1] : Objets.tapisM[c.t === 3 ? 0 : c.o]).i.add(M, B1); if (c.t) this.pieceDe(c, tr, SP); if (!SP && c.v) { const s = c.v === 1 ? 1 : -1; for (let i = 0; i < 4; i++) { const u = (i / 4 + this.tour) % 1 * Math.PI / 2; Objets.latte.i.add(M4.mul(M, M4.trs([s * (.5 - .5 * Math.sin(u)), 0, -.5 + .5 * Math.cos(u)], s * (Math.PI / 2 - u))), B1); } if (this.mode) Moteur.decor(Objets.chevron, M4.mul(M, M4.trs([s * .1, .03, -.1], s * Math.PI / 4))); } else if (!SP) { const sens = c.t === 3 && c.dl === 2 ? -1 : 1; for (let i = 0; i < 4; i++) { const q = ((i / 4 + this.tour * sens) % 1 + 1) % 1; Objets.latte.i.add(M4.mul(M, M4.trs([0, 0, .5 - q])), B1); } if (this.mode && c.t !== 3) Moteur.decor(Objets.chevron, M4.mul(M, M4.trs([0, .03, 0]))); }
    }
    for (const i of I) if (i.nb) { i.envoi(); SP ? Moteur.ombreMulti(i, SP) : Moteur.traceMulti(i); }
    if (!SP && !this.mode && this.marque && Jeu.trame - this.mt < 3) { const c = this.marque, y = this.sol(c.z) + .43, k = 1.1 + .5 * Math.sin(Jeu.temps * 6); for (const [a, b, l, p] of [[0, -.47, .96, .035], [0, .47, .96, .035], [-.47, 0, .035, .96], [.47, 0, .035, .96]]) Moteur.decor(Unites.lum, M4.trs([c.x + .5 + a, y, c.z + .5 + b], 0, [l, .03, p]), [k, k * .75, .05]); }
    if (SP || !this.mode || !this.but) return; const b = this.but; if (this.mode === 8) return Grue.fantome(b); if (this.mode === 2 && !b.c || b.c && b.c.t === 1) { const R = b.x < -23 ? 3 : 3.9; for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, X = b.x + .5 + Math.cos(a) * R, Z = b.z + .5 + Math.sin(a) * R, T = b.s ? Monde3.tasSous : Monde3.tas; Moteur.decor(Unites.lum, M4.trs([X, b.s + T.haut(X, Z) + .05, Z], -a, [.05, .05, .3]), [.25, .75, 1.3]); } }
    const t = this.MODE[this.mode], a = -(b.c ? b.c.d : this.dir) * Math.PI / 2, M = M4.trs([b.x + .5, b.s + .01, b.z + .5], a, 1.001), chg = b.c && t > 1 && b.c.t !== t && b.c.t !== 1, ok = this.mode === 3 ? !!b.c : (b.ok && !b.c || chg); Moteur.decor(Unites.lum, M4.trs([b.x + .5, b.s + .012, b.z + .5], 0, [.98, .012, .98]), this.mode === 3 ? [1, .25, .1] : ok ? [.2, .9, .35] : b.c ? [.3, .6, 1] : [1, .1, .08]);
    if (this.mode !== 3 && ok) { if (!chg) Moteur.decor(t === 1 ? Objets.griffe : Objets.tapis, M); if (t > 1) this.pieceDe({ x: b.x, z: b.z, d: chg ? b.c.d : this.dir, t, k: this.coul, g: 0 }, tr, false, true); Moteur.decor(Objets.chevron, M4.mul(M, M4.trs([0, t === 1 ? .25 : .04, 0]))); }
  },
};

/* ---------- monte-charge : du sous-sol au stock, sans porter ---------- */
const Monte = {
  x: 0, z: 87, j: 0, bouche: (x, z) => E.up.monte > 0 && z === 86 && x >= -2 && x <= 1, init() { this.m = Monde.obst(-2, -5, 84, 2, -1.2, 87); this.m.actif = E.up.monte > 0; this.v = 0; },
  entre(c) { if (Reseau.invite) return true; if (this.j < 1) return false; this.j--; this.v = 1; Tremie.entre(c, 1); Interface.stockSale = true; if (Math.random() < .25) this.monte(c); return true; },
  monte(c, r = 0) { Vol.vers({ p: [1.35, -3.4, 86.2], c, f: 2, cible: [1.35, -1, 86.2], dur: .5, ret: r, arc: 0, e0: .9, e1: .6, cache: true }); },
  maj(dt) { if (this.m) this.m.actif = E.up.monte > 0; if (!E.up.monte) return; this.j = Math.min(20, this.j + dt * val('monte')); this.v = damp(this.v, 0, 1.5, dt); },
  depose() {
    const n = nbSac(); if (!n) { Son.refus(); Interface.toast('Votre sac est vide.', 'non', 2); return; } const L = []; for (let c = 1; c < NBC; c++) if (E.sac[c]) { L.push(c); Tremie.entre(c, E.sac[c]); E.sac[c] = 0; }
    for (let i = 0; i < Math.min(30, n); i++) { const c = L[i % L.length]; Vol.vers({ p: Joueur.main([.12 + (Math.random() - .5) * .3, -.5, -.8]), c, f: 2, cible: [-.6 + (Math.random() - .5), -4.2, 86.7], dur: .45, ret: i * .014, arc: .4, e0: .3, e1: .9, cache: true }); if (i % 3 === 0) this.monte(c, .5 + i * .03); } this.v = 1; Son.verse(Math.min(36, 8 + n / 3), .6, [0, -4, 86], .4); Son.robot(.7, [0, -4, 86]); if (Reseau.invite) Reseau.verse(); Interface.sale(); Histoire.surDepot(n); Sauve.bientot();
  },
  opaque(f) { if (!E.up.monte || !E.zones.sous || !Frustum.box(f, -2.2, -5, 83.8, 2.2, -.8, 87.2)) return; Moteur.decor(Objets.monte, M4.trs([0, -5, 87])); Moteur.decor(Unites.lum, M4.trs([-1.55, -2.15, 87.03], 0, [.2, .2, .06]), this.v > .15 ? [.2, 1.2, .4] : [.9, .55, .08]); },
};

/* ---------- grue : elle déplace ce que le camion livre vers la zone choisie ---------- */
const Grue = {
  p: [0, 8.2, 40], e: 'libre', o: 0, t: 0, but: null, R: 2, QUAI: [13.7, 60.9], ch: [],
  init() { const G = E.grue; this.p = [G.x, 8.2, G.z]; this.e = 'libre'; this.o = 0; if (G.n > 0 && !Reseau.invite) { for (let i = 0; i < 40; i++) { const a = i * 2.4, r = Math.sqrt(i / 40) * 1.4; Monde3.tas.creuse(G.x + Math.cos(a) * r, G.z + Math.sin(a) * r, -G.n / 40); } G.n = 0; } this.ch = []; },
  peut: (x, z) => { if (Math.abs(x) > 19.5 || z < 24 || z > 63 || Math.hypot(x - 13.7, z - 60.9) < 5) return false; for (const c of Convoyeurs.G.values()) if (c.x > -23 && c.x < 23 && Math.hypot(c.x + .5 - x, c.z + .5 - z) < 1.7) return false; return true; },
  vise(x, z) { if (!this.peut(x, z)) { Son.refus(); Interface.toast('Pas ici : il faut de la place, loin du quai et des convoyeurs.', 'non', 3); return; } if (Reseau.invite) Reseau.acte('zoneG', x, z, E.grue.m); E.grue.x = x; E.grue.z = z; Son.clac(.8, .7); Fx.poussiere([x, .2, z], 6, 1); Interface.toast('La grue déposera les briques ici.', 'oui', 3); Sauve.bientot(); },
  bascule() { if (E.up.grue < 2) { Interface.toast('Avec la grue améliorée, elle peut aussi piocher dans la montagne entre deux camions.', '', 4); return; } E.grue.m = E.grue.m ? 0 : 1; if (Reseau.invite) Reseau.acte('zoneG', E.grue.x, E.grue.z, E.grue.m); Son.robot(E.grue.m ? 1.2 : .8); Interface.convoyeurs(8); Sauve.bientot(); },
  arrive(n) { if (E.up.grue && !Reseau.invite) E.grue.d += n; },
  hautZone() { const T = Monde3.tas, G = E.grue; let h = 0; for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) h = Math.max(h, T.haut(G.x + a * .8, G.z + b * .8, T.h)); return h; },
  choisit() { // où pincer : d'abord ce que le camion a laissé, puis le haut de la montagne
    const T = Monde3.tas, G = E.grue, hz = this.hautZone(); if (G.d > 20 && hz < 5) return [this.QUAI[0] + (Math.random() - .5) * 2.4, this.QUAI[1] + (Math.random() - .5) * 1.8, 1]; if (E.up.grue < 2 || !G.m || hz > 1.5) return null; let b = null, bh = .9; for (let i = 0; i < 50; i++) { const x = (Math.random() - .5) * 38, z = 26 + Math.random() * 36; if (Math.hypot(x - G.x, z - G.z) < 6) continue; const h = T.haut(x, z); if (h > bh) { bh = h; b = [x, z, 0]; } } return b;
  },
  maj(dt) {
    if (!E.up.grue) return; const p = this.p, G = E.grue, T = Monde3.tas; if (Reseau.invite) { const g = this.g; if (g) { for (let i = 0; i < 3; i++) p[i] = damp(p[i], g[i], 6, dt); this.o = damp(this.o, g[4], 8, dt); G.n = g[3]; } this.remplit(); return; }
    const V = [0, 4.5, 8, 14][E.up.grue], va = (x, z) => { const dx = x - p[0], dz = z - p[2], D = Math.hypot(dx, dz), k = Math.min(D, V * dt); if (D > .001) { p[0] += dx / D * k; p[2] += dz / D * k; } return D < .08; }, vy = y => { const d = y - p[1], k = Math.min(Math.abs(d), V * .8 * dt); p[1] += Math.sign(d) * k; return Math.abs(d) < .05; };
    if (this.e === 'libre') { this.o = damp(this.o, .5, 3, dt); vy(8.2); if ((this.t -= dt) > 0) return; this.t = 1; const c = this.choisit(); if (c) { this.but = c; this.e = 'va'; } }
    else if (this.e === 'va') { if (vy(8.2) & va(this.but[0], this.but[1])) { this.e = 'plonge'; Son.robot(.45, p.slice()); } }
    else if (this.e === 'plonge') { this.o = damp(this.o, 1, 6, dt); if (vy(T.haut(this.but[0], this.but[1]) + .75)) { this.e = 'prend'; this.t = .45; } }
    else if (this.e === 'prend') { this.o = damp(this.o, 0, 9, dt); if ((this.t -= dt) > 0) return; const m = this.but[2] ? Math.min(val('grue'), G.d) : val('grue'); let n = 0; for (let q = 0; q < 26 && n < m - .5; q++) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * (1 + q * .05); n += T.creuse(this.but[0] + Math.cos(a) * r, this.but[1] + Math.sin(a) * r, Math.min(m - n, Math.ceil(m / 10))); } G.n += n; if (this.but[2]) G.d = n < 8 ? 0 : Math.max(0, G.d - n); Fx.poussiere([p[0], p[1] - .5, p[2]], 6, 1.1); Son.verse(16, .4, p.slice(), .4); this.remplit(); this.e = 'leve'; }
    else if (this.e === 'leve') { if (vy(8.2)) this.e = 'porte'; if (Math.random() < dt * 5 && G.n > 20) Vol.libre([p[0] + (Math.random() - .5) * .8, p[1] - .6, p[2] + (Math.random() - .5) * .8], [0, 0, 0], 1 + Math.floor(Math.random() * 4), 2, 1.6, 1); }
    else if (this.e === 'porte') { if (va(G.x, G.z)) this.e = 'pose'; }
    else if (this.e === 'pose') { if (vy(Math.min(8, T.haut(G.x, G.z) + 2.4))) { this.e = 'lache'; this._n = G.n; Son.robot(.6, p.slice()); } }
    else if (this.e === 'lache') { this.o = damp(this.o, 1, 7, dt); const k = Math.min(G.n, Math.max(1, this._n * dt / .8)); if (k > 0) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 1.1; T.creuse(G.x + Math.cos(a) * r, G.z + Math.sin(a) * r, -k); G.n -= k; for (let i = 0; i < 3; i++) Vol.libre([p[0] + (Math.random() - .5), p[1] - .6, p[2] + (Math.random() - .5)], [(Math.random() - .5) * 1.5, -2, (Math.random() - .5) * 1.5], 1 + Math.floor(Math.random() * 4), Math.floor(Math.random() * 4), 1.1, 1); if (Math.random() < .3) { Fx.poussiere([G.x, .5, G.z], 2, 1.2); Son.verse(8, .25, [G.x, 1, G.z], .4); } this.remplit(); } if (G.n < .5) { G.n = 0; this.e = 'libre'; this.t = .3; } }
  },
  remplit() { const n = Math.min(26, Math.ceil(E.grue.n / 12)); while (this.ch.length < n) this.ch.push([(Math.random() - .5) * .95, -.55 - Math.random() * .5, (Math.random() - .5) * .95, Q4.random(), 1 + Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)]); this.ch.length = n; },
  prepare(v, cam) { if (!E.up.grue || !this.ch.length || !Frustum.sphere(cam.fru, ...this.p, 2)) return; const p = this.p, pr = V.dist(p, cam.p) < 12; for (const [x, y, z, q, c, f] of this.ch) v.add(f, pr, p[0] + x, p[1] + y, p[2] + z, 1.15, ...q, c, 0); },
  opaque(f, SP) {
    if (!E.up.grue) return; const tr = (m, M) => SP ? Moteur.decorOmbre(m, M, SP) : Moteur.decor(m, M), p = this.p, H = 9.35; if (Frustum.box(f, -22.6, 9, p[2] - .6, 22.6, 9.9, p[2] + .6)) tr(Objets.poutre, M4.trs([0, H, p[2]])); if (!SP && Frustum.box(f, -22.6, 9, 14, 22.6, 9.6, 66)) tr(Objets.rails, M4.trs([0, H, 0])); if (!Frustum.box(f, p[0] - 1.6, p[1] - 1.6, p[2] - 1.6, p[0] + 1.6, H + .5, p[2] + 1.6)) return; tr(Objets.chariotG, M4.trs([p[0], H, p[2]])); const h = H - p[1] - .2; for (const q of [-.22, .22]) tr(Unites.noir, M4.trs([p[0] + q, p[1] + .2 + h / 2, p[2]], 0, [.025, h, .025])); tr(Objets.crapaud, M4.trs(p)); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; tr(Objets.croc, M4.mul(M4.trs([p[0] + Math.sin(a) * .3, p[1], p[2] + Math.cos(a) * .3], a), M4.trs([0, 0, 0], 0, 1, -this.o * .75))); }
    if (!SP) this.cadre(E.grue.x, E.grue.z, [.9, .62, .04]);
  },
  cadre(x, z, c) { const r = this.R, l = .7; for (const a of [-1, 1]) for (const b of [-1, 1]) { Moteur.decor(Unites.lum, M4.trs([x + a * (r - l / 2), .012, z + b * r], 0, [l, .012, .09]), c); Moteur.decor(Unites.lum, M4.trs([x + a * r, .012, z + b * (r - l / 2)], 0, [.09, .012, l]), c); } },
  fantome(b) { this.cadre(b.x + .5, b.z + .5, b.ok ? [.2, 1, .35] : [1, .12, .08]); Moteur.decor(Unites.lum, M4.trs([b.x + .5, .5, b.z + .5], 0, [.05, 1, .05]), b.ok ? [.2, 1, .35] : [1, .12, .08]); },
};
