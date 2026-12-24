'use strict';
/* ------------------------------------------------------------------
   etat.js : la partie en cours, les améliorations, l'économie et la
   sauvegarde (navigateur + compte Claude quand il est disponible)
   ------------------------------------------------------------------ */
const AMELIO = {
  sac: { nom: 'Sac', desc: 'Nombre de briques transportées', cat: 'main', u: ' briques', niv: [{ v: 20, n: 'Sac en toile' }, { v: 40, p: 30, n: 'Sac à dos' }, { v: 80, p: 150, n: 'Hotte' }, { v: 200, p: 1400, n: 'Malle à roulettes' }, { v: 500, p: 22000, n: 'Sac sans fond' }, { v: 1500, p: 275000, n: 'Trou noir portatif' }] },
  outil: { nom: 'Ramassage', desc: 'Briques ramassées par seconde', cat: 'main', u: '/s', niv: [{ v: 2.4, n: 'Pince' }, { v: 6, p: 60, n: 'Pelle' }, { v: 16, p: 600, n: 'Aspirateur' }, { v: 42, p: 14000, n: 'Aspirateur géant' }, { v: 110, p: 250000, n: 'Ouragan' }] },
  pose: { nom: 'Pose', desc: 'Vitesse de construction', cat: 'main', u: '/s', niv: [{ v: 0, n: 'Au clic' }, { v: 3.2, p: 50, n: 'Main sûre', d: 'Restez appuyé pour poser en continu' }, { v: 4, p: 200, n: 'Œil du peintre', d: 'La bonne couleur est choisie toute seule' }, { v: 9, p: 800, n: 'Doigts agiles' }, { v: 26, p: 19500, n: 'Maître bâtisseur' }, { v: 70, p: 330000, n: 'Tornade de clacs' }] },
  bottes: { nom: 'Chaussures', desc: 'Vitesse de marche', cat: 'main', u: '', niv: [{ v: 1, n: 'Sabots' }, { v: 1.2, p: 90, n: 'Baskets' }, { v: 1.45, p: 1800, n: 'Patins' }, { v: 1.75, p: 51000, n: 'Bottes à ressort' }] },
  filtre: { nom: 'Filtre à couleurs', desc: 'N\'aspire que les couleurs utiles au plan en cours', cat: 'main', u: '', req: ['outil', 2], niv: [{ v: 0, n: 'Aucun' }, { v: 1, p: 1200, n: 'Filtre installé', d: 'Touche F pour l\'activer ou le couper' }] },
  lampe: { nom: 'Lampe frontale', desc: 'Pour explorer le sous-sol', cat: 'main', u: '', niv: [{ v: 0, n: 'Aucune' }, { v: 1, p: 1000, n: 'Lampe à dynamo' }] },
  stock: { nom: 'Tubes de stock', desc: 'Briques gardées par couleur', cat: 'atelier', u: '', niv: [{ v: 300, n: 'Tubes courts' }, { v: 1000, p: 120, n: 'Tubes doublés' }, { v: 4000, p: 3100, n: 'Tubes compressés' }, { v: 10000, p: 77000, n: 'Tubes infinis, ou presque' }] },
  peinture: { nom: 'Atelier peinture', desc: 'Briques peintes par seconde', cat: 'atelier', u: '/s', niv: [{ v: 2, n: 'Pinceau' }, { v: 6, p: 260, n: 'Rouleau' }, { v: 18, p: 6500, n: 'Pistolet' }, { v: 60, p: 105000, n: 'Arc-en-ciel industriel' }] },
  tapis: { nom: 'Convoyeurs', desc: 'Débit d\'un convoyeur', cat: 'atelier', u: ' briques/s', niv: [{ v: 0, n: 'Aucun' }, { v: 2, p: 300, n: 'Tapis à manivelle', d: 'Touche B pour les poser dans l\'entrepôt' }, { v: 6, p: 3600, n: 'Tapis motorisé' }, { v: 18, p: 42000, n: 'Tapis turbo' }] },
  griffe: { nom: 'Griffes automatiques', desc: 'Briques sorties du tas par griffe', cat: 'atelier', u: '/s', req: ['tapis', 1], niv: [{ v: 0, n: 'Aucune' }, { v: 1.2, p: 450, n: 'Griffe', d: 'À placer près du tas, sur un convoyeur' }, { v: 4, p: 6000, n: 'Griffe musclée' }, { v: 12, p: 68000, n: 'Griffe affamée' }] },
  trieur: { nom: 'Trieur', desc: 'Les griffes choisissent les couleurs utiles', cat: 'atelier', u: '', req: ['griffe', 1], niv: [{ v: 0, n: 'Aucun' }, { v: 1, p: 2800, n: 'Trieur optique' }] },
  quai: { nom: 'Quai d\'export', desc: 'Le surplus est vendu au lieu de finir au broyeur, et les machines ne s\'arrêtent plus', cat: 'atelier', u: ' €/brique', fin: true, niv: [{ v: 0, n: 'Fermé' }, { v: .3, p: 30000, n: 'Un quai' }, { v: 1, p: 120000, n: 'Un train' }, { v: 3, p: 420000, n: 'Un porte-conteneurs' }] },
  bancs: { nom: 'Bancs', desc: 'Les visiteurs restent plus longtemps', cat: 'musee', u: '', niv: [{ v: 0, n: 'Aucun' }, { v: .1, p: 140, n: '+10 % de revenus' }] },
  guides: { nom: 'Audioguides', desc: 'Votre voix, en douze langues', cat: 'musee', u: '', niv: [{ v: 0, n: 'Aucun' }, { v: .15, p: 2300, n: '+15 % de revenus' }] },
  cafe: { nom: 'Café de la Brique', desc: 'Croissants à tenons', cat: 'musee', u: '', niv: [{ v: 0, n: 'Fermé' }, { v: .2, p: 17500, n: '+20 % de revenus' }] },
  boutique: { nom: 'Boutique', desc: 'Sortie obligatoire par là', cat: 'musee', u: '', niv: [{ v: 0, n: 'Fermée' }, { v: .25, p: 86000, n: '+25 % de revenus' }] },
  affiches: { nom: 'Affiches dans le métro', desc: 'Plus de monde, donc plus de pourboires', cat: 'musee', u: '', niv: [{ v: 0, n: 'Aucune' }, { v: .15, p: 1400, n: '+15 % de revenus' }, { v: .35, p: 59000, n: '+35 % de revenus' }] },
};
const ROBOTS = {
  ramasse: { nom: 'Picot', role: 'Ramasseur', desc: 'Va chercher des briques dans la montagne et les livre à la trémie.', p: 500, k: 2.1, max: 6, col: 5 },
  peint: { nom: 'Gouache', role: 'Peintre', desc: 'Prépare tout seul les couleurs qui manquent pour le plan en cours.', p: 2500, k: 1, max: 1, col: 7 },
  pose: { nom: 'Clac', role: 'Monteur', desc: 'Pose des briques avec vous. Il vous laisse toujours la dernière.', p: 3800, k: 2.4, max: 4, col: 3 },
  livre: { nom: 'Carton', role: 'Livreur', desc: 'Prépare les commandes de briques en vrac dès que le stock le permet.', p: 8500, k: 1, max: 1, col: 6 },
  guide: { nom: 'Plumeau', role: 'Médiateur', desc: 'Accueille le public et récolte les pourboires. +8 % de revenus chacun.', p: 6500, k: 2.2, max: 3, col: 8 },
};
const ROBOT_UP = {
  vitesse: { nom: 'Roulement à billes', desc: 'Vitesse', niv: [{ v: 1 }, { v: 1.6, p: 1000 }, { v: 2.4, p: 12000 }, { v: 3.6, p: 125000 }] },
  capacite: { nom: 'Grand panier', desc: 'Charge et cadence', niv: [{ v: 1 }, { v: 2, p: 1400 }, { v: 4, p: 17500 }, { v: 9, p: 185000 }] },
  cerveau: { nom: 'Cerveau en briques', desc: 'Les ramasseurs visent les couleurs utiles', niv: [{ v: 0 }, { v: 1, p: 4700 }] },
};
const ZONES = {
  palettes: { nom: 'Hangar des palettes', p: 5500, desc: 'Des caisses pleines d\'une seule couleur.' },
  silo: { nom: 'Silo', p: 51000, desc: 'Trois silos : rouge, jaune, bleu. À plein débit.' },
  sous: { nom: 'Sous-sol', p: 95000, desc: 'Des briques transparentes brillent dans le noir.' },
  coffre: { nom: 'Chambre forte', p: 0, desc: 'Une porte ronde, un clavier, quatre chiffres.' },
};
const PRIX_SALLE = [0, 0, 1000, 4700, 16000, 42000, 95000, 200000, 380000, 650000]; // par numéro de salle ; 1 = accueil
const PRIX_SOCLES = 110, PRIX_NEF = 3000, PRIX_HALL = 3200000;
const PRIX_COUL = [0, .5, .5, .5, .5, 1.4, 1.4, 1.4, 1.4, 1.4, 1.4, 2.6, 2.6, 2.6, 4, 5, 8, 22];
/* rythme de la partie : plus un achat est cher, plus il se mérite */
const RYTHME = .3, merite = p => { if (p <= 300) return p; const q = p * Math.pow(p / 300, RYTHME), u = Math.pow(10, Math.floor(Math.log10(q)) - 1); return Math.round(q / u) * u; };
for (const a of [...Object.values(AMELIO), ...Object.values(ROBOT_UP)]) for (const n of a.niv) if (n.p) n.p = merite(n.p); for (const r of Object.values(ROBOTS)) r.p = merite(r.p); for (const z of Object.values(ZONES)) if (z.p) z.p = merite(z.p); for (let i = 2; i < 10; i++) PRIX_SALLE[i] = merite(PRIX_SALLE[i]);
const MIN_BRIQUES = 20000, MAX_BRIQUES = 1000000;
const CLE = 'musee-des-briques-1';

