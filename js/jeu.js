'use strict';
/* ------------------------------------------------------------------
   jeu.js : chargement, écran titre en briques, boucle de jeu, rendu
   ------------------------------------------------------------------ */

/* ---------- briques visibles dans les tubes de stock ---------- */
const Tubes = {
  v: null, k: '', lab: [], pig: [], i: 0, T: 0,
  prepare(cam) {
    if (!this.v) this.v = new Moteur.Vrac(); const D = Moteur.reglage.tenons, c = capStock(), n = [], pr = []; for (let i = 1; i < NBC; i++) { const t = Monde.TUBES(i); n[i] = E.stock[i] > 0 ? Math.max(1, Math.round(63 * Math.pow(Math.min(1, E.stock[i] / c), .62))) : 0; pr[i] = Math.hypot(t.x - cam.p[0], t.z - cam.p[2]) < D * .8 ? 1 : 0; }
    const k = n.join() + pr.join(''); if (k === this.k) return; this.k = k; const v = this.v; v.raz(); for (let i = 1; i < NBC; i++) { const t = Monde.TUBES(i), r = rng(i * 97); for (let j = 0; j < n[i]; j++) { const a = j * 2.094 + Math.floor(j / 3) * .7 + r() * .3, y = .62 + Math.floor(j / 3) * .132 + r() * .012, q = Q4.mul(Q4.axis([0, 1, 0], r() * TAU), Q4.axis([1, 0, 0], (r() - .5) * .5)); v.add(2, !!pr[i], t.x + Math.cos(a) * .175, y, t.z + Math.sin(a) * .175, 1, ...q, i, 0); } } v.envoi();
  },
  etiquettes() { // une étiquette remise à jour par image, au plus
    for (let q = 0; q < NBC - 1; q++) { this.i = this.i % (NBC - 1) + 1; const i = this.i, s = Math.floor(E.stock[i]); if (this.lab[i] !== s) { this.lab[i] = s; Panneaux.etiquetteTube(i, s); return; } if (i < 16 && this.pig[i] !== E.pigment[i]) { this.pig[i] = E.pigment[i]; Panneaux.pigment(i, Math.max(0, E.pigment[i])); return; } }
  },
};

/* ---------- le titre, posé brique par brique devant la montagne ---------- */
const Titre = {
  L: [], t: 0, on: true,
  fait() {
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = 420; c.height = 120; const C = [1, 2, 3, 6, 5, 7, 8, 9];
    const ligne = (t, haut, dec) => { // une brique par pixel, 1,2 fois plus large pour garder les proportions
      const corps = haut / .73, M = [new Modele()], P = []; let m = M[0], ox = 0; x.font = `${corps}px Anton`; let w = 0, e = 1.2; const large = () => { w = 0; for (const ch of t) w += x.measureText(ch).width * e + (ch === ' ' ? -1 : 1.2); }; large(); if (w > 146) { e *= 146 / w; large(); } /* si la police de secours est plus large, on resserre */ ox = Math.round(-w / 4); let X = -w / 2, j = dec, moitie = false; for (const ch of t) { const l = x.measureText(ch).width * e; if (!moitie && X + l / 2 > 0) { moitie = true; const d = decoupe(m, { plein: 1 }); P.push([d, ox + d.orig[0]]); m = new Modele(); ox = -ox; } if (ch !== ' ') { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 420, 120); x.setTransform(e, 0, 0, 1, 10, 100); x.fillText(ch, 0, 0); const d = x.getImageData(0, 0, 90, 118).data, k = C[j++ % C.length]; for (let b = 0; b < 118; b++) for (let a = 0; a < 90; a++) if (d[(b * 90 + a) * 4 + 3] > 118) for (let z = -1; z < 2; z++) m.put(Math.round(X) + a - 10 - ox, 99 - b, z, k); } X += l + (ch === ' ' ? -1 : 1.2); } const d = decoupe(m, { plein: 1 }); P.push([d, ox + d.orig[0]]); return P;
    };
    const a = ligne('LE MUSÉE DES', 15, 0), b = ligne('BRIQUES', 27, 4); this.L = [...b.map(q => [...q, 0]), ...a.map(q => [...q, b[0][0].dim[1] * HAUT + .24])].map(([d, ox, y]) => { const w = Moteur.oeuvre(d, { vide: true }); return { d, w, y, n: 0, M: M4.mul(M4.trs([0, y, 25.4], Math.PI), M4.trs([ox * PAS, 0, -d.dim[2] * PAS / 2])) }; });
  },
  maj(dt) { if (!this.on) return; this.t += dt; for (const l of this.L) { const b = l.d.n, k = clamp((this.t - .5 - (l.y ? 1.1 : 0)) / 1.7, 0, 1), n = Math.floor(b * k); if (n === l.n) continue; const w = l.w; for (let i = l.n; i < n; i++) { const o = w.rang[i] * 8; w.bd[o + 6] = Jeu.temps; w.bd[o + 7] = 0; } const B = l.d.briques, h = n < b ? B[Math.max(0, n - 1) * 6 + 1] : 1e9; for (let i = 0; i < w.nt; i++) { const o = i * 8; if (w.td[o + 7] < 0 && w.td[o + 1] < h) { w.td[o + 7] = 0; w.td[o + 6] = Jeu.temps; } } l.n = n; w.sale = true; Moteur.majOeuvre(w); } },
  opaque() { if (this.on) for (const l of this.L) Moteur.traceOeuvre(l.w, l.M, Math.PI, { detail: 2, temps: Jeu.temps }); }, ombre(SP) { if (this.on) for (const l of this.L) Moteur.ombreOeuvre(l.w, l.M, SP); },
  /* au départ, tout s'effondre dans l'entrepôt */
  ecroule() { if (!this.on) return; this.on = false; let q = 0; for (const l of this.L) { const B = l.d.briques; for (let i = 0; i < l.d.n; i++) { if (q > 1100 || (l.d.n > 700 && i % 2)) continue; q++; const j = i * 6, p = M4.point(l.M, [(B[j] + B[j + 3] / 2) * PAS, (B[j + 1] + .5) * HAUT, (B[j + 2] + B[j + 4] / 2) * PAS]), s = B[j + 3] * B[j + 4]; Vol.libre(p, [(Math.random() - .5) * 3, Math.random() * 2.2, -Math.random() * 4.6 + .8], B[j + 5], s >= 8 ? 0 : s >= 6 ? 1 : s >= 4 ? 2 : s >= 2 ? 3 : 4, 3.2 + Math.random() * 2.4, 1, { bruit: i % 9 === 0 }); } } for (const l of this.L) Moteur.libereOeuvre(l.w); this.L = []; Son.ecroule([0, 1, 24]); },
};

