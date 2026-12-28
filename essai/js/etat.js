'use strict';
/* ------------------------------------------------------------------
   etat.js : la partie en cours, les améliorations, l'économie et la
   sauvegarde (navigateur + compte Claude quand il est disponible)
   ------------------------------------------------------------------ */
const AMELIO = {
  sac: { nom: 'Sac', desc: 'Nombre de briques transportées', aide: "Plus il est grand, moins vous faites d'allers-retours jusqu'à la trémie jaune. Un sac plein bloque le ramassage.", cat: 'main', u: ' briques', niv: [{ v: 20, n: 'Sac en toile' }, { v: 40, p: 30, n: 'Sac à dos' }, { v: 80, p: 150, n: 'Hotte' }, { v: 200, p: 1400, n: 'Malle à roulettes' }, { v: 500, p: 22000, n: 'Sac sans fond' }, { v: 1500, p: 275000, n: 'Trou noir portatif' }] },
  outil: { nom: 'Ramassage', desc: 'Briques ramassées par seconde', aide: "C'est ce que vous tenez en main. À partir de l'aspirateur, maintenez le clic : il ratisse aussi plus large et de plus loin.", cat: 'main', u: '/s', niv: [{ v: 2.4, n: 'Pince' }, { v: 6, p: 60, n: 'Pelle' }, { v: 16, p: 600, n: 'Aspirateur' }, { v: 42, p: 14000, n: 'Aspirateur géant' }, { v: 110, p: 250000, n: 'Ouragan' }] },
  pose: { nom: 'Pose', desc: 'Vitesse de construction', aide: 'Agit sur le plateau de construction. Sans elle, un clic pose une brique. Ensuite, il suffit de rester appuyé.', cat: 'main', u: '/s', niv: [{ v: 0, n: 'Au clic' }, { v: 3.2, p: 50, n: 'Main sûre', d: 'Restez appuyé pour poser en continu' }, { v: 4, p: 200, n: 'Œil du peintre', d: 'La bonne couleur est choisie toute seule' }, { v: 9, p: 800, n: 'Doigts agiles' }, { v: 26, p: 19500, n: 'Maître bâtisseur' }, { v: 70, p: 330000, n: 'Tornade de clacs' }] },
  bottes: { nom: 'Chaussures', desc: 'Vitesse de marche', aide: 'Vous marchez et courez plus vite, partout : entrepôt, atelier et musée.', cat: 'main', u: ' fois la vitesse de départ', niv: [{ v: 1, n: 'Sabots' }, { v: 1.2, p: 90, n: 'Baskets' }, { v: 1.45, p: 1800, n: 'Patins' }, { v: 1.75, p: 51000, n: 'Bottes à ressort' }] },
  filtre: { nom: 'Filtre à couleurs', desc: 'N\'aspire que les couleurs utiles au plan en cours', aide: "Ne sert qu'avec votre aspirateur, pour ne pas remplir le sac de couleurs inutiles. Sans plan en cours, ou si la montagne n'a plus ces couleurs, il laisse tout passer.", cat: 'main', u: '', req: ['outil', 2], niv: [{ v: 0, n: 'Aucun' }, { v: 1, p: 1200, n: 'Filtre installé', d: 'Touche F pour l\'activer ou le couper' }] },
  lampe: { nom: 'Lampe frontale', desc: 'Pour explorer le sous-sol', aide: "Éclaire devant vous dans les endroits sombres. Inutile avant d'avoir ouvert le sous-sol.", cat: 'main', u: '', niv: [{ v: 0, n: 'Aucune' }, { v: 1, p: 1000, n: 'Lampe à dynamo' }] },
  stock: { nom: 'Tubes de stock', desc: 'Briques gardées par couleur', aide: 'Limite pour chaque couleur. Au-delà, les briques deviennent du pigment. Agrandissez avant de lancer une grande œuvre.', cat: 'atelier', u: '', niv: [{ v: 300, n: 'Tubes courts' }, { v: 1000, p: 120, n: 'Tubes doublés' }, { v: 4000, p: 3100, n: 'Tubes compressés' }, { v: 10000, p: 77000, n: 'Tubes infinis, ou presque' }] },
  peinture: { nom: 'Atelier peinture', desc: 'Briques peintes par seconde', aide: "Les couleurs absentes de la montagne se fabriquent ici : une brique blanche et deux pigments. Plus c'est rapide, moins vous attendez.", cat: 'atelier', u: '/s', niv: [{ v: 2, n: 'Pinceau' }, { v: 6, p: 260, n: 'Rouleau' }, { v: 18, p: 6500, n: 'Pistolet' }, { v: 60, p: 105000, n: 'Arc-en-ciel industriel' }] },
  tapis: { nom: 'Convoyeurs', desc: 'Débit d\'un convoyeur', aide: "Un convoyeur transporte les briques jusqu'à la trémie sans vous. Versez-y votre sac, ou placez une griffe à côté.", cat: 'atelier', u: ' briques/s', niv: [{ v: 0, n: 'Aucun' }, { v: 2, p: 300, n: 'Tapis à manivelle', d: 'Touche B pour les poser dans l\'entrepôt' }, { v: 6, p: 3600, n: 'Tapis motorisé' }, { v: 18, p: 42000, n: 'Tapis turbo' }] },
  griffe: { nom: 'Griffes automatiques', desc: 'Briques sorties du tas par griffe', aide: "Elle travaille toute seule, même quand vous êtes au musée. Il faut un convoyeur qui l'emmène à la trémie. Le débit affiché vaut pour chaque griffe posée.", cat: 'atelier', u: '/s', req: ['tapis', 1], niv: [{ v: 0, n: 'Aucune' }, { v: 1.2, p: 450, n: 'Griffe', d: 'À placer près du tas, sur un convoyeur' }, { v: 4, p: 6000, n: 'Griffe musclée' }, { v: 12, p: 68000, n: 'Griffe affamée' }] },
  trieur: { nom: 'Trieur', desc: 'Les griffes choisissent les couleurs utiles', aide: "Évite de remplir les tubes de couleurs dont le plan n'a pas besoin. Sans plan en cours, les griffes prennent tout.", cat: 'atelier', u: '', req: ['griffe', 1], niv: [{ v: 0, n: 'Aucun' }, { v: 1, p: 2800, n: 'Trieur optique' }] },
  usine: { nom: 'Pièces de convoyeur', desc: 'Trier, croiser, partager et compter', aide: "L'aiguilleur envoie une couleur sur le côté, le pont fait croiser deux lignes. Le répartiteur partage une ligne et le compteur affiche les briques par minute.", cat: 'atelier', u: '', req: ['tapis', 1], niv: [{ v: 0, n: 'Aucune' }, { v: 1, p: 1500, n: 'Aiguilleur et pont', d: 'Touche B, puis 4 ou 5' }, { v: 2, p: 5000, n: 'Répartiteur et compteur', d: 'Touche B, puis 6 ou 7' }] },
  grue: { nom: 'Grue du camion', desc: 'Déplace les livraisons vers la zone de votre choix', aide: "Touche B, puis 8, pour choisir la zone. À partir du deuxième niveau, elle pioche aussi dans la montagne entre deux camions.", cat: 'atelier', u: ' briques à chaque prise', niv: [{ v: 0, n: 'Aucune' }, { v: 120, p: 4500, n: 'Grue d\'occasion', d: 'Touche B, puis 8, pour choisir où elle dépose' }, { v: 320, p: 22000, n: 'Grue de chantier' }, { v: 900, p: 75000, n: 'Grue de port' }] },
  monte: { nom: 'Monte-charge', desc: 'Envoie les briques du sous-sol au stock', aide: "Videz-y votre sac sans remonter, ou amenez-y un convoyeur. Les tas du sous-sol se remplissent aussi plus vite.", cat: 'atelier', u: ' briques/s', zone: 'sous', niv: [{ v: 0, n: 'Aucun' }, { v: 6, p: 12000, n: 'Monte-charge à main', d: 'Au sous-sol, en face des tas' }, { v: 20, p: 34000, n: 'Monte-charge électrique' }, { v: 60, p: 90000, n: 'Ascenseur express' }] },
  quai: { nom: 'Quai d\'export', desc: 'Le surplus est vendu au lieu de finir au broyeur, et les machines ne s\'arrêtent plus', aide: "Une fois les tubes et le pigment remplis, chaque brique en trop est vendue à ce prix. C'est le moyen de vider la montagne.", cat: 'atelier', u: ' €/brique', fin: true, niv: [{ v: 0, n: 'Fermé' }, { v: .3, p: 30000, n: 'Un quai' }, { v: 1, p: 120000, n: 'Un train' }, { v: 3, p: 420000, n: 'Un porte-conteneurs' }] },
  bancs: { nom: 'Bancs', desc: 'Les visiteurs restent plus longtemps devant les œuvres', aide: 'Vous les voyez apparaître dans la nef, puis dans toutes les salles ouvertes. Le bonus vaut pour toutes les œuvres dévoilées.', cat: 'musee', u: '', niv: [{ v: 0, n: 'Aucun' }, { v: .1, p: 140, n: 'Bancs en bois, +10 %' }, { v: .13, p: 4200, n: 'Banquettes de velours, +13 %' }, { v: .18, p: 52000, n: 'Salons et lampadaires, +18 %' }] },
  plantes: { nom: 'Plantes en briques', desc: 'De la verdure qui ne fane jamais', aide: 'Des pots dans les coins, puis des bacs de fleurs, puis de vrais arbres. Elles poussent dans la nef et dans toutes les salles ouvertes.', cat: 'musee', u: '', niv: [{ v: 0, n: 'Aucune' }, { v: .04, p: 420, n: 'Pots, +4 %' }, { v: .08, p: 7600, n: 'Bacs de fleurs, +8 %' }, { v: .14, p: 78000, n: 'Arbres, +14 %' }] },
  tableaux: { nom: 'Tableaux en briques', desc: 'Des mosaïques accrochées aux murs', aide: 'Douze motifs différents. Chaque niveau en accroche de nouveaux, jusqu\'aux deux fresques géantes de la nef et du Grand Hall.', cat: 'musee', u: '', niv: [{ v: 0, n: 'Aucun' }, { v: .05, p: 900, n: 'Dans la nef, +5 %' }, { v: .1, p: 14000, n: 'Un par salle, +10 %' }, { v: .16, p: 92000, n: 'Sur tous les murs, +16 %' }, { v: .24, p: 330000, n: 'Fresques géantes, +24 %' }] },
  dorures: { nom: 'Grand apparat', desc: 'Le musée se met sur son trente et un', aide: 'Un tapis rouge, puis des cordons autour des grands socles, puis des guirlandes de briques lumineuses au-dessus de la nef.', cat: 'musee', u: '', niv: [{ v: 0, n: 'Rien' }, { v: .04, p: 2600, n: 'Tapis rouge, +4 %' }, { v: .08, p: 26000, n: 'Cordons dorés, +8 %' }, { v: .14, p: 150000, n: 'Guirlandes, +14 %' }] },
  guides: { nom: 'Audioguides', desc: 'Votre voix, en douze langues', aide: "Augmente les revenus de toutes les œuvres dévoilées. S'ajoute aux autres conforts.", cat: 'musee', u: '', niv: [{ v: 0, n: 'Aucun' }, { v: .15, p: 2300, n: '+15 % de revenus' }] },
  cafe: { nom: 'Café de la Brique', desc: 'Croissants à tenons', aide: "Augmente les revenus de toutes les œuvres dévoilées. S'ajoute aux autres conforts.", cat: 'musee', u: '', niv: [{ v: 0, n: 'Fermé' }, { v: .2, p: 17500, n: '+20 % de revenus' }] },
  boutique: { nom: 'Boutique', desc: 'Sortie obligatoire par là', aide: "Augmente les revenus de toutes les œuvres dévoilées. S'ajoute aux autres conforts.", cat: 'musee', u: '', niv: [{ v: 0, n: 'Fermée' }, { v: .25, p: 86000, n: '+25 % de revenus' }] },
  navette: { nom: 'Navettes du hangar', desc: 'Portent vos briques au géant en cours, sans vous', aide: "Elles puisent dans votre stock et laissent toujours de quoi finir le plan de l'atelier. Une couleur absente est peinte sur place : une brique blanche et 3 €.", cat: 'musee', u: ' briques/s', hg: true, niv: [{ v: 0, n: 'Aucune' }, { v: 6, p: 24000, n: 'Une navette' }, { v: 25, p: 140000, n: 'Deux navettes' }, { v: 90, p: 480000, n: 'Un essaim' }] },
  affiches: { nom: 'Affiches dans le métro', desc: 'Plus de monde, donc plus de pourboires', aide: 'Augmente les revenus et fait venir plus de visiteurs dans les salles.', cat: 'musee', u: '', niv: [{ v: 0, n: 'Aucune' }, { v: .15, p: 1400, n: '+15 % de revenus' }, { v: .35, p: 59000, n: '+35 % de revenus' }] },
};
const ROBOTS = {
  ramasse: { nom: 'Picot', role: 'Ramasseur', desc: 'Va chercher des briques dans la montagne et les livre à la trémie.', aide: "Il fait les trajets à votre place. Chaque Picot en plus ajoute la même quantité de briques. Son prix monte à chaque achat.", p: 500, k: 2.1, max: 6, col: 5 },
  peint: { nom: 'Gouache', role: 'Peintre', desc: 'Prépare tout seul les couleurs qui manquent pour le plan en cours.', aide: "Il lance la peinture dès qu'il manque une couleur, si les pigments et les briques blanches sont en stock. Il ne découvre pas de nouvelle recette.", p: 2500, k: 1, max: 1, col: 7 },
  pose: { nom: 'Clac', role: 'Monteur', desc: 'Pose des briques avec vous. Il vous laisse toujours la dernière.', aide: "Il construit pendant que vous faites autre chose, tant que les bonnes couleurs sont en stock. La dernière brique attend votre clic.", p: 3800, k: 2.4, max: 4, col: 3 },
  livre: { nom: 'Carton', role: 'Livreur', desc: 'Prépare les commandes de briques en vrac dès que le stock le permet.', aide: "Seulement pour les commandes que vous avez acceptées. Les briques partent de votre stock et l'argent arrive tout seul.", p: 8500, k: 1, max: 1, col: 6 },
  lave: { nom: 'Savon', role: 'Blanchisseur', desc: 'Porte du rouge, du jaune et du bleu des silos au décolorant, sans s\'arrêter.', aide: "Le blanc arrive tout seul dans votre stock. Savon se repose quand le tube blanc est plein. Il travaille au Silo, qui doit être ouvert.", p: 14000, k: 1, max: 1, col: 9, zone: 'silo' },
  archi: { nom: 'Équerre', role: 'Architecte', desc: 'Envoie l\'œuvre finie au musée et choisit le plan suivant.', aide: "Le plateau n'attend plus jamais. Il laisse quinze secondes pour choisir vous-même. Le second pose aussi la dernière brique avec Clac.", p: 9000, k: 6, max: 2, col: 3 },
  expo: { nom: 'Ruban', role: 'Commissaire', desc: 'Dévoile les œuvres à votre place et touche la prime.', aide: "Il coupe le ruban de chaque œuvre livrée, même quand vous êtes à l'autre bout de l'entrepôt.", p: 7000, k: 1, max: 1, col: 1 },
  achat: { nom: 'Klaxon', role: 'Acheteur', desc: 'Fait venir un camion quand la montagne s\'épuise.', aide: "Il ne dépense jamais plus d'un quart de votre argent. Avec une grue et des griffes, l'entrepôt tourne tout seul.", p: 20000, k: 1, max: 1, col: 2 },
  guide: { nom: 'Plumeau', role: 'Médiateur', desc: 'Accueille le public et récolte les pourboires. +8 % de revenus chacun.', aide: "Le bonus est permanent, et il ramasse les pièces que les visiteurs laissent par terre.", p: 6500, k: 2.2, max: 3, col: 8 },
};
const ROBOT_UP = {
  vitesse: { nom: 'Roulement à billes', desc: 'Vitesse', aide: "Tous les robots se déplacent plus vite, donc font plus de voyages.", niv: [{ v: 1 }, { v: 1.6, p: 1000 }, { v: 2.4, p: 12000 }, { v: 3.6, p: 125000 }] },
  capacite: { nom: 'Grand panier', desc: 'Charge et cadence', aide: "Picot porte plus de briques à chaque voyage et Clac en pose davantage par seconde.", niv: [{ v: 1 }, { v: 2, p: 1400 }, { v: 4, p: 17500 }, { v: 9, p: 185000 }] },
  cerveau: { nom: 'Cerveau en briques', desc: 'Les ramasseurs visent les couleurs utiles', aide: "Picot choisit d'abord les couleurs que le plan réclame. Sans plan en cours, il prend tout.", niv: [{ v: 0 }, { v: 1, p: 4700 }] },
};
const ZONES = {
  palettes: { nom: 'Hangar des palettes', p: 5500, desc: 'Des caisses pleines d\'une seule couleur.' },
  silo: { nom: 'Silo', p: 51000, desc: 'Trois silos : rouge, jaune, bleu. Et un décolorant qui en fait du blanc.' },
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

const PLAN = {}; PLANS.forEach((p, i) => { p.i = i; PLAN[p.id] = p; }); for (const p of GEANTS) PLAN[p.id] = p;
/* pourquoi une amélioration ne s'achète pas encore */
const verrou = a => a.zone && !E.zones[a.zone] ? `Ouvrez d'abord : ${ZONES[a.zone].nom}` : a.hg && !E.hg.ouvert ? 'Ouvrez d\'abord le hangar des géants' : a.fin && !E.fin ? 'Après la dernière commande' : a.req && E.up[a.req[0]] < a.req[1] ? `Demande : ${AMELIO[a.req[0]].niv[a.req[1]].n}` : '';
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
  return { v: 1, cree: Date.now(), vu: Date.now(), t: 0, argent: 0, total: 0, poses: 0, ramasse: 0, sac: new Array(NBC).fill(0), stock: new Array(NBC).fill(0), pigment: new Array(NBC).fill(0), decol: 0, grue: { x: 8, z: 26, n: 0, d: 0, m: 1 }, conseils: [], livr: 0, route: null, connues: [1, 2, 3, 4], up: Object.fromEntries(Object.keys(AMELIO).map(k => [k, 0])), rob: Object.fromEntries(Object.keys(ROBOTS).map(k => [k, 0])), rup: { vitesse: 0, capacite: 0, cerveau: 0 },
    depart: 100000, sol: false, vendues: 0, zones: {}, salles: [1, 1], socles: 3, nef: 0, hall: false, renom: 0, sorti: 0, canetons: [], brouillon: null, deco: Array.from({ length: 10 }, () => ({ mur: 0, sol: 0, lum: 0 })), oeuvres: [], reserve: [], faits: {}, primes: {}, secrets: [], chantier: { plan: 'canard', fait: [] }, jobs: [], commandes: [], clients: {}, livrees: 0, lettres: [], trouves: 0, or: 0, tapis: [], tuto: 0, filtre: true, tas: null, tasSous: null, coffre: 260, envie: { c: 1, fin: 0, suite: 180 }, prochCommande: 260, prochCamion: 960, picot: false, caisses: null, fin: false, pub: 0, vern: { fin: 0, suite: 0 }, auto: { archi: true, expo: true, achat: true }, hg: { ouvert: false, s: {} }, creations: {}, jalons: {}, photos: 0, opt: { q: -1, son: .8, mus: .5, sens: 1, inv: false, fov: 72 } };
}
let E = neuf();
const niv = k => AMELIO[k].niv[E.up[k]], val = k => niv(k).v;
const cout = k => { const n = AMELIO[k].niv[E.up[k] + 1]; return n ? n.p : 0; };
const nbSac = () => { let s = 0; for (let i = 1; i < NBC; i++) s += E.sac[i]; return s; };
const capStock = () => val('stock');
const coutRobot = k => Math.round(ROBOTS[k].p * Math.pow(ROBOTS[k].k, Math.max(0, E.rob[k] - (k === 'ramasse' && E.picot ? 1 : 0))) / 10) * 10;
const rupv = k => ROBOT_UP[k].niv[E.rup[k]].v;
/* une création libre compte dans la progression à partir de 60 briques */
const CREA_MIN = 60, compteFait = i => PLAN[i] || !(E.creations[i] && E.creations[i].n < CREA_MIN), nbFaits = () => Object.keys(E.faits).filter(compteFait).length, nbBase = () => Object.keys(E.faits).filter(i => compteFait(i) && !(PLAN[i] && PLAN[i].grand)).length;
const SEUIL_XXL = [12, 24, 36, 46, 56]; // œuvres ordinaires à finir avant les grands formats de chaque rang