const PLAN = {}; PLANS.forEach((p, i) => { p.i = i; PLAN[p.id] = p; });
const cacheDecoupe = {};
function decoupePlan(id) { // découpe à la demande, gardée en mémoire
  if (cacheDecoupe[id]) return cacheDecoupe[id]; const p = PLAN[id] || (typeof Editeur !== 'undefined' && Editeur.plan(id)); if (!p) return null; const m = new Modele(p.ech || 1); p.f(m); const d = decoupe(m, p.opt || {}); d.id = id; let v = 0; for (let c = 1; c < NBC; c++) v += d.parCouleur[c] * RARETE[c]; d.valeur = v; return cacheDecoupe[id] = d;
}
/* chiffres de chaque plan, calculés d'avance (fiches.js) : rien à découper tant qu'on ne construit pas */
const fiches_ = {};
function fiche(id) { if (fiches_[id]) return fiches_[id]; const f = FICHES[id]; if (!f) return decoupePlan(id); const p = new Array(NBC).fill(0); for (const c in f[3]) p[c] = f[3][c]; return fiches_[id] = { n: f[0], valeur: f[1], dim: f[2], parCouleur: p }; }
const estNoel = () => { const d = new Date(); return (d.getMonth() === 11) || (d.getMonth() === 0 && d.getDate() <= 6); };

