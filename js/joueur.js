'use strict';
/* ------------------------------------------------------------------
   joueur.js : commandes clavier, souris et tactile ; déplacement ;
   outils ; tout ce que l'on peut viser et actionner
   ------------------------------------------------------------------ */
const Entree = (() => {
  const T = new Set(), S = { dx: 0, dy: 0, tire: false, pousse: false, clic: false, droit: false, molette: 0, jx: 0, jz: 0, verrou: false, libre: false, tactile: false }; let c, drag = null;
  const jeu = () => Jeu.commence && !Interface.ouvert && !Jeu.pause;
  function init(toile) {
    c = toile;
    addEventListener('keydown', e => { if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if (['Tab', 'Space', 'ArrowUp', 'ArrowDown'].includes(e.code)) e.preventDefault(); if (e.repeat) return; T.add(e.code); Jeu.touche(e.code, e); }); addEventListener('keyup', e => T.delete(e.code)); addEventListener('blur', () => { T.clear(); S.tire = S.pousse = false; });
    c.addEventListener('mousedown', e => { if (!jeu()) return; Son.init(); if (!S.verrou && !S.libre) { capture(); if (e.button === 0) return; } if (e.button === 0) { S.tire = true; S.clic = true; } if (e.button === 2) S.droit = S.pousse = true; if (S.libre) drag = { x: e.clientX, y: e.clientY }; });
    addEventListener('mouseup', e => { if (e.button === 0) S.tire = false; if (e.button === 2) S.pousse = false; drag = null; }); c.addEventListener('contextmenu', e => e.preventDefault());
    addEventListener('mousemove', e => { if (!jeu()) return; if (S.verrou) { const m = 260; S.dx += clamp(e.movementX, -m, m); S.dy += clamp(e.movementY, -m, m); } else if (S.libre) { if (S.der) { S.dx += (e.clientX - S.der[0]) * (drag ? 1 : 1.15); S.dy += (e.clientY - S.der[1]) * (drag ? 1 : 1.15); } S.der = [e.clientX, e.clientY]; const b = 26, w = innerWidth, h = innerHeight; S.bx = e.clientX < b ? -1 : e.clientX > w - b ? 1 : 0; S.by = 0; } });
    addEventListener('wheel', e => { if (jeu()) S.molette += Math.sign(e.deltaY); }, { passive: true });
    document.addEventListener('pointerlockchange', () => { const v = document.pointerLockElement === c; if (S.verrou && !v && jeu() && !S.volontaire) Jeu.metPause(true); S.volontaire = false; S.verrou = v; if (v) S.dejaPris = true; }); document.addEventListener('pointerlockerror', () => S.rate && S.rate());
    tactile();
  }
  function repli() { if (S.libre || S.tactile) return; S.libre = true; Interface.toast('La souris ne peut pas être capturée ici : bougez-la simplement, et poussez-la au bord de l\'écran pour tourner.', '', 8); }
  /* si la capture a déjà marché une fois, un refus vient du délai du navigateur après Échap : on réessaie, sans changer de mode */
  function capture(n = 0) {
    if (S.tactile || S.libre || S.verrou) return; let vu = false; const rate = () => { if (vu) return; vu = true; if (S.dejaPris) { if (n < 4 && jeu()) setTimeout(() => capture(n + 1), 450); } else if (n < 1) setTimeout(() => capture(1), 250); else repli(); }; S.rate = rate;
    try { const p = c.requestPointerLock && c.requestPointerLock(); if (p && p.catch) p.catch(rate); else if (!c.requestPointerLock) rate(); } catch (e) { rate(); } setTimeout(() => { if (!S.verrou && jeu()) rate(); }, 1400);
  }
  function relache() { S.volontaire = true; if (document.exitPointerLock && document.pointerLockElement) document.exitPointerLock(); S.tire = S.pousse = false; T.clear(); }
  /* tactile : pouce gauche pour marcher, pouce droit pour regarder */
  function tactile() {
    const z = document.getElementById('tactile'), man = document.getElementById('manche'); let g = null, d = null; z.addEventListener('touchstart', e => { e.preventDefault(); Son.init(); if (!S.tactile) { S.tactile = true; document.body.classList.add('tactile'); } for (const t of e.changedTouches) { if (t.clientX < innerWidth * .42 && !g) { g = { id: t.identifier, x: t.clientX, y: t.clientY }; man.style.left = t.clientX + 'px'; man.style.top = t.clientY + 'px'; man.classList.add('vu'); } else if (!d) d = { id: t.identifier, x: t.clientX, y: t.clientY, t: performance.now(), m: 0 }; } }, { passive: false });
    z.addEventListener('touchmove', e => { e.preventDefault(); for (const t of e.changedTouches) { if (g && t.identifier === g.id) { let x = (t.clientX - g.x) / 48, y = (t.clientY - g.y) / 48; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } S.jx = x; S.jz = y; man.firstElementChild.style.transform = `translate(${x * 34}px,${y * 34}px)`; } if (d && t.identifier === d.id) { S.dx += (t.clientX - d.x) * 2.1; S.dy += (t.clientY - d.y) * 2.1; d.m += Math.abs(t.clientX - d.x) + Math.abs(t.clientY - d.y); d.x = t.clientX; d.y = t.clientY; } } }, { passive: false });
    const fin = e => { for (const t of e.changedTouches) { if (g && t.identifier === g.id) { g = null; S.jx = S.jz = 0; man.classList.remove('vu'); man.firstElementChild.style.transform = ''; } if (d && t.identifier === d.id) { if (performance.now() - d.t < 260 && d.m < 14) { S.clic = true; S.tap = 3; } d = null; } } }; z.addEventListener('touchend', fin); z.addEventListener('touchcancel', fin);
    const bt = (id, a, b) => { const e = document.getElementById(id); e.addEventListener('touchstart', q => { q.preventDefault(); a(); }, { passive: false }); if (b) e.addEventListener('touchend', q => { q.preventDefault(); b(); }, { passive: false }); }; bt('bt-agir', () => { S.tire = true; S.clic = true; }, () => S.tire = false); bt('bt-e', () => Jeu.touche('KeyE')); bt('bt-saut', () => T.add('Space'), () => T.delete('Space')); bt('bt-menu', () => Jeu.touche('Tab')); bt('bt-coul', () => S.molette++);
  }
  return { init, S, T, capture, relache, get actif() { return S.verrou || S.libre || S.tactile; } };
})();