const Jeu = {
  commence: false, pause: false, scene: false, pret: false, temps: 0, trame: 0, ralenti: 0, secousse: 0, verres: [], vrac: null, mainVrac: null, et: [], porteH: 0, q: { n: 0, s: 0, h: 0, i: 6, max: 8, t: 0 }, fps: 60,
  eclat(p, n) { for (let i = 0; i < n && this.et.length < 220; i++) this.et.push({ p: p.slice(), v: [(Math.random() - .5) * 1.7, .5 + Math.random() * 1.5, (Math.random() - .5) * 1.7], t: 0, d: .3 + Math.random() * .3 }); },
  flash(v) { const f = Moteur.eq.flash; f[0] = 1; f[1] = .97; f[2] = .9; f[3] = Math.max(f[3], v); }, surAchat(k) { if (k === 'stock' || k === 'peinture') Tubes.k = ''; if (k === 'tapis') setTimeout(() => Interface.toast('Touche B : tracez un chemin de convoyeurs jusqu\'à la trémie jaune.', '', 7), 2500); Interface.sale(); },

  /* ---------- touches ---------- */
  touche(k) {
    if (!this.commence) return; if (this.scene) { if (Histoire.film && ['Escape', 'Space', 'Enter'].includes(k)) Histoire.film.passe = true; return; } if (Interface.photo) { if (k === 'KeyP' || k === 'Escape' || k === 'Tab') Interface.modePhoto(false); return; } const o = Interface.ouvert;
    if (Interface.voile) { const m = /^(?:Digit|Numpad)(\d)$/.exec(k); if (k === 'Escape') { if (this.pause) this.metPause(false); else if (!document.querySelector('.papier')) Interface.ferme1(); } else if (m && Interface.tape && document.getElementById('code')) Interface.tape(m[1]); return; }
    if (k === 'Tab') { o === 'tab' ? Interface.fermer(true) : Interface.tablette(); return; } if (k === 'Escape') { if (o === 'tab') Interface.fermer(true); else if (Convoyeurs.mode) Convoyeurs.ouvre(0); else this.metPause(true); return; } if (o) return;
    if (k === 'KeyH' && !Editeur.actif) { Guide.touche(); return; } if (Convoyeurs.mode) return Convoyeurs.touche(k); if (Editeur.actif && Editeur.touche(k)) return;
    if (k === 'KeyE') { const c = Joueur.cible; if (c) { c.fait('E'); Joueur.recul = 1; } } else if (k === 'KeyB') Convoyeurs.ouvre(); else if (k === 'KeyP') Interface.modePhoto(true); else if (k === 'KeyF') this.filtre(); else if (/^Digit[1-9]$/.test(k)) { const c = (Interface.liste || [])[+k[5] - 1]; if (c) Interface.choix(c); }
  },
  filtre() { if (!val('filtre')) return Interface.toast('Le filtre à couleurs s\'achète à l\'établi.', '', 3); E.filtre = !E.filtre; Son.clic(.4, E.filtre ? 1.3 : .9); Interface.toast(E.filtre ? 'Filtre activé : seulement les couleurs utiles au plan.' : 'Filtre coupé : vous ramassez toutes les couleurs.', 'oui', 2.5); Interface.sale(); },
  metPause(on) { if (on === this.pause || (on && (Interface.ouvert || this.scene || !this.commence))) return; this.pause = on; Interface.pauseMenu(on); if (on) Sauve.ecrit(false); else Entree.capture(); },
  prendPhoto() { const w = 1200, h = 800; Moteur.eq.flash[3] = 0; this.prepare(0); const c = Moteur.photo(Scene, this.temps, w, h); this.flash(.9); Son.photo(); Interface.modePhoto(false); Interface.montrePhoto(c); },

  /* ---------- une image ---------- */
  tic(brut, dessine = true) {
    this.trame++; const lent = this.ralenti > 0 ? .3 : 1; this.ralenti = Math.max(0, this.ralenti - brut); const gel = this.pause && !Reseau.actif, dt = gel ? 0 : Math.min(.05, brut) * lent, C = Moteur.cam; this.temps += Math.min(.05, brut) * lent; const f = Moteur.eq.flash; f[3] = f[3] < .01 ? 0 : damp(f[3], 0, 5, brut);
    if (!this.commence) this.accueil(brut); else {
      if (!gel) E.t += dt; Joueur.maj(dt); if (this.intro > 0) { this.intro = Math.max(0, this.intro - brut / 1.5); const k = easeInOut(1 - this.intro), a = this.dep; C.p = V.lerp(a.p, C.p, k); C.yaw = a.yaw + wrapPi(C.yaw - a.yaw) * k; C.pitch = lerp(a.pitch, C.pitch, k); C.fov = lerp(a.fov, C.fov, k); }
      if (this.secousse > 0 && !this.scene) { this.secousse = Math.max(0, this.secousse - brut * 1.8); const s = this.secousse * this.secousse * .05; C.p = [C.p[0] + (Math.random() - .5) * s, C.p[1] + (Math.random() - .5) * s, C.p[2] + (Math.random() - .5) * s]; C.roulis = (C.roulis || 0) + (Math.random() - .5) * s * .4; }
      Moteur.camera(); if (!gel) { const I = Entree.S; if (Interface.photo) { if (I.clic && !Interface.ouvert) { I.clic = false; this.prendPhoto(); } I.droit = false; I.molette = 0; Joueur.cible = Joueur.tas = Joueur.site = null; } else { Joueur.regarde(); Joueur.agit(dt); } this.simule(dt); }
      Reseau.maj(brut);
    }
    Interface.maj(brut); if (this.commence) Guide.maj(brut); this.sons(); if (Interface.ouvert === 'tab') { Interface.vignettes(); Interface.apercu(); return; } if (!dessine) return; this.prepare(brut); Moteur.image(Scene, this.temps);
  },
  /* tout ce qui vit, même loin des yeux */
  simule(dt) {
    if (Reseau.invite) return Reseau.simule(dt); Reseau.sim = true;
    for (const s of Chantier.sites) s.maj(dt); Editeur.maj(); Monde3.maj(dt); Peinture.maj(dt); Convoyeurs.maj(dt); Caisses.maj(dt); Silos.maj(dt); Decolor.maj(dt); Monte.maj(dt); Grue.maj(dt); Robots.maj(dt); Commandes.maj(dt); Musee.maj(dt, Joueur.p); Vol.maj(dt, this.solVol); Histoire.maj(dt); Sauve.maj(dt); this._r = (this._r || 0) - dt; if (this._r <= 0) { this._r = .5; Eco.total(); } const g = Eco.rev * dt; E.argent += g; E.total += g; Tremie.flux = Math.max(0, Tremie.flux - dt); this.porteH = damp(this.porteH, E.hall ? 1 : 0, .9, dt); Reseau.sim = false;
  },
  solVol: (x, z, y) => { const T = Monde3.tasA(x, z); let s = z > 66.6 || y < -.6 ? Monde.sol(x, z, y) : 0; if (T && T.sol < y + .6) s = Math.max(s, T.sol + T.haut(x, z)); if (Math.abs(x) < Chantier.atelier.r && Math.abs(z) < Chantier.atelier.r) s = Chantier.atelier.yP; return s; },
  sons() { const p = Moteur.cam.p, z = Monde.ou(...p), m = z === 'nef' || z.startsWith('salle'); Son.musique(z === 'sous' || z === 'coffre' ? 'sous' : z === 'hall' || this.scene ? 'final' : m ? 'musee' : 'atelier'); Son.boucle('foule', m || z === 'hall' ? Math.min(.05, Musee.Vis.L.length * .0032) : 0); Son.boucle('vent', z === 'entrepot' || z === 'silo' || z === 'palettes' ? .035 : z === 'sous' ? .05 : 0); const b = Chantier.atelier.bruit || Chantier.hall.bruit; Son.boucle('foreuse', 0); if (b && this.trame % 26 === 0) Son.robot(.45, Chantier.hall.bruit ? [0, 0, Chantier.hall.z] : [0, 0, 0]); },
  /* vue d'attente derrière le titre */
  accueil(dt) { const C = Moteur.cam, t = this.temps; Titre.maj(dt); const rec = innerWidth / innerHeight < 1.62 ? .9 : 0; C.p = [Math.sin(t * .13) * 2.6, 2.15 + Math.sin(t * .1) * .3, 13.2 - rec + Math.sin(t * .09) * .5]; const as = innerWidth / innerHeight, d = V.norm(V.sub([Math.sin(t * .13) * .5, this.finit ? 1.0 : 2.5, 25.4], C.p)); C.yaw = Math.atan2(-d[0], -d[2]); C.pitch = Math.asin(d[1]) + .02; C.roulis = 0; C.fov = 2 * Math.atan(Math.tan(33 * DEG_) * Math.max(1, 1.62 / as)); Moteur.camera(); Vol.maj(dt, this.solVol); Monde3.tas.maj(dt); if (this.trame % 5 === 0 && !this.commence) this.precharge(); },
  /* œuvres du musée envoyées à la carte graphique une par une */
  precharge() { const o = E.oeuvres.find(q => !q._pre && q.s !== null); if (o) { o._pre = 1; Musee.maquettes(o.id); } },
  prepare(dt) {
    const c = Moteur.cam, z = Monde.ou(...c.p), v = this.vrac, D = Moteur.reglage.tenons; Moteur.camera(); this.verres.length = 0; v.raz(); if (c.p[2] > -14) { Monde3.prepare(c); Convoyeurs.prepare(v, c); Caisses.prepare(v, c); Peinture.prepare(v); Decolor.prepare(v, c); Grue.prepare(v, c); } Fx.prepare(dt); Vol.prepare(v, c, D); Noel.prepare(v, c); v.envoi(); if (z === 'atelier' || (z === 'entrepot' && c.p[2] < 30 || z === 'nef' && c.p[2] > -20)) { Tubes.prepare(c); if (this.trame % 3 === 0) Tubes.etiquettes(); } Musee.prepVis(dt);
    for (let i = this.et.length - 1; i >= 0; i--) { const e = this.et[i]; e.t += dt; if (e.t > e.d) { this.et.splice(i, 1); continue; } e.v[1] -= 5 * dt; for (let k = 0; k < 3; k++) e.p[k] += e.v[k] * dt; const a = 1 - e.t / e.d; Moteur.point(e.p[0], e.p[1], e.p[2], .035 * a, 1, .85, .45, a * 1.6); }
    if (this.trame % 45 === 1 && c.p[2] > 8) { const n = Math.round(Monde3.tas.total); if (n !== this._e) { this._e = n; Panneaux.ecran(Panneaux.S.ecranTas, nf(n), 'briques dans la montagne'); } } this.lampes(c, z);
  },
  /* les lampes les plus proches, avec un fondu pour qu'aucune ne s'allume d'un coup */
  lampes(c, z) {
    const L = [], sous = z === 'sous' || z === 'coffre', mus = z === 'nef' || z === 'hall' || z.startsWith('salle'), p = c.p, F = [], a = Chantier.atelier; if (sous) { const h = val('lampe'); F.push({ p: V.add(p, [0, .1, 0]), r: 7, c: [1.7, 1.7, 1.8] }); if (h) F.push({ p: V.add(p, [0, .06, 0]), r: 44, c: [150, 138, 112], d: c.dir, a: Math.cos(.66), b: Math.cos(.12) }); }
    for (const l of Monde.lampesFixes) { if (l.fosse && (a.yP > -.6 || z !== 'atelier')) continue; if (l.hall && z !== 'hall') continue; if ((l.sous || l.coffre) !== undefined && !sous) continue; if (sous && !l.sous && !l.coffre) continue; if (l.coffre && !E.zones.coffre) continue; const d = Math.hypot(l.p[0] - p[0], l.p[1] - p[1], l.p[2] - p[2]); if (d < 34) L.push({ ...l, _d: d }); } if (mus) Musee.lampes(L); if (Histoire.gc && z === 'hall') L.push({ p: [0, 2.9, Histoire.gc.z - .5], r: 5, c: [5, 4.2, 3], _d: 0 }, { p: [0, 7, Histoire.gc.z + 1.2], r: 4, c: [3, 2.7, 2.2], _d: 1 });
    L.sort((x, y) => x._d - y._d); const n = Math.max(1, Moteur.reglage.lampes - F.length); if (L.length > n) { const m = L[n]._d; for (let i = 0; i < n; i++) L[i].c = V.mul(L[i].c, clamp((m - L[i]._d) / 3, 0, 1)); L.length = n; } for (const l of L) if (l._d < 30 && !l.hall && Monde3.lesTas.length && l._halo) Moteur.point(l.p[0], l.p[1] + .1, l.p[2], 1.5, 1, .72, .4, sous ? .2 : .13); Moteur.lampes(F.concat(L));
  },
  /* ---------- qualité d'image automatique ---------- */
  PAS: [[0, .62], [0, .8], [0, 1], [1, .82], [1, 1], [2, .85], [2, 1], [3, .8], [3, 1]],
  regle(brut) {
    const q = this.q; if (E.opt.q !== -1 || !this.commence || Interface.ouvert || this.pause || brut > .4) { q.n = q.s = 0; q.lent = brut > .4 && brut < 3 ? (q.lent || 0) + 1 : 0; if (q.lent > 3 && q.i && this.commence && E.opt.q === -1) { q.lent = 0; q.max = Math.max(1, q.i - 1); q.libre = q.t + 120; q.i = Math.max(0, q.i - 3); const [n, e] = this.PAS[q.i]; Moteur.echelle = e; if (n !== Moteur.niveau) Moteur.niveaux(n); } return; } q.lent = 0; q.t += brut; q.s += brut; q.n++; if (q.s < 1.3) return; const ms = q.s / q.n * 1000; q.n = q.s = 0; this.fps = 1000 / ms; let i = q.i; if (ms > 23.5) { i = Math.max(0, i - (ms > 42 ? 2 : 1)); q.max = Math.max(1, q.i - 1); q.libre = q.t + 120; q.h = 0; } else if (ms < 17.8) { if (++q.h > 5) { q.h = 0; if (q.t > (q.libre || 0)) q.max = 8; i = Math.min(q.max, i + 1); } } else q.h = 0; if (i !== q.i) { q.i = i; const [n, e] = this.PAS[i]; Moteur.echelle = e; if (n !== Moteur.niveau) Moteur.niveaux(n); }
  },
  boucle(t) { requestAnimationFrame(q => this.boucle(q)); if (this.arret) return; const v = (t - (this.der || t)) / 1000; this.der = t; if (v > 3 && this.commence && !this.pause && !Reseau.invite) this.absence(v, true); if (this.pause && !Reseau.actif && this.trame % 4) { this.trame++; return; } this.regle(v); this.tic(clamp(v, .001, .1)); },
  /* argent gagné pendant l'absence : demi-tarif, quatre heures au plus */
  absence(s, court) { if (Reseau.invite) return 0; const g = Eco.total() * Math.min(s, 14400) * .5; if (g < 1) return 0; E.argent += g; E.total += g; if (!court || s > 60) Interface.toast(`Pendant votre absence, le musée a rapporté ${euros(Math.floor(g))}.`, 'oui', 7); return g; },

  /* ---------- démarrage ---------- */
  monte() { // branche la partie E sur le monde
    if (this.murs0 === undefined) this.murs0 = Monde.murs.length; Monde.murs.length = this.murs0; for (const m of Monde.murs) m.actif = true; this.vrac = this.vrac || new Moteur.Vrac(); this.mainVrac = this.mainVrac || new Moteur.Vrac(); Monde3.init(); Convoyeurs.init(); Caisses.init(); Silos.init(); Decolor.init(); Monte.init(); Grue.init(); Fx.vide(); Histoire.init(); Noel.init(); Chantier.init(); Musee.init(); Robots.ajuste(false); Musee.titres(); Eco.total(); this.porteH = E.hall ? 1 : 0; const o = Monde.murs.find(m => m.id === 'porteHall'); if (o) o.actif = !E.hall; if (E.lieu) Joueur.teleporte(...E.lieu); Son.volumes(E.opt.son, E.opt.mus);
  },
  async charge() {
    const $ = Interface.$, barre = $('charge').firstElementChild, pas = async (k) => { barre.style.width = k + '%'; await new Promise(r => setTimeout(r, 0)); }; const dur = matchMedia('(pointer:coarse)').matches; if (dur) document.body.classList.add('touchable');
    try {
      await Promise.race([Promise.all(['40px Anton', '600 20px "DM Sans"', '20px Crimson'].map(f => document.fonts.load(f).catch(() => 0))), new Promise(r => setTimeout(r, 2500))]); await pas(12); Sauve.retrouve(); const l = await this.relais() || Sauve.local(); if (!l) E.nomP = Sauve.nomLibre(); if (l) try { Sauve.charge(l); } catch (e) { E = neuf(); } if (dur && E.opt.q === -1) this.q.i = 3; const [n, e] = E.opt.q >= 0 ? [E.opt.q, 1] : this.PAS[this.q.i]; Moteur.init($('vue'), n); Moteur.echelle = e; await pas(24); Moteur.matieres(); await pas(38); Panneaux.fabrique(); await pas(50); Monde.construit(); await pas(66); Unites.fait(); Objets.fait(); await pas(76); this.monte(); await pas(88); Titre.fait(); await pas(100);
    } catch (e) { console.error(e); $('charge').remove(); $('accroche').textContent = String(e.message) === 'webgl2' ? 'Ce navigateur n\'affiche pas la 3D (WebGL 2). Essayez avec une version récente de Chrome, Edge, Firefox ou Safari, sur un ordinateur.' : 'Le jeu n\'a pas pu démarrer sur cet appareil. Rechargez la page, ou essayez un autre navigateur.'; return; }
    $('vue').addEventListener('webglcontextlost', e => { e.preventDefault(); Sauve.ecrit(false); Interface.confirme('L\'image s\'est arrêtée', 'La carte graphique a coupé l\'affichage. Votre partie est enregistrée.', 'Recharger le jeu', () => location.reload()); }); Entree.init($('vue')); this.pret = true; $('charge').remove(); $('titre').classList.add('trois'); this.menu(this.entame()); try { if (sessionStorage.getItem(CLE + '-liste')) { sessionStorage.removeItem(CLE + '-liste'); this.parties(); } } catch (e) { } try { if (Liaison.possible() && new URLSearchParams(location.search).get('partie')) Reseau.menu(); } catch (e) { } addEventListener('storage', e => { if (e.key === Sauve.cle(Sauve.id) && e.newValue && this.commence && !Reseau.invite && !(this._dbl > this.temps)) { this._dbl = this.temps + 60; Interface.toast('Cette partie est aussi ouverte dans un autre onglet. Fermez-en un, sinon l\'un effacera l\'avance de l\'autre.', 'non', 10); } }); addEventListener('visibilitychange', () => { if (document.hidden) Sauve.ecrit(true); }); addEventListener('pagehide', () => Sauve.ecrit(false)); requestAnimationFrame(t => this.boucle(t)); (async () => { try { Interface.tel = window.claude && window.claude.use ? await window.claude.use('downloads') : null; } catch (e) { } })();
    const d = await Sauve.relie(); if (Reseau.invite || Reseau.phase || !Sauve.lu) return;
    if (!this.commence) { if (this.neuve || document.getElementById('menu').classList.contains('multi') && !d) return; const L = Sauve.liste(); if (d && (!Sauve.local() || d.vu > E.vu + 5000)) this.ouvre(Sauve.id); else if (!this.entame() && L.length && !document.querySelector('.boites')) this.ouvre(L[0].id); else if (document.querySelector('.boites')) this.parties(); else if (!document.getElementById('menu').classList.contains('multi')) this.menu(this.entame()); return; } if (!d) return;
    // la partie est déjà lancée et le compte en contient une plus avancée : on demande avant d'écraser quoi que ce soit
    const n = Object.keys(d.faits || {}).length; if ((d.total || 0) <= E.total * 1.05 + 40 && n <= nbFaits()) return; Sauve.attend = true; const f = () => { if (this.scene || this.intro > 0 || Interface.ouvert) return setTimeout(f, 1500); Interface.confirme('Une partie vous attend', `Votre compte garde un musée de ${n} œuvre${n > 1 ? 's' : ''}, avec ${euros(Math.floor(d.argent || 0))} en caisse. Voulez-vous le retrouver ?`, 'Reprendre ce musée', () => this.recharge(d), 'Garder la partie en cours', () => { Sauve.attend = false; Sauve.ecrit(true); }); }; f();
  },
  /* la page peut être remplacée par une nouvelle version pendant qu'on joue : la partie passe de l'une à l'autre */
  async relais() {
    const H = window.claude && window.claude.hot; if (!H) return null; if (H.snapshot) H.snapshot(() => this.commence && !Reseau.invite ? { partie: Sauve.paquet(), id: Sauve.id } : {}); let d = H.data; if (H.ready) d = await new Promise(r => { H.ready(q => r(q)); setTimeout(() => r(null), 1500); });
    try { const o = d && d.partie ? JSON.parse(d.partie) : null; if (o && typeof d.id === 'string') Sauve.passe(d.id); const l = Sauve.local(); return o && (!l || o.vu >= l.vu) ? o : null; } catch (e) { return null; }
  },
  entame() { return !!(E.sorti || E.total > 0 || nbFaits()); },
  /* taille de la montagne, choisie avant de commencer et visible aussitôt derrière le titre */
  montagne(n) { n = clamp(Math.round(n), MIN_BRIQUES, MAX_BRIQUES); if (n === E.depart) return n; E.depart = Monde3.depart = n; const t = Monde3.tas; t.reforme(Monde3.forme(n), n); Histoire.placePicot(t); return n; },
  choixTaille() {
    const h = Interface.h, lg = Math.log10(MIN_BRIQUES), L = Math.log10(MAX_BRIQUES) - lg, pos = n => (Math.log10(n) - lg) / L * 1000, rond = n => { const u = Math.pow(10, Math.floor(Math.log10(n)) - 1) * (n >= 1e5 ? 1 : 5); return Math.round(n / u) * u; };
    const zone = h('input', { id: 'nb-briques', type: 'text', inputmode: 'numeric', autocomplete: 'off', 'aria-label': 'Nombre de briques au départ' }), barre = h('input', { type: 'range', min: 0, max: 1000, step: 1, 'aria-label': 'Taille de la montagne' }), mot = h('span', {});
    const dit = n => { zone.value = nf(n); mot.textContent = n < 80000 ? 'Une colline. Les camions prendront le relais.' : n < 150000 ? 'La partie normale : une dizaine d\'heures.' : n < 450000 ? 'Une grosse montagne, longue à vider.' : n < 900000 ? 'Un massif. Prévoyez des machines.' : 'Un million. Bon courage.'; };
    let att = 0, voulu = 0; const pose = (n, tard) => { voulu = n; dit(n); clearTimeout(att); att = setTimeout(() => this.montagne(voulu), tard ? 60 : 0); };
    barre.addEventListener('input', () => pose(clamp(rond(Math.pow(10, lg + barre.value / 1000 * L)), MIN_BRIQUES, MAX_BRIQUES), true)); const lit = () => { const n = clamp(+zone.value.replace(/\D/g, '') || 1e5, MIN_BRIQUES, MAX_BRIQUES); barre.value = pos(n); pose(n); }; zone.addEventListener('change', lit); zone.addEventListener('keydown', e => { if (e.key === 'Enter') { lit(); zone.blur(); } }); zone.addEventListener('focus', () => zone.select());
    barre.value = pos(E.depart || 1e5); dit(E.depart || 1e5); this.finit = () => { clearTimeout(att); if (voulu) this.montagne(voulu); }; return h('div', { class: 'taille' }, h('label', { for: 'nb-briques' }, 'Briques dans la montagne'), zone, barre, mot);
  },
  menu(reprise) {
    const $ = Interface.$, h = Interface.h, f = nbFaits(), L = Sauve.liste(), T = $('titre'); T.querySelectorAll('.taille,.nomp').forEach(e => e.remove()); T.classList.remove('multi'); $('menu').classList.remove('multi'); this.finit = null; if (reprise) this.neuve = false; const autres = L.filter(p => p.id !== Sauve.id);
    if (!reprise) { const i = h('input', { type: 'text', id: 'nom-partie', maxLength: 24, value: E.nomP || 'Partie 1', autocomplete: 'off' }); i.addEventListener('input', () => { E.nomP = i.value.trim() || 'Partie 1'; }); i.addEventListener('keydown', e => e.stopPropagation()); $('menu').before(h('div', { class: 'nomp' }, h('label', { for: 'nom-partie' }, 'Nom de la partie'), i), this.choixTaille()); }
    $('menu').replaceChildren(h('button', { class: 'act', id: 'jouer', on: () => this.lance() }, reprise ? 'Continuer' : 'Commencer'), reprise || autres.length ? h('button', { class: 'act sec', id: 'mes-parties', on: () => this.parties() }, `Mes parties (${L.length})`) : '', reprise ? h('button', { class: 'act sec', id: 'nouvelle', on: () => this.nouvelle() }, 'Nouvelle partie') : '', h('button', { class: 'act sec', id: 'plusieurs', on: () => Reseau.menu() }, 'Jouer à plusieurs'), h('button', { class: 'act sec', id: 'comment', on: () => Guide.fenetre() }, 'Comment jouer'));
    $('accroche').textContent = reprise ? `${E.nomP || 'Partie 1'} : ${f} œuvre${f > 1 ? 's' : ''}, ${euros(Math.floor(E.argent))} en caisse. Il reste ${nf(Monde3.tas.total)} briques dans la montagne.` : 'Une montagne de briques oubliée dans un entrepôt. Ramassez-les, construisez, exposez. Et découvrez pourquoi quelqu\'un les a gardées.';
  },
  /* ---------- plusieurs parties ---------- */
  ouvre(id, multi) { if (this.commence) return; const o = Sauve.lit(id), opt = E.opt; if (!o) return; this.neuve = false; Sauve.passe(id); this.demonte(); try { Sauve.charge(o); } catch (e) { E = neuf(); E.opt = opt; Interface.toast('Cette partie est illisible.', 'non'); } this.monte(); multi ? Reseau.menu() : this.menu(this.entame()); },
  nouvelle() { if (this.commence) return; if (Sauve.liste().length >= Sauve.MAX) { this.parties(); Interface.$('accroche').textContent = 'Huit parties au maximum. Supprimez-en une pour en commencer une autre.'; return; } const opt = E.opt, nom = Sauve.nomLibre(); Sauve.id = Sauve.neuveId(); this.neuve = true; this.demonte(); E = neuf(); E.opt = opt; E.nomP = nom; this.monte(); this.menu(false); },
  parties() {
    const $ = Interface.$, h = Interface.h, T = $('titre'), M = $('menu'); T.querySelectorAll('.taille,.nomp').forEach(e => e.remove()); this.finit = null; T.classList.add('multi'); M.classList.add('multi'); $('accroche').textContent = 'Chaque partie a sa montagne, son musée et ses amis. Elles ne se mélangent jamais.'; const L = Sauve.liste(), quand = t => { const j = Math.floor((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return j <= 0 ? 'aujourd\'hui' : j === 1 ? 'hier' : 'le ' + new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }); };
    const ligne = p => { const e = h('div', { class: 'boite-p' }), vue = () => e.replaceChildren(h('button', { class: 'act partie', on: () => this.ouvre(p.id) }, p.nom, h('small', null, `${p.f} œuvre${p.f > 1 ? 's' : ''}, ${euros(Math.floor(p.argent)).replace(/\s/g, '\u00a0')}`), h('small', null, `${nf(p.reste)} briques sur ${nf(p.depart)}`), h('small', null, `Jouée ${quand(p.vu)}${p.amis ? ', à plusieurs' : ''}`)), h('div', { class: 'li' }, h('button', { class: 'act sec pt', on: () => { const i = h('input', { type: 'text', maxLength: 24, value: p.nom, 'aria-label': 'Nouveau nom' }), ok = () => { Sauve.renomme(p.id, i.value); this.parties(); }; i.addEventListener('keydown', q => { q.stopPropagation(); if (q.key === 'Enter') ok(); }); e.replaceChildren(i, h('button', { class: 'act pt', on: ok }, 'Valider')); i.focus(); i.select(); } }, 'Renommer'), h('button', { class: 'act dang pt', on: () => Interface.confirme(`Supprimer ${p.nom} ?`, `Son musée (${p.f} œuvre${p.f > 1 ? 's' : ''}) sera effacé pour de bon. Vos autres parties ne bougent pas.`, 'Supprimer', () => this.supprime(p.id)) }, 'Supprimer'))); vue(); return e; };
    M.replaceChildren(h('div', { class: 'boites' }, L.map(ligne)), h('div', { class: 'li' }, h('button', { class: 'act', on: () => this.nouvelle(), disabled: L.length >= Sauve.MAX }, 'Nouvelle partie'), h('button', { class: 'act sec', on: () => this.menu(this.entame()) }, 'Retour')));
  },
  supprime(id) { Sauve.supprime(id); const L = Sauve.liste(); if (id === Sauve.id) { if (L.length) this.ouvre(L[0].id); else return this.nouvelle(); } this.parties(); },
  quitteVers() { if (Reseau.invite) return; Sauve.ecrit(true); try { sessionStorage.setItem(CLE + '-liste', '1'); } catch (e) { } if (Reseau.hote) Reseau.ferme(true); setTimeout(() => location.reload(), Sauve.lu ? 700 : 150); },
  lance() {
    if (this.commence || !this.pret) return; if (this.finit) this.finit(); if (!Reseau.invite) Sauve.passe(Sauve.id); Son.init(); Son.volumes(E.opt.son, E.opt.mus); const C = Moteur.cam; this.dep = { p: C.p.slice(), yaw: C.yaw, pitch: C.pitch, fov: C.fov }; this.intro = 1; this.commence = true; if (!Reseau.invite) Reseau.rouvre(); Titre.ecroule(); Interface.$('titre').remove(); Interface.$('hud').classList.remove('off'); Entree.capture(); this.absence(Math.max(0, (Date.now() - E.vu) / 1000)); E.vu = Date.now(); Interface.sale();
  },
  demonte() { for (const s of Chantier.sites) s.vide(); Robots.vide(); Vol.vide(); Musee.Vis.L.length = 0; },
  recharge(o) { Sauve.charge(o); E.vu = Date.now(); try { localStorage.setItem(Sauve.cle(Sauve.id), JSON.stringify(E, (k, v) => k[0] === '_' ? undefined : v)); } catch (e) { } this.commence = false; location.reload(); },
  recommence() { if (Reseau.invite) return; const o = E.opt, nom = E.nomP; E = neuf(); E.opt = o; E.nomP = nom; const t = JSON.stringify(E); try { localStorage.setItem(Sauve.cle(Sauve.id), t); } catch (e) { } this.commence = false; Sauve.envoie(Sauve.id, { partie: t, vu: Date.now(), t: 0 }); setTimeout(() => location.reload(), Sauve.lu ? 700 : 250); },
};