/* ---------- état d'une partie ---------- */
function neuf() {
  return { v: 1, cree: Date.now(), vu: Date.now(), t: 0, argent: 0, total: 0, poses: 0, ramasse: 0, sac: new Array(NBC).fill(0), stock: new Array(NBC).fill(0), pigment: new Array(NBC).fill(0), connues: [1, 2, 3, 4], up: Object.fromEntries(Object.keys(AMELIO).map(k => [k, 0])), rob: Object.fromEntries(Object.keys(ROBOTS).map(k => [k, 0])), rup: { vitesse: 0, capacite: 0, cerveau: 0 },
    depart: 100000, sol: false, vendues: 0, zones: {}, salles: [1, 1], socles: 3, nef: 0, hall: false, renom: 0, sorti: 0, canetons: [], brouillon: null, deco: Array.from({ length: 10 }, () => ({ mur: 0, sol: 0, lum: 0 })), oeuvres: [], reserve: [], faits: {}, secrets: [], chantier: { plan: 'canard', fait: [] }, jobs: [], commandes: [], clients: {}, livrees: 0, lettres: [], trouves: 0, or: 0, tapis: [], tuto: 0, filtre: true, tas: null, tasSous: null, coffre: 260, envie: { c: 1, fin: 0, suite: 180 }, prochCommande: 260, prochCamion: 960, picot: false, caisses: null, fin: false, creations: {}, jalons: {}, photos: 0, opt: { q: -1, son: .8, mus: .5, sens: 1, inv: false, fov: 72 } };
}
let E = neuf();
const niv = k => AMELIO[k].niv[E.up[k]], val = k => niv(k).v;
const cout = k => { const n = AMELIO[k].niv[E.up[k] + 1]; return n ? n.p : 0; };
const nbSac = () => { let s = 0; for (let i = 1; i < NBC; i++) s += E.sac[i]; return s; };
const capStock = () => val('stock');
const coutRobot = k => Math.round(ROBOTS[k].p * Math.pow(ROBOTS[k].k, Math.max(0, E.rob[k] - (k === 'ramasse' && E.picot ? 1 : 0))) / 10) * 10;
const rupv = k => ROBOT_UP[k].niv[E.rup[k]].v;
const nbFaits = () => Object.keys(E.faits).length, nbBase = () => Object.keys(E.faits).filter(i => !PLAN[i] || !PLAN[i].grand).length;
const SEUIL_XXL = [12, 24, 36, 46, 56]; // œuvres ordinaires à finir avant les grands formats de chaque rang