const Joueur = {
  p: [1.5, 0, 17.5], v: [0, 0, 0], yaw: 3.05, pitch: .06, h: 1.66, pas: 0, sol: true, couleur: 2, cible: null, acc: 0, recul: 0, oeilY: 0, fin: 0, vise: -1, colle: 0,
  /* hauteur d'appui sous les pieds */
  appui(x, z, y) { let s = Monde.sol(x, z, y); const t = Monde3.tasA(x, z); if (t) s = Math.max(s, t.sol + t.haut(x, z)); for (const m of Monde.murs) if (m.actif && m.y1 <= y + .42 && m.y1 > s && x > m.x0 - .2 && x < m.x1 + .2 && z > m.z0 - .2 && z < m.z1 + .2) s = m.y1; if (Histoire.canardSol) s = Histoire.canardSol(x, z, y, s); return s; },
  maj(dt) {
    const I = Entree.S, T = Entree.T, o = E.opt; const actif = Jeu.commence && !Interface.ouvert && !Jeu.pause && !Jeu.scene; if (actif) { const s = .0021 * o.sens; this.yaw -= I.dx * s; this.pitch = clamp(this.pitch - I.dy * s * (o.inv ? -1 : 1), -1.5, 1.5); if (I.libre && I.bx) this.yaw -= I.bx * dt * 2.4; } I.dx = I.dy = 0;
    let x = I.jx, z = I.jz; if (actif) { if (T.has('KeyW') || T.has('ArrowUp')) z -= 1; if (T.has('KeyS') || T.has('ArrowDown')) z += 1; if (T.has('KeyA') || T.has('ArrowLeft')) x -= 1; if (T.has('KeyD') || T.has('ArrowRight')) x += 1; } else x = z = 0; const l = Math.hypot(x, z); if (l > 1) { x /= l; z /= l; }
    const court = T.has('ShiftLeft') || T.has('ShiftRight') || (I.tactile && l > .94), tas = this.surTas, vit = 4.3 * val('bottes') * (court ? 1.6 : 1) * (tas ? .74 : 1), c = Math.cos(this.yaw), s = Math.sin(this.yaw); const vx = (x * c + z * s) * vit, vz = (-x * s + z * c) * vit, k = this.sol ? 11 : 3; this.v[0] = damp(this.v[0], vx, k, dt); this.v[2] = damp(this.v[2], vz, k, dt);
    if (actif && T.has('Space') && this.sol && this.v[1] <= .01) { this.v[1] = 4.7; this.sol = false; Son.saut(); } this.v[1] -= 14 * dt;
    // déplacement et collisions, par petits pas
    const n = Math.max(1, Math.ceil(Math.hypot(this.v[0], this.v[2]) * dt / .2)); for (let i = 0; i < n; i++) { this.p[0] += this.v[0] * dt / n; this.p[2] += this.v[2] * dt / n; this.collide(); } this.p[1] += this.v[1] * dt;
    const a = this.appui(this.p[0], this.p[2], this.p[1]); if (this.p[1] <= a + .001 || (this.sol && this.p[1] - a < .32 && this.v[1] <= 0)) { if (!this.sol && this.v[1] < -2.4) Gestes.atterrit(-this.v[1]); if (!this.sol && this.v[1] < -5) Son.pas(this.matiere(), 2); this.p[1] = this.p[1] < a ? Math.max(damp(this.p[1], a, 16, dt), a - .5) : damp(this.p[1], a, 18, dt); if (a - this.p[1] > .5) this.p[1] = a - .5; this.v[1] = 0; this.sol = true; } else this.sol = false;
    const t = Monde3.tasA(this.p[0], this.p[2]); this.surTas = !!t && t.haut(this.p[0], this.p[2]) > .12;
    const m = Math.hypot(this.v[0], this.v[2]); if (this.sol && m > .5) { const av = this.pas; this.pas += m * dt * (court ? .52 : .62); if (Math.floor(this.pas * 2) !== Math.floor(av * 2)) Son.pas(this.matiere(), court ? 1.2 : .9); this.bob = damp(this.bob || 0, 1, 8, dt); } else this.bob = damp(this.bob || 0, 0, 8, dt);
    Gestes.maj(dt); this.oeilY = damp(this.oeilY, this.p[1], this.sol ? 20 : 60, dt); if (Math.abs(this.oeilY - this.p[1]) > 1) this.oeilY = this.p[1]; const C = Moteur.cam; if (!Jeu.scene) { C.p = [this.p[0], this.oeilY + this.h + Math.sin(this.pas * TAU * 2) * .028 * this.bob, this.p[2]]; C.yaw = this.yaw; C.pitch = this.pitch; C.roulis = Math.sin(this.pas * TAU) * .0035 * this.bob; C.fov = damp(C.fov, (o.fov + (court && m > 3 ? 5 : 0) + Gestes.fov) * DEG_, 6, dt); }
  },
  matiere() { if (this.surTas) return 'tas'; const z = Monde.ou(...this.p); return z === 'atelier' ? 'bois' : z === 'nef' || z.startsWith('salle') ? 'bois' : z === 'hall' ? 'marbre' : 'beton'; },
  collide() {
    const r = .33, p = this.p, y0 = p[1] + .42, y1 = p[1] + 1.65; const boite = (x0, z0, x1, z1) => { const a = p[0] - (x0 - r), b = (x1 + r) - p[0], c = p[2] - (z0 - r), d = (z1 + r) - p[2]; if (a <= 0 || b <= 0 || c <= 0 || d <= 0) return; const m = Math.min(a, b, c, d); if (m === a) { p[0] = x0 - r; } else if (m === b) { p[0] = x1 + r; } else if (m === c) { p[2] = z0 - r; } else p[2] = z1 + r; };
    for (const m of Monde.murs) if (m.actif && m.y1 > y0 && m.y0 < y1) boite(m.x0, m.z0, m.x1, m.z1); const S = Chantier.atelier; if (S) { const g = S.r + .36; if (Math.abs(p[0]) < 9 && Math.abs(p[2]) < 9) boite(-g, -g, g, g); }
    if (p[2] < -12) for (const q of Musee.coll) boite(...q); const R = Monde.Z.hall.rond, d = Math.hypot(p[0], p[2] - R.z); if (!Histoire.gc) { if (d < R.r + r && d > 1) { const k = (R.r + r) / d; p[0] *= k; p[2] = R.z + (p[2] - R.z) * k; } } else if (Math.abs(d - R.r) < r && !(p[2] > R.z && Math.abs(p[0]) < .72)) { const k = (d < R.r ? R.r - r : R.r + r) / d; p[0] *= k; p[2] = R.z + (p[2] - R.z) * k; } if (Histoire.canardMur) Histoire.canardMur(p, r);
    const Z = Monde.ou(p[0], p[1], p[2]); if (Z === 'entrepot') { p[0] = clamp(p[0], -23.4, 23.4); if (p[2] > 66.2 && !(p[0] > -16 && p[0] < -10)) p[2] = 66.2; } if (Z.startsWith('salle1') && Z === 'salle1' && p[0] > 23.1) p[0] = 23.1; if (Z === 'hall') { p[0] = clamp(p[0], -17.6, 17.6); p[2] = Math.max(p[2], LIEU.hall.z0 + .4); }
  },
  teleporte(x, z, yaw, y) { this.p = [x, y === undefined ? Monde.sol(x, z) : y, z]; this.oeilY = this.p[1]; this.v = [0, 0, 0]; if (yaw !== undefined) { this.yaw = yaw; this.pitch = 0; } },
  /* position de la main dans le monde */
  main(d = [.24, -.24, -.6]) { return M4.point(M4.trs(Moteur.cam.p, Moteur.cam.yaw, 1, Moteur.cam.pitch), d); },
  bec() { return this.main(E.up.outil >= 2 ? [.2, -.2, -1.05] : [.2, -.2, -.9]); },

  /* ---------- viser ---------- */
  regarde() {
    const p = Moteur.cam.p, d = Moteur.cam.dir; this.cible = null; this.tas = null; this.vise = -1; this.site = null; if (Interface.ouvert || Jeu.scene) return; let best = null, bs = 1e9;
    if (Convoyeurs.mode) { Convoyeurs.vise(p, d); return; } if (Editeur.actif && Editeur.vise(p, d)) { this.site = Chantier.atelier; return; }
    for (const i of Actions.liste()) { const v = V.sub(i.p, p), D = V.len(v), m = i.d || 3.2; if (D > m + (i.r || .5)) continue; const t = V.dot(v, d); if (t < 0) continue; const e = Math.sqrt(Math.max(0, D * D - t * t)); if (e > (i.r || .5)) continue; const s = e / (i.r || .5) + t * .12 - (i.prio || 0); if (s < bs) { const tx = i.texte(); if (tx) { bs = s; best = { ...i, tx }; } } }
    const s = Chantier.pres(this.p, 4.6); if (s && s.etat === 'construit' && (!best || best.faible)) { const c = val('pose') >= 4 ? 0 : 0; const i = s.cherche(p, d, c, false); if (i >= 0 && s.ecart < .55) { this.site = s; this.vise = i; } } for (const q of Chantier.sites) if (q !== s || this.vise < 0) q.gl && q.etat === 'construit' && q.vise1(-1); if (this.site && this.vise >= 0) this.site.vise1(this.vise);
    if (best && !(this.site && best.faible)) { this.cible = best; if (!best.faible) this.site = null; }
    if (!this.site && (!this.cible || this.cible.faible)) { const T = Monde3.tasA(p[0], p[2], 9); const m = [4, 4.6, 6, 7.5, 9.5][E.up.outil]; for (const t of Monde3.lesTas) { if (!t.actif || Math.hypot(clamp(p[0], t.x0, t.x1) - p[0], clamp(p[2], t.z0, t.z1) - p[2]) > m) continue; const q = t.vise(p, d, m); if (q) { this.tas = t; this.touche = q; break; } } }
  },
  /* ---------- agir : clic et maintien ---------- */
  agit(dt) {
    const I = Entree.S, act = Jeu.commence && !Interface.ouvert && !Jeu.pause && !Jeu.scene; const clic = act && I.clic, tient = act && I.tire; I.clic = false; this.recul = damp(this.recul, 0, 12, dt); let aspire = 0; if (!act) { Son.boucle('aspire', 0); I.droit = false; I.molette = 0; return; }
    if (Convoyeurs.mode) { Convoyeurs.agit(clic, tient, I); I.molette = 0; I.droit = false; Son.boucle('aspire', 0); return; } if (Editeur.actif && this.site) { Editeur.agit(clic, I); I.molette = 0; I.droit = false; return; }
    Souffle.on = false; if (E.up.outil >= 2 && !this.site) { if (I.pousse) { I.droit = false; Souffle.maj(dt); Son.boucle('aspire', .26, 1.7); if (I.molette) { this.changeCouleur(I.molette); I.molette = 0; } return; } }
    if (I.molette || I.droit) { this.changeCouleur(I.molette, I.droit); I.molette = 0; I.droit = false; }
    if (this.cible && clic && this.cible.clic !== false && !(this.site && this.cible.faible)) { if (!this.cible.marteau) Gestes.presse(this.cible); this.cible.fait(); this.recul = 1; } else if (this.cible && tient && this.cible.tient) { this.cible.tient(dt); aspire = this.cible.bruit ? 1 : 0; }
    else if (this.site) this.pose(dt, clic, tient); else if (this.tas && (clic || tient)) aspire = this.ramasse(dt, clic) ? 1 : .35; if (!tient) { this.acc = Math.min(this.acc, .99); this.colle = 0; }
    if (E.up.outil >= 2 && aspire > .5) { const q = this.tas && this.touche ? [this.touche.x, this.tas.sol + this.tas.haut(this.touche.x, this.touche.z) + .05, this.touche.z] : this.cible && this.cible.p; if (q) Fx.succion(q, this.bec(), [0, 0, .7, 1.1, 1.7][E.up.outil]); }
    Son.boucle('aspire', E.up.outil >= 2 && aspire ? [0, 0, .16, .2, .24][E.up.outil] * (aspire > .5 ? 1 : .6) : 0, E.up.outil >= 3 ? .8 : 1);
  },
  changeCouleur(m, pipette) { const s = this.site || Chantier.pres(this.p, 6); if (!s || !s.d || s.etat !== 'construit') return; if (pipette && this.vise >= 0) { this.couleur = s.d.briques[this.vise * 6 + 5]; Son.clic(.3, 1.3); Interface.sale(); return; } const L = []; for (let c = 1; c < NBC; c++) if (s.parCouche[c] > 0) L.push(c); if (!L.length) return; const i = L.indexOf(this.couleur); this.couleur = L[(i + (m > 0 ? 1 : -1) + L.length * 2) % L.length]; if (i < 0) this.couleur = L[0]; Son.clic(.25, 1.2); Interface.sale(); },
  pose(dt, clic, tient) {
    const s = this.site, auto = E.up.pose >= 2, v = val('pose'); if (s.derniere) return; const B = s.d.briques, i = this.vise, c = B[i * 6 + 5]; if (auto && this.couleur !== c) { this.couleur = c; Interface.sale(); }
    const depart = () => this.main([.26 + (Math.random() - .5) * .1, -.2, -.55]);
    if (clic) { if (s.reste - s.vol <= 0) return; if (c !== this.couleur) { s.rate(this.couleur, i, depart()); if (!this._ast) { this._ast = 1; Interface.toast('Pas la bonne couleur : changez-la avec la molette ou les touches 1 à 9, ou copiez-la d\'un clic droit.', '', 6); } return; } if (E.stock[c] < 1) return this.rupture(c); s.envoie(i, 'clic', depart()); this.recul = 1; this.acc = 0; this.colle = .22; if (Entree.S.tap) Entree.S.tap = 0; return; }
    if (!tient || !v) return; this.colle -= dt; if (this.colle > 0) return; this.acc += dt * v * (1 + .5 * Math.min(1, s.rythme / 60)); let g = 0; while (this.acc >= 1 && g++ < 12) { this.acc -= 1; let j = s.cherche(Moteur.cam.p, Moteur.cam.dir, auto ? 0 : this.couleur, true); if (j < 0) { this.acc = 0; if (s.parCouche[this.couleur] > 0 && E.stock[this.couleur] < 1) this.rupture(this.couleur); else if (auto && s.reste - s.vol > 1) { for (let k = 1; k < NBC; k++) if (s.parCouche[k] > 0 && E.stock[k] < 1) { this.rupture(k); break; } } break; } if (!s.envoie(j, 'main', depart())) { this.acc = 0; break; } this.recul = Math.max(this.recul, .5); }
  },
  rupture(c) { if (E.t - (this._rup || -9) < 3.5) return; this._rup = E.t; Son.refus(); const k = COULEURS[c]; Interface.toast(`Plus de briques ${accord(c, 2)} en stock. ${k.base ? 'La montagne en est pleine.' : k.mix ? 'À peindre à l\'atelier des couleurs.' : `Cherchez du côté de : ${k.trouve}.`}`, 'non', 4); },
  /* le filtre ne doit jamais bloquer : sans plan, ou si la montagne n'a plus les bonnes couleurs en surface, tout passe */
  filtreActif() { if (!E.filtre || !val('filtre')) return false; if (!this._ft || E.t - this._ft > 1 || E.t < this._ft) { this._ft = E.t; const T = Monde3.tas; let ok = false; if (Chantier.faim()) for (let k = 0; k < T.ns; k++) if (Chantier.utile(T.c[k]) && T.present(k)) { ok = true; break; } this._fo = ok; } return this._fo; },
  /* prendre des briques dans un tas */
  ramasse(dt, clic) {
    const t = this.tas, h = this.touche, n = E.up.outil, cap = val('sac'), pl = nbSac(); if (pl >= cap) { if (clic || E.t - (this._pl || -9) > 3) { this._pl = E.t; Son.refus(); Interface.secoue('sac'); Interface.toast('Sac plein. Videz-le dans la trémie jaune, près de la porte de l\'atelier.', 'non', 3.5); } return false; } const main = t.manuel; const deb = main ? 3 : val('outil'); this.acc += dt * deb; if (clic && this.acc < 1) this.acc = Math.max(this.acc, n < 2 ? 1 : this.acc); if (n === 1 && !main && this.acc < 3 && !clic) return true; let k = Math.min(Math.floor(this.acc), cap - pl, 40); if (k <= 0) return true; if (n === 1 && clic) k = 3; this.acc = Math.max(0, this.acc - k); if (this.acc > 1) this.acc = 1;
    const L = [], f = t.principal && this.filtreActif(); if (n === 0 || main) L.push(h.k); else { const R = [0, .42, .75, 1.1, 1.7][n] * (f ? 1.7 : 1), C = []; t.autour(h.x, h.z, R, (q, d) => { if (t.present(q) && (!f || Chantier.utile(t.c[q]))) C.push(q, d); }); const m = C.length / 2; for (let i = 0; i < k && i < m; i++) { let b = Math.floor(Math.random() * m); if (n === 1) { b = 0; for (let j = 1; j < m; j++) if (C[j * 2 + 1] < C[b * 2 + 1]) b = j; } if (C[b * 2 + 1] < 90) { L.push(C[b * 2]); C[b * 2 + 1] = 99; } } if (!L.length && f && E.t - (this._fi || -99) > 12) { this._fi = E.t; Interface.toast('Aucune couleur utile à cet endroit. Touche F : tout ramasser.', '', 4); } }
    for (const q of L) { const b = t.prend(q); this.gagne(b.c, [b.x, b.y, b.z], b); } if (L.length) { if (Math.random() < .35) Fx.poussiere([h.x, h.y !== undefined ? h.y : t.sol + t.haut(h.x, h.z), h.z], 1, .5); this.recul = 1; if (n < 2) Son.clic(.55, .8 + Math.random() * .3); else if (Math.random() < .6) Son.clic(.22, 1 + Math.random() * .6); Histoire.surCreuse(L.length, h, t); } return L.length > 0;
  },
  gagne(c, p, b) { E.sac[c]++; E.ramasse++; Vol.vers({ p, q: b ? b.q : Q4.random(), c, f: b ? b.f : 2, cible: () => this.bec(), dur: (E.up.outil >= 2 ? .26 : .22) + Math.random() * .16, arc: E.up.outil >= 2 ? .1 : .4, spi: E.up.outil >= 2 ? .1 + Math.random() * .22 : 0, vite: true, e1: .12, fin: () => { Gestes.brique(); if (Math.random() < .4) Gestes.pop('sac', 1.035, 150); } }); Interface.sac(c); },
  /* ---------- outil en main ---------- */
  arme() {
    if (Jeu.scene || !Jeu.commence || Interface.photo) return; Gestes.tient(this.cible && this.cible.marteau ? 'masse' : this.site || Editeur.actif || this.presSite && !this.tas ? 'pose' : 'outil' + E.up.outil); const g = Gestes.main(), U = Objets, C = Moteur.cam, b = this.bob || 0, t = this.pas * TAU, base = M4.trs(C.p, C.yaw, 1, C.pitch), loc = (x, y, z, ry = 0, rx = 0, s = 1, rz = 0) => M4.mul(base, M4.trs([x + Math.sin(t) * .016 * b + g[0], y - Math.abs(Math.cos(t)) * .019 * b + g[1], z + this.recul * .06 + g[2]], ry + g[3], s, rx + g[4], rz + g[5] + Math.sin(t) * .02 * b)); const e = Math.min(1, Moteur.largeur / Moteur.hauteur / 1.5), X = .27 * e;
    if (this.cible && this.cible.marteau) { Moteur.decor(U.masse, loc(X, -.24, -.42, .25, -.2 + this.recul * 1.1)); return; }
    if (this.site || Editeur.actif || (this.presSite && !this.tas)) { const c = Editeur.actif ? Editeur.c : this.couleur; Moteur.decor(U.gantBrique, loc(X, -.25, -.52, .35, .1)); const M = loc(X, -.255 + .02, -.53 - this.recul * .06, .5, .25), q = Q4.norm(Q4.mul(Q4.axis([0, 1, 0], C.yaw + .5), Q4.axis([1, 0, 0], C.pitch + .25))); if (this.site && !Editeur.actif && E.stock[c] < 1) return; Jeu.mainVrac.raz(); Jeu.mainVrac.add(2, true, M[12], M[13] + .0, M[14], .62, ...q, c, 0); Jeu.mainVrac.envoi(); Jeu.mainVrac.trace(); return; }
    const n = E.up.outil; if (n === 0) { const M = loc(X, -.23, -.3, .16, .04 + this.recul * .1); Moteur.decor(U.pince, M); const o = .5 - this.recul * .5; for (const s of [-1, 1]) Moteur.decor(U.doigt, M4.mul(M, M4.mul(M4.trs([0, .02, -.64], 0, 1, 0, s > 0 ? 0 : Math.PI), M4.trs([0, 0, 0], -o * .5)))); } else if (n === 1) Moteur.decor(U.pelle, loc(X, -.27, -.3, .14, -.1 - this.recul * .35)); else { const v = Souffle.on || Entree.S.tire && this.tas ? (Math.random() - .5) * .007 : 0; Moteur.decor([U.aspi, U.aspi2, U.aspi3][n - 2], loc(X + v, -.25 + v, -.38 - (Souffle.on ? .03 : 0), .10, .05, 1 + Gestes.g, v * 4)); }
  },
};
const DEG_ = Math.PI / 180;