/* ---------- la scène dessinée par le moteur ---------- */
const Scene = {
  force: false,
  zones() {
    const c = Moteur.cam, z = Monde.ou(...c.p), f = c.fru, L = [], a = n => { const q = Monde.Z[n]; if (q && !L.includes(q) && Frustum.box(f, ...q.bb)) L.push(q); }, P = Monde3.porteM > .01, salles = () => { for (let i = 0; i < 10; i++) a('salle' + i); };
    if (z === 'sous' || z === 'coffre') { a('sous'); a('entrepot'); } else if (c.p[2] > -12.2) { a('entrepot'); a('atelier'); if (E.zones.palettes) a('palettes'); if (E.zones.silo) a('silo'); if (E.zones.sous) a('sous'); if (Camion.porte > .02) a('cour'); if (P) { a('nef'); a('salle0'); a('salle1'); a('dehors'); } } else { a('nef'); salles(); if (E.hall || z === 'hall') a('hall'); if (c.p[2] > -34) a('dehors'); if (P) { a('atelier'); a('entrepot'); } } return L;
  },
  ombre(SP, k, f) {
    const D = Moteur.decorOmbre, y = Moteur.cam.p[1], z = Moteur.cam.p[2]; if (y < -2) return; for (const n in Monde.Z) { const q = Monde.Z[n]; if (q.mo && Frustum.box(f, ...q.bb)) D(q.mo, null, SP); } if (z > -14) { Monde3.ombre(SP, k, f); Convoyeurs.opaque(f, SP); Grue.opaque(f, SP); Caisses.opaque(f, SP); Camion.dessine(SP, f); Titre.ombre(SP); } for (const s of Chantier.sites) if ((!s.hall || E.hall) && Math.abs(z - s.z) < 40) s.ombre(SP); Editeur.ombre(SP); Musee.ombre(SP, k, f); Robots.ombre(SP, k, f); Histoire.ombre(SP, f); this.portes((m, M) => D(m, M, SP)); if (k === 0) Jeu.vrac.ombre(SP);
  },
  portes(tr) { if (Moteur.cam.p[2] > -12.5) return; const a = Jeu.porteH * 1.85; tr(Objets.battant, M4.trs([-4, 0, -92.95], a)); tr(Objets.battant, M4.trs([4, 0, -92.95], Math.PI - a, 1)); },
  opaque() {
    const M = Moteur, c = M.cam, f = c.fru, gl = M.gl, L = this.zones(), z = Monde.ou(...c.p); for (const q of L) { M.decor(q.mesh); if (q.mm) { const r = +q.nom.slice(5), d = E.deco[r]; M.decor(q.mm, null, hexRgb(DECO.mur[d.mur][1])); M.decor(q.msol[d.sol]); } if (q.mc && !E.salles[+q.nom.slice(5)]) M.decor(q.mc); if (q.mrail) { M.decor(q.mrail); if (!Histoire.gc) M.decor(q.mport); } }
    Monde3.opaque(); if (c.p[2] > -14) { Convoyeurs.opaque(f); Caisses.opaque(f); Camion.dessine(null, f); Titre.opaque(); Peinture.opaque(); Decolor.opaque(f); Monte.opaque(f); Grue.opaque(f); if (Tubes.v && c.p[2] < 34) Tubes.v.trace(); } else this.portes((m, Mx) => M.decor(m, Mx)); for (const s of Chantier.sites) if ((!s.hall || E.hall && !E.fin) && s.proche()) s.opaque(); Editeur.opaque(); Musee.opaque(); Reseau.opaque(); Histoire.opaque(f); const n = Robots.L.length; if (n) { Robots.opaque(f); } Jeu.vrac.envoi(); Jeu.vrac.trace();
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(-1, -2); for (const q of L) { if (q.ms) M.signes(q.ms); if (q.mcs && !E.salles[+q.nom.slice(5)]) M.signes(q.mcs); } Musee.signes(); gl.disable(gl.POLYGON_OFFSET_FILL); gl.depthMask(true); gl.disable(gl.BLEND);
  },
  transparent() { const gl = Moteur.gl; for (const s of Chantier.sites) if ((!s.hall || E.hall && !E.fin) && s.proche()) s.transparent(); Editeur.transparent(); gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); Moteur.verre(Jeu.verres); },
  arme() { if (Jeu.commence && !(Jeu.intro > .25)) Joueur.arme(); },
};
addEventListener('DOMContentLoaded', () => Jeu.charge());