/* ---------- revenus ---------- */
const Eco = {
  base(id) { const d = fiche(id); return d ? Math.max(.5, d.valeur / 60) : 0; }, // euros par seconde
  conforts() { return 1 + val('bancs') + val('guides') + val('cafe') + val('boutique') + val('affiches') + E.rob.guide * .08 + (E.sol ? .5 : 0) + Histoire.bonusCanetons() + Eco.renommee(); }, renommee() { return Math.min(.5, E.renom / 4000); },
  /* bonus de salle : trois œuvres du même thème */
  themeSalle(s) { const n = {}; for (const o of E.oeuvres) if (o.s !== null && o.dev && Musee.salleDe(o.s) === s) { const p = PLAN[o.id]; if (p) n[p.theme] = (n[p.theme] || 0) + 1; } return n; },
  oeuvre(o) { if (!o.dev || o.s === null) return 0; let r = Eco.base(o.id); const p = PLAN[o.id], s = Musee.salleDe(o.s); if (p && s < 10 && (Eco._th[s] || (Eco._th[s] = Eco.themeSalle(s)))[p.theme] >= 3) r *= 1.25; if (s === 10) r *= 1.15; if (E.envie.fin > E.t && Eco.aCouleur(o.id, E.envie.c)) r *= 2; return r; },
  aCouleur(id, c) { const d = fiche(id); return d && d.parCouleur[c] >= d.n * .12; },
  _th: {}, total() { Eco._th = {}; let s = 0; for (const o of E.oeuvres) s += Eco.oeuvre(o); return Eco.rev = s * Eco.conforts() * (E.fin ? 2 : 1); }, rev: 0,
  gagne(n, brut) { E.argent += n; E.total += n; if (!brut) Interface.argent(n); },
  paie(n) { if (E.argent + .001 < n) { Son.refus(); Interface.toast('Il manque ' + euros(Math.ceil(n - E.argent)) + '.', 'non'); return false; } E.argent -= n; Son.caisse(); return true; },
  achete(k) { const a = AMELIO[k], n = a.niv[E.up[k] + 1]; if (!n) return false; if (a.fin && !E.fin || a.req && E.up[a.req[0]] < a.req[1]) return false; if (!Eco.paie(n.p)) return false; E.up[k]++; Interface.toast(`${a.nom} : ${n.n}${n.d ? '. ' + n.d : ''}`, 'oui'); Jeu.surAchat(k); Sauve.bientot(); return true; },
  robot(k) { if (E.rob[k] >= ROBOTS[k].max || !Eco.paie(coutRobot(k))) return false; E.rob[k]++; Robots.ajuste(true); Interface.toast(`${ROBOTS[k].nom} rejoint l'équipe !`, 'oui'); Son.robot(1.3); Sauve.bientot(); return true; },
  robotUp(k) { const n = ROBOT_UP[k].niv[E.rup[k] + 1]; if (!n || !Eco.paie(n.p)) return false; E.rup[k]++; Interface.toast(`${ROBOT_UP[k].nom} installé sur tous les robots.`, 'oui'); Son.robot(1.6); Sauve.bientot(); return true; },
};

/* ---------- plans disponibles ---------- */
const Catalogue = {
  ordre: null,
  liste() { // ordre d'apparition : par rang puis par taille
    if (Catalogue.ordre) return Catalogue.ordre; const n = p => fiche(p.id).n; return Catalogue.ordre = PLANS.filter(p => !p.noel && !p.grand && !SECRETS.includes(p.id) && !p.final).sort((a, b) => a.rang - b.rang || (a.id === 'canard' ? -1 : b.id === 'canard' ? 1 : 0) || n(a) - n(b)).map(p => p.id);
  },
  ouverts() { // les plans à briques rares attendent que l'on sache où les trouver
    const f = nbFaits(); if (!f) return ['canard']; const b = nbBase(), k = f * 10000 + b + (E.zones.sous ? 1000 : 0) + (E.zones.coffre ? 2000 : 0); if (Catalogue.cle === k) return Catalogue.pris; const N = 4 + Math.floor(b * 1.45), L = []; let n = 0; for (const id of Catalogue.liste()) { if (Catalogue.rare(id)) { if (Catalogue.faisable(id)) L.push(id); continue; } if (n++ >= N) break; L.push(id); } for (const p of PLANS) if (p.grand && Catalogue.dispo(p.id)) L.push(p.id); Catalogue.cle = k; return Catalogue.pris = L;
  },
  rare(id) { const q = fiche(id).parCouleur; return !!(q[16] || q[17]); },
  faisable(id) { const q = fiche(id).parCouleur; return !(q[16] && !E.zones.sous) && !(q[17] && !E.zones.coffre); },
  dispo(id) { const p = PLAN[id]; if (!p) return !!E.creations[id]; if (p.final) return E.hall; if (p.grand) return !!E.faits[p.grand] && nbBase() >= SEUIL_XXL[p.rang] && Catalogue.faisable(id); if (p.noel) return nbFaits() > 0 && (estNoel() || nbFaits() >= 14); if (SECRETS.includes(id)) return E.secrets.includes(id); return Catalogue.ouverts().includes(id); },
  tous() { return PLANS.filter(p => !p.final || E.hall); },
};
/* plans qu'on ne voit pas dans le catalogue tant qu'on ne les a pas trouvés */
const SECRETS = ['trex', 'licorne', 'pirate', 'diamant', 'phenix', 'hibou', 'cavalier'];