/* ---------- revenus ---------- */
const Eco = {
  base(id) { const d = fiche(id); return d ? Math.max(.5, d.valeur / 60) : 0; }, // euros par seconde
  conforts() { return 1 + val('bancs') + val('guides') + val('cafe') + val('boutique') + val('affiches') + val('plantes') + val('tableaux') + val('dorures') + E.pub * .02 + E.rob.guide * .08 + (E.sol ? .5 : 0) + Histoire.bonusCanetons() + Eco.renommee(); }, renommee() { return Math.min(.5, E.renom / 4000); },
  /* bonus de salle : trois œuvres du même thème */
  themeSalle(s) { const n = {}; for (const o of E.oeuvres) if (o.s !== null && o.dev && Musee.salleDe(o.s) === s) { const p = PLAN[o.id]; if (p) n[p.theme] = (n[p.theme] || 0) + 1; } return n; },
  oeuvre(o) { if (!o.dev || o.s === null) return 0; let r = Eco.base(o.id); const p = PLAN[o.id], s = Musee.salleDe(o.s); if (p && s < 10 && (Eco._th[s] || (Eco._th[s] = Eco.themeSalle(s)))[p.theme] >= 3) r *= 1.25; if (s === 10) r *= 1.15; if (E.envie.fin > E.t && Eco.aCouleur(o.id, E.envie.c)) r *= 2; return r; },
  aCouleur(id, c) { const d = fiche(id); return d && d.parCouleur[c] >= d.n * .12; },
  _th: {}, total() { Eco._th = {}; let s = 0; for (const o of E.oeuvres) s += Eco.oeuvre(o); return Eco.rev = (s + Hangar.revenu()) * Eco.conforts() * (E.fin ? 2 : 1) * (E.vern.fin > E.t ? 1.5 : 1); }, rev: 0,
  gagne(n, brut) { if (Reseau.invite) { if (Reseau.fige) return; Reseau.acte('piece', Math.round(n)); } E.argent += n; E.total += n; if (!brut) Interface.argent(n); },
  paie(n) { if (!(n >= 0)) return false; if (E.argent + .001 < n) { Son.refus(); Interface.toast('Il manque ' + euros(Math.ceil(n - E.argent)) + '.', 'non'); return false; } E.argent -= n; Son.caisse(); return true; },
  achete(k) { if (Reseau.invite) return Reseau.acte('achete', k); const a = AMELIO[k], n = a.niv[E.up[k] + 1]; if (!n) return false; if (verrou(a)) return false; if (!Eco.paie(n.p)) return false; E.up[k]++; Interface.toast(`${a.nom} : ${n.n}${n.d ? '. ' + n.d : ''}`, 'oui'); Jeu.surAchat(k); Sauve.bientot(); return true; },
  robot(k) { if (Reseau.invite) return Reseau.acte('robot', k); if (E.rob[k] >= ROBOTS[k].max || ROBOTS[k].zone && !E.zones[ROBOTS[k].zone] || !Eco.paie(coutRobot(k))) return false; E.rob[k]++; Robots.ajuste(true); Interface.toast(`${ROBOTS[k].nom} rejoint l'équipe !`, 'oui'); Son.robot(1.3); Sauve.bientot(); return true; },
  /* campagne de publicité : toujours un cran de plus à acheter */
  prixPub() { return Math.round(3000 * Math.pow(1.27, E.pub) / 100) * 100; },
  pub() { if (Reseau.invite) return Reseau.acte('pub'); if (!Eco.paie(this.prixPub())) return false; E.pub++; Interface.toast(`Campagne n° ${E.pub} lancée : +2 % de revenus, pour toujours.`, 'oui', 4); Son.applaudit(1, .3); Interface.sale(); Sauve.bientot(); return true; },
  /* vernissage : on paie le buffet, tout rapporte moitié plus pendant trois minutes */
  prixVern() { return Math.max(400, Math.round(Eco.rev / (E.vern.fin > E.t ? 1.5 : 1) * 45 / 10) * 10); },
  vernissage() { if (Reseau.invite) return Reseau.acte('vernissage'); if (E.vern.suite > E.t || !E.oeuvres.some(o => o.dev) || !Eco.paie(this.prixVern())) return false; E.vern = { fin: E.t + 180, suite: E.t + 600 }; Interface.grand('Vernissage', 'Tout le musée rapporte moitié plus pendant 3 minutes'); Son.fanfare(false); Son.applaudit(2, .4); Interface.sale(); Sauve.bientot(); return true; },
  robotUp(k) { if (Reseau.invite) return Reseau.acte('robotUp', k); const n = ROBOT_UP[k].niv[E.rup[k] + 1]; if (!n || !Eco.paie(n.p)) return false; E.rup[k]++; Interface.toast(`${ROBOT_UP[k].nom} installé sur tous les robots.`, 'oui'); Son.robot(1.6); Sauve.bientot(); return true; },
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
  t: 0, 
  paquet() { E.vu = Date.now(); if (Jeu.commence) { const p = Joueur.p; E.lieu = [p[0], p[2], Joueur.yaw, p[1]].map(v => Math.round(v * 100) / 100); } if (typeof Monde3 !== 'undefined' && Monde3.tas) { E.tas = Monde3.tas.exporte(); E.mont = Monde3.tas.total; if (Monde3.tasSous) E.tasSous = Monde3.tasSous.exporte(); } return JSON.stringify({ ...E, route: Convoyeurs.compte() }, (k, v) => k[0] === '_' ? undefined : v); }, // les champs en _ sont des calculs, pas de la partie
  /* ---------- plusieurs parties, chacune dans sa boîte ; la boîte '' est la toute première ---------- */
  id: '', MAX: 8, nuages: {}, base: null, lu: false,
  cle(id) { return id ? CLE + '-p-' + id : CLE; }, nomDoc(id) { return Sauve.base + '/partie' + (id ? '-' + id : ''); },
  passe(id) { Sauve.id = id; Sauve.attend = false; try { sessionStorage.setItem(CLE + '-ici', 'x' + id); } catch (e) { } try { localStorage.setItem(CLE + '-derniere', 'x' + id); } catch (e) { } },
  /* chaque onglet garde sa partie ; un nouvel onglet ouvre la dernière jouée */
  retrouve() { let v = null; try { v = sessionStorage.getItem(CLE + '-ici'); } catch (e) { } try { v = v || localStorage.getItem(CLE + '-derniere'); } catch (e) { } const L = Sauve.liste(); if (v && (v === 'x' || L.some(p => 'x' + p.id === v))) Sauve.id = v.slice(1); else if (L.length && !L.some(p => p.id === '')) Sauve.id = L[0].id; },
  local(id = Sauve.id) { try { const t = localStorage.getItem(Sauve.cle(id)); return t ? JSON.parse(t) : null; } catch (e) { return null; } },
  /* la version la plus récente d'une partie, entre cet appareil et le compte */
  lit(id) { const l = Sauve.local(id), n = Sauve.nuages[id]; return n && (!l || n.vu > l.vu + 5000) ? n : l; },
  liste() {
    const I = new Set(Object.keys(Sauve.nuages)); try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k === CLE) I.add(''); else if (k && k.startsWith(CLE + '-p-')) I.add(k.slice(CLE.length + 3)); } } catch (e) { }
    const L = []; for (const id of I) { const o = Sauve.lit(id); if (!o || !o.up || !(o.sorti || o.ramasse || o.total > 0 || Object.keys(o.faits || {}).length)) continue; L.push({ id, nom: String(o.nomP || 'Partie 1').slice(0, 24), f: Object.keys(o.faits || {}).length, argent: +o.argent || 0, reste: Math.round(+o.mont || 0), depart: +o.depart || 93870, vu: +o.vu || 0, amis: Object.keys(o.amis || {}).length }); } return L.sort((a, b) => b.vu - a.vu);
  },
  nomLibre() { const N = new Set(Sauve.liste().map(p => p.nom)); let k = 1; while (N.has('Partie ' + k)) k++; return 'Partie ' + k; },
  neuveId() { return Sauve.local('') || Sauve.nuages[''] ? Date.now().toString(36) : ''; },
  envoie(id, o) { if (!Sauve.lu || !Sauve.db) return Promise.resolve(); return Sauve.db.doc(Sauve.nomDoc(id)).set({ ...o, pid: id }).catch(() => { }); },
  ecrit(nuage) { if (!Jeu.commence || Reseau.invite) return; /* chez un ami, on ne touche jamais à sa propre partie */ const t = Sauve.paquet(); try { localStorage.setItem(Sauve.cle(Sauve.id), t); } catch (e) { } if (nuage && Sauve.lu && !Sauve.occupe && !Sauve.attend) { Sauve.occupe = true; Sauve.envoie(Sauve.id, { partie: t, vu: E.vu, t: E.t }).finally(() => Sauve.occupe = false); } Sauve.t = 0; },
  renomme(id, nom) { nom = nom.trim().slice(0, 24); if (!nom) return; if (id === Sauve.id) E.nomP = nom; const o = Sauve.lit(id); if (!o) return; o.nomP = nom; const t = JSON.stringify(o); try { localStorage.setItem(Sauve.cle(id), t); } catch (e) { } if (Sauve.nuages[id]) Sauve.nuages[id] = o; Sauve.envoie(id, { partie: t, vu: o.vu, t: o.t || 0 }); },
  /* une partie effacée laisse une marque dans le compte, sinon un autre appareil la ferait revenir */
  supprime(id) { try { localStorage.removeItem(Sauve.cle(id)); } catch (e) { } delete Sauve.nuages[id]; Sauve.envoie(id, { sup: 1, vu: Date.now() }); },
  bientot() { Sauve.t = Math.max(Sauve.t, 17); },
  maj(dt) { Sauve.t += dt; Sauve.n = (Sauve.n || 0) + dt; if (Sauve.t > 20) { const n = Sauve.n > 90; if (n) Sauve.n = 0; Sauve.ecrit(n); } },
  /* parties rangées dans le compte Claude, pour les retrouver sur un autre appareil. On n'écrit jamais là-bas sans avoir d'abord lu ce qui s'y trouve */
  async relie() {
    try {
      const c = window.claude; if (!c || !c.use) return null; const [db, u] = await Promise.all([c.use('db'), c.use('user')]); if (!db || !u) return null; const qui = await u.id(); if (!qui) return null; const C = db.collection('data/users/' + qui), cache = q => q.metadata && q.metadata.fromCache; let s = await C.get(); for (let i = 0; i < 3 && cache(s); i++) { await new Promise(r => setTimeout(r, 4000)); s = await C.get(); } if (cache(s)) return null;
      for (const q of s.docs) { const d = q.data(); if (!d) continue; const n = String(q.id || ''), id = typeof d.pid === 'string' ? d.pid : n.startsWith('partie-') ? n.slice(7) : ''; if (!/^[a-z0-9]*$/.test(id)) continue; if (d.sup) { const l = Sauve.local(id); if (l && l.vu <= d.vu && !(Jeu.commence && id === Sauve.id)) try { localStorage.removeItem(Sauve.cle(id)); } catch (e) { } continue; } if (d.partie) try { Sauve.nuages[id] = JSON.parse(d.partie); } catch (e) { } }
      Sauve.base = 'data/users/' + qui; Sauve.db = db; Sauve.lu = true; return Sauve.nuages[Sauve.id] || null;
    } catch (e) { return null; }
  },
  charge(o) { const n = neuf(); E = Object.assign(n, o); E.depart = o.depart || 0; E.up = Object.assign(neuf().up, o.up); E.auto = Object.assign(neuf().auto, o.auto); if (!(E.pub >= 0)) E.pub = 0; if (!E.vern || !(E.vern.fin >= 0)) E.vern = neuf().vern; E.hg = Object.assign(neuf().hg, o.hg); E.rob = Object.assign(neuf().rob, o.rob); E.rup = Object.assign(neuf().rup, o.rup); E.opt = Object.assign(neuf().opt, o.opt); for (const k of ['sac', 'stock', 'pigment']) while (E[k].length < NBC) E[k].push(0); E.sorti = o.sorti || o.ramasse || 0; E.grue = Object.assign(neuf().grue, o.grue); for (const k in E.grue) if (!Number.isFinite(E.grue[k])) E.grue[k] = neuf().grue[k]; for (const k of ['argent', 'total', 'decol', 'livr']) if (!(E[k] >= 0)) E[k] = 0; if (!o.primes) { E.primes = {}; for (const q of E.oeuvres) if (q.dev) E.primes[q.id] = (E.primes[q.id] || 0) + 1; } for (const q of E.oeuvres) for (const k in q) if (k[0] === '_' || k === 'saut') delete q[k]; E.oeuvres = E.oeuvres.filter(q => PLAN[q.id] || E.creations[q.id]); if (!PLAN[E.chantier.plan] && !E.creations[E.chantier.plan]) E.chantier = { plan: null, fait: [] }; },
};
