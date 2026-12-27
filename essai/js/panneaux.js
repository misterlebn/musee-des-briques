'use strict';
/* ------------------------------------------------------------------
   panneaux.js : tout ce qui est écrit ou peint dans le monde est dessiné
   dans une seule grande toile 2D, envoyée ensuite à la carte graphique
   ------------------------------------------------------------------ */
const Panneaux = (() => {
  const L = 2048, H = 4096, c = document.createElement('canvas'); c.width = L; c.height = H; const x = c.getContext('2d');
  let ex = 4, ey = 4, eh = 0;
  const FT = 'Anton, Impact, "Arial Narrow", sans-serif', FC = '"DM Sans", "Segoe UI", Arial, sans-serif';
  /* réserve une zone et y dessine ; renvoie les coordonnées de texture */
  function zone(w, h, dessin) {
    if (ex + w + 6 > L) { ex = 4; ey += eh + 6; eh = 0; } if (ey + h > H) { console.warn('panneaux : toile pleine'); ey = 4; }
    const r = { x: ex, y: ey, w, h, u0: ex / L, v0: ey / H, u1: (ex + w) / L, v1: (ey + h) / H }; ex += w + 6; eh = Math.max(eh, h);
    if (dessin) { x.save(); x.translate(r.x, r.y); x.beginPath(); x.rect(0, 0, w, h); x.clip(); dessin(x, w, h); x.restore(); } return r;
  }
  const petite = document.createElement('canvas');
  function maj(r, dessin) { petite.width = r.w; petite.height = r.h; const p = petite.getContext('2d'); p.clearRect(0, 0, r.w, r.h); dessin(p, r.w, r.h); Moteur.majSigne(petite, r.x, r.y); }
  /* le canard de la briqueterie : silhouette de jouet de bain */
  function canard(k, cx, cy, s, corps = '#FFC90A', bec = '#E2231A', oeil = '#1d1e22') {
    k.save(); k.translate(cx, cy); k.scale(s, s); k.fillStyle = corps; k.beginPath(); k.moveTo(-46, -8); k.quadraticCurveTo(-58, -30, -40, -26); k.quadraticCurveTo(-20, -14, -2, -16); k.quadraticCurveTo(-8, -28, -4, -40); k.arc(20, -42, 25, Math.PI * .95, Math.PI * 2.25); k.quadraticCurveTo(48, -6, 40, 12); k.quadraticCurveTo(28, 34, -8, 34); k.quadraticCurveTo(-46, 32, -46, -8); k.fill();
    k.fillStyle = bec; k.beginPath(); k.moveTo(42, -46); k.quadraticCurveTo(66, -48, 68, -37); k.quadraticCurveTo(60, -26, 41, -31); k.fill(); k.fillStyle = oeil; k.beginPath(); k.arc(27, -50, 4.6, 0, TAU); k.fill(); k.strokeStyle = 'rgba(0,0,0,.18)'; k.lineWidth = 5; k.lineCap = 'round'; k.beginPath(); k.moveTo(-24, 2); k.quadraticCurveTo(-6, 20, 16, 4); k.stroke(); k.restore();
  }
  function ajuste(k, t, w, taille, police, graisse = '') { let s = taille; do { k.font = `${graisse} ${s}px ${police}`; s -= 2; } while (k.measureText(t).width > w && s > 8); }
  function texteLignes(k, t, X, Y, w, lh) { const mots = t.split(' '); let l = ''; for (const m of mots) { if (k.measureText(l + m).width > w && l) { k.fillText(l.trim(), X, Y); Y += lh; l = ''; } l += m + ' '; } k.fillText(l.trim(), X, Y); return Y + lh; }
  /* usure : petites griffures transparentes pour les peintures anciennes */
  function use(k, w, h, n, graine) { const r = rng(graine); k.save(); k.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { k.globalAlpha = .25 + r() * .7; const a = r() * w, b = r() * h, s = 1 + r() * r() * 16; k.beginPath(); k.ellipse(a, b, s * (1 + r() * 3), s * .6, r() * 3, 0, TAU); k.fill(); } k.restore(); }
  const S = {}; // signes nommés
  function fabrique() {
    x.clearRect(0, 0, L, H); ex = 4; ey = 4; eh = 0; const C = i => COULEURS[i].hex;
    S.fresque = zone(1300, 450, (k, w, h) => { k.scale(w / 1500, h / 520); w = 1500; h = 520; k.fillStyle = '#efe5cf'; k.textAlign = 'center'; k.textBaseline = 'alphabetic'; k.font = `210px ${FT}`; k.fillText('BRIQUETERIE', 610, 215); k.font = `190px ${FT}`; k.fillText('CANARD & FILS', 610, 420); k.font = `600 40px ${FC}`; k.fillText('JOUETS EN BRIQUES  ·  MAISON FONDÉE EN 1954', 610, 492); canard(k, 1335, 300, 2.35, '#f0c24b', '#c8452f', '#4a2f22'); use(k, w, h, 620, 7); });
    S.logo = zone(256, 256, (k, w) => { canard(k, 118, 150, 1.9); });
    const plaque = (t, fond, encre, w = 512, h = 112) => zone(w, h, (k, W, HH) => { k.fillStyle = fond; k.beginPath(); k.roundRect(2, 2, W - 4, HH - 4, 14); k.fill(); k.fillStyle = encre; k.textAlign = 'center'; k.textBaseline = 'middle'; ajuste(k, t, W - 44, HH * .66, FT); k.fillText(t, W / 2, HH * .53); });
    S.atelier = plaque('ATELIER', C(1), '#fff'); S.entrepot = plaque('ENTREPÔT', C(3), '#fff'); S.musee = plaque('MUSÉE', C(2), '#1d1e22'); S.tremie = plaque('DÉPOSEZ VOS BRIQUES ICI', C(2), '#1d1e22', 640, 104); S.broyeur = plaque('BROYEUR À PIGMENTS', C(1), '#fff', 560, 96); S.peinture = plaque('ATELIER PEINTURE', C(7), '#fff', 560, 96); S.envoi = plaque('QUAI D\'ENVOI', C(6), '#fff', 480, 96); S.robots = plaque('ROBOTS', '#1d1e22', C(2), 400, 96); S.outils = plaque('OUTILS', '#1d1e22', '#fff', 400, 96); S.plans = plaque('PLANS', C(3), '#fff', 400, 96); S.stock = plaque('STOCK', '#1d1e22', '#fff', 400, 88);
    S.palettes = plaque('HANGAR DES PALETTES', C(5), '#fff', 640, 104); S.silo = plaque('SILO', C(6), '#fff', 400, 104); S.enseigne = plaque('LE MUSÉE DES BRIQUES', '#1d1e22', C(2), 900, 120); S.borne = plaque('CAMION', C(6), '#fff', 300, 96); S.decol = plaque('DÉCOLORANT', '#F3F3EE', C(3), 480, 96); S.sous = plaque('SOUS-SOL', '#1d1e22', C(16), 480, 104); S.coffre = plaque('CHAMBRE FORTE', '#1d1e22', C(17), 560, 104); S.commandes = plaque('COMMANDES', C(8), '#1d1e22', 480, 96);
    S.quai = [1, 2].map(n => zone(200, 200, k => { k.fillStyle = '#f3f3ee'; k.beginPath(); k.arc(100, 100, 96, 0, TAU); k.fill(); k.fillStyle = '#1d1e22'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = `150px ${FT}`; k.fillText(n, 100, 108); }));
    const affiche = (fond, d) => zone(300, 420, (k, w, h) => { k.fillStyle = fond; k.fillRect(0, 0, w, h); d(k, w, h); k.strokeStyle = 'rgba(0,0,0,.12)'; k.lineWidth = 6; k.strokeRect(3, 3, w - 6, h - 6); });
    S.aff1 = affiche(C(2), (k, w) => { k.fillStyle = '#1d1e22'; k.textAlign = 'center'; k.font = `40px ${FT}`; k.fillText('JOURS SANS MARCHER', w / 2, 60); k.fillText('PIEDS NUS SUR', w / 2, 106); k.fillText('UNE BRIQUE', w / 2, 152); k.fillStyle = '#fff'; k.fillRect(70, 184, 160, 180); k.fillStyle = C(1); k.font = `160px ${FT}`; k.fillText('0', w / 2, 338); });
    S.aff2 = affiche('#f3f3ee', (k, w) => { k.fillStyle = C(1); k.beginPath(); k.moveTo(w / 2, 40); k.lineTo(w - 40, 230); k.lineTo(40, 230); k.closePath(); k.fill(); k.fillStyle = '#fff'; k.beginPath(); k.moveTo(w / 2, 84); k.lineTo(w - 78, 210); k.lineTo(78, 210); k.closePath(); k.fill(); let i = 0; for (const [a, b, r] of [[120, 178, .3], [150, 150, -.4], [176, 188, .2], [142, 196, 0]]) { k.save(); k.translate(a, b); k.rotate(r); k.fillStyle = [C(1), C(3), C(2), C(6)][i++]; k.fillRect(-16, -9, 32, 18); k.restore(); } k.fillStyle = '#1d1e22'; k.textAlign = 'center'; k.font = `44px ${FT}`; k.fillText('RISQUE', w / 2, 290); k.fillText('D\'AVALANCHE', w / 2, 338); k.font = `600 21px ${FC}`; k.fillText('Creusez par le bas : c\'est drôle', w / 2, 384); });
    S.aff3 = affiche(C(3), (k, w) => { canard(k, 140, 170, 1.55, '#FFC90A'); k.fillStyle = '#fff'; k.textAlign = 'center'; k.font = `54px ${FT}`; k.fillText('CLAC, C\'EST', w / 2, 300); k.fillText('ENCORE MIEUX', w / 2, 358); k.font = `600 21px ${FC}`; k.fillText('Canard & Fils, depuis 1954', w / 2, 396); });
    S.aff4 = affiche(C(8), (k, w) => { k.fillStyle = '#1d1e22'; k.textAlign = 'center'; k.font = `62px ${FT}`; k.fillText('VISITEZ', w / 2, 84); k.fillText('LE MUSÉE', w / 2, 150); const g = [C(1), C(2), C(3), C(6), C(5), C(7)]; for (let r = 0; r < 5; r++) for (let i = 0; i < 5 - r; i++) { k.fillStyle = g[(r * 2 + i) % 6]; k.fillRect(46 + r * 21 + i * 42, 340 - r * 34, 40, 32); k.fillRect(52 + r * 21 + i * 42, 334 - r * 34, 10, 6); k.fillRect(70 + r * 21 + i * 42, 334 - r * 34, 10, 6); } k.fillStyle = '#1d1e22'; k.font = `600 21px ${FC}`; k.fillText('Entrée par la rue. Sortie par la boutique.', w / 2, 398, 270); });
    S.bande = zone(512, 64, (k, w, h) => { for (let i = -2; i < 18; i++) { k.fillStyle = i & 1 ? '#1d1e22' : '#F6B90A'; k.beginPath(); k.moveTo(i * 32, h); k.lineTo(i * 32 + 32, h); k.lineTo(i * 32 + 64, 0); k.lineTo(i * 32 + 32, 0); k.fill(); } });
    S.fleche = zone(256, 128, (k) => { k.fillStyle = '#f3e9c8'; k.beginPath(); k.moveTo(10, 44); k.lineTo(150, 44); k.lineTo(150, 8); k.lineTo(246, 64); k.lineTo(150, 120); k.lineTo(150, 84); k.lineTo(10, 84); k.fill(); use(k, 256, 128, 40, 3); });
    S.facade = zone(1000, 165, (k, w, h) => { const t = 'MUSÉE DES BRIQUES', g = [1, 2, 3, 6, 5, 7, 8, 9]; k.font = `136px ${FT}`; k.textBaseline = 'middle'; let X = 20, j = 0; for (const ch of t) { const l = k.measureText(ch).width; if (ch !== ' ') { k.fillStyle = C(g[j++ % g.length]); k.fillText(ch, X, h / 2 + 8); } X += l + 10; } });
    S.accueil = plaque('BILLETTERIE', C(1), '#fff', 480, 100); S.boutique = plaque('BOUTIQUE', C(2), '#1d1e22', 420, 100); S.cafe = plaque('CAFÉ DE LA BRIQUE', C(6), '#fff', 560, 100); S.reception = plaque('DIRECTION', '#1d1e22', '#fff', 400, 88); S.hall = plaque('GRAND HALL', C(2), '#1d1e22', 560, 104); S.hangar = plaque('HANGAR DES GÉANTS', C(5), '#fff', 720, 104);
    S.bientot = zone(560, 200, (k, w, h) => { k.fillStyle = '#f3f3ee'; k.fillRect(0, 0, w, h); k.fillStyle = '#1d1e22'; k.textAlign = 'center'; k.font = `74px ${FT}`; k.fillText('AILE À OUVRIR', w / 2, 92); k.font = `600 30px ${FC}`; k.fillText('Approchez-vous pour lancer les travaux', w / 2, 150); });
    // étiquettes vivantes : stock par couleur, cartels des œuvres, écrans
    S.tube = []; for (let i = 1; i < NBC; i++) S.tube[i] = zone(150, 72);
    S.cartel = []; for (let i = 0; i < 81; i++) S.cartel[i] = zone(204, 74);
    S.ecran = zone(420, 220); S.ecranTas = zone(420, 220); S.pigment = []; for (let i = 1; i < 16; i++) S.pigment[i] = zone(110, 60);
    S.photo = [0, 1, 2, 3].map(i => zone(336, 224, (k, w, h) => { const [f, c1, b1] = [[C(9), C(2), C(1)], [C(8), C(7), C(2)], [C(2), C(3), C(5)], [C(6), C(8), C(4)]][i]; k.fillStyle = f; k.fillRect(0, 0, w, h); canard(k, w / 2 - 14, h / 2 + 12, 1.75, c1, b1); })); // quatre canards, en attendant les photos du joueur
    S.salle = []; for (let i = 0; i < 10; i++) S.salle[i] = zone(402, 80); S.geant = GEANTS.map(() => zone(420, 216));
    S.reste = H - ey - eh; Moteur.envoiSignes(c); c.width = c.height = 4;
  }
  function etiquetteTube(i, n, max) { const k0 = COULEURS[i]; maj(S.tube[i], (k, w, h) => { k.fillStyle = '#17181b'; k.fillRect(0, 0, w, h); k.fillStyle = k0.hex; k.fillRect(0, 0, w, 14); k.fillStyle = '#fff'; k.textAlign = 'center'; k.textBaseline = 'middle'; ajuste(k, nf(n), w - 14, 42, FT); k.fillText(nf(n), w / 2, 46); }); }
  function cartel(i, nom, n, theme, rev) { maj(S.cartel[i], (k, w, h) => { k.fillStyle = '#fbfaf5'; k.fillRect(0, 0, w, h); if (!nom) return; k.fillStyle = COULEURS[theme].hex; k.fillRect(0, 0, 9, h); k.fillStyle = '#1d1e22'; k.textBaseline = 'alphabetic'; ajuste(k, nom.toUpperCase(), w - 28, 28, FT); k.fillText(nom.toUpperCase(), 19, 35); k.font = `600 15px ${FC}`; k.fillStyle = '#55585e'; k.fillText(`${nf(n)} briques  ·  ${rev}`, 19, 60); }); }
  function salle(i, nom, col) { maj(S.salle[i], (k, w, h) => { k.fillStyle = col; k.beginPath(); k.roundRect(2, 2, w - 4, h - 4, 12); k.fill(); k.fillStyle = ['#FFC90A', '#F3F3EE', '#FF7DB4', '#55B4F2', '#F0D6A2', '#A4D312'].includes(col) ? '#1d1e22' : '#fff'; k.textAlign = 'center'; k.textBaseline = 'middle'; ajuste(k, nom.toUpperCase(), w - 30, 50, FT); k.fillText(nom.toUpperCase(), w / 2, h * .54); }); }
  function ecran(r, l1, l2, col) { maj(r, (k, w, h) => { k.fillStyle = '#0c1a33'; k.fillRect(0, 0, w, h); k.strokeStyle = 'rgba(120,180,255,.16)'; for (let i = 0; i < w; i += 20) { k.beginPath(); k.moveTo(i, 0); k.lineTo(i, h); k.stroke(); } for (let i = 0; i < h; i += 20) { k.beginPath(); k.moveTo(0, i); k.lineTo(w, i); k.stroke(); } k.textAlign = 'center'; k.fillStyle = col || '#FFC90A'; ajuste(k, l1, w - 40, 104, FT); k.fillText(l1, w / 2, 122); k.fillStyle = '#cfe2ff'; ajuste(k, l2, w - 40, 32, FC, '600'); k.fillText(l2, w / 2, 178); }); }
  function pigment(i, n) { maj(S.pigment[i], (k, w, h) => { k.fillStyle = '#17181b'; k.fillRect(0, 0, w, h); k.fillStyle = COULEURS[i].hex; k.fillRect(0, h - 10, w, 10); k.fillStyle = '#fff'; k.textAlign = 'center'; k.textBaseline = 'middle'; ajuste(k, nf(n), w - 10, 34, FT); k.fillText(nf(n), w / 2, 27); }); }
  function photo(i, img) { maj(S.photo[i], (k, w, h) => { k.drawImage(img, 0, 0, w, h); }); }
  /* pose un panneau : coin haut gauche, vecteur droite, vecteur bas */
  function pose(g, r, a, d, b, lum = 0, hex = '#ffffff') { g.s(14, hex, { lum }); const n = V.norm(V.cross(b, d)); g.col[3] = Math.round(clamp(lum, 0, 1) * 255); g.quad(V.add(a, b), V.add(V.add(a, b), d), V.add(a, d), a, [[r.u0, r.v1], [r.u1, r.v1], [r.u1, r.v0], [r.u0, r.v0]], n); }
  return { fabrique, S, pose, etiquetteTube, cartel, salle, ecran, pigment, photo, canard, zone };
})();
/* nombres à la française */
const nf = n => { n = Math.floor(n); if (n >= 1e9) return (n / 1e9).toFixed(2).replace('.', ',') + ' Md'; if (n >= 1e7) return (n / 1e6).toFixed(1).replace('.', ',') + ' M'; return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f'); };
const euros = n => n > 0 && n < 100 && n % 1 ? n.toFixed(1).replace('.', ',') + ' €' : nf(n) + ' €';