/* ---------- sauvegarde ---------- */
const Sauve = {
  t: 0, nuage: null, doc: null, pret: false,
  paquet() { E.vu = Date.now(); if (Jeu.commence) { const p = Joueur.p; E.lieu = [p[0], p[2], Joueur.yaw, p[1]].map(v => Math.round(v * 100) / 100); } if (typeof Monde3 !== 'undefined' && Monde3.tas) { E.tas = Monde3.tas.exporte(); E.mont = Monde3.tas.total; if (Monde3.tasSous) E.tasSous = Monde3.tasSous.exporte(); } return JSON.stringify(E, (k, v) => k[0] === '_' ? undefined : v); }, // les champs en _ sont des calculs, pas de la partie
  local() { try { const t = localStorage.getItem(CLE); return t ? JSON.parse(t) : null; } catch (e) { return null; } },
  ecrit(nuage) { if (!Jeu.commence) return; const t = Sauve.paquet(); try { localStorage.setItem(CLE, t); } catch (e) { } if (nuage && Sauve.doc && !Sauve.occupe && !Sauve.attend) { Sauve.occupe = true; Sauve.doc.set({ partie: t, vu: E.vu, t: E.t }).catch(() => { }).finally(() => Sauve.occupe = false); } Sauve.t = 0; },
  bientot() { Sauve.t = Math.max(Sauve.t, 17); },
  maj(dt) { Sauve.t += dt; Sauve.n = (Sauve.n || 0) + dt; if (Sauve.t > 20) { const n = Sauve.n > 90; if (n) Sauve.n = 0; Sauve.ecrit(n); } },
  /* partie rangée dans le compte Claude, pour la retrouver sur un autre appareil */
  async relie() { try { const c = window.claude; if (!c || !c.use) return null; const [db, u] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !u) return null; const id = await u.id(); if (!id) return null; const D = db.doc('data/users/' + id + '/partie'); let s = await D.get(); for (let i = 0; i < 3 && s.metadata && s.metadata.fromCache; i++) { await new Promise(r => setTimeout(r, 4000)); s = await D.get(); } if (s.metadata && s.metadata.fromCache) return null; Sauve.doc = D; if (!s.exists) return null; /* on n'écrit jamais là-bas sans avoir d'abord lu ce qui s'y trouve */ const d = s.data(); return d && d.partie ? JSON.parse(d.partie) : null; } catch (e) { return null; } },
  charge(o) { const n = neuf(); E = Object.assign(n, o); E.depart = o.depart || 0; E.up = Object.assign(neuf().up, o.up); E.rob = Object.assign(neuf().rob, o.rob); E.rup = Object.assign(neuf().rup, o.rup); E.opt = Object.assign(neuf().opt, o.opt); for (const k of ['sac', 'stock', 'pigment']) while (E[k].length < NBC) E[k].push(0); E.sorti = o.sorti || o.ramasse || 0; for (const q of E.oeuvres) for (const k in q) if (k[0] === '_' || k === 'saut') delete q[k]; E.oeuvres = E.oeuvres.filter(q => PLAN[q.id] || E.creations[q.id]); if (!PLAN[E.chantier.plan] && !E.creations[E.chantier.plan]) E.chantier = { plan: null, fait: [] }; },
  efface() { try { localStorage.removeItem(CLE); } catch (e) { } if (Sauve.doc) Sauve.doc.delete().catch(() => { }); },
};
