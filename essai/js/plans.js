'use strict';
/* ------------------------------------------------------------------
   plans.js : toutes les œuvres. Chaque plan est une petite sculpture
   en voxels, découpée ensuite automatiquement en briques à tenons.
   Unités : tenons (x, z) ; la hauteur y est aussi en tenons.
   m.e ellipsoïde, m.q boîte, m.c cylindre/cône, m.t capsule, m.p chemin
   ------------------------------------------------------------------ */
const THEMES = {
  mare: { nom: 'Ferme et mare', col: 6 }, savane: { nom: 'Grands animaux', col: 5 }, ocean: { nom: 'Océan', col: 3 }, espace: { nom: 'Espace', col: 7 },
  monuments: { nom: 'Monuments', col: 10 }, gourmand: { nom: 'Gourmandises', col: 8 }, machines: { nom: 'Machines', col: 1 }, jardin: { nom: 'Jardin', col: 13 },
  legendes: { nom: 'Légendes', col: 12 }, fete: { nom: 'Fête et musique', col: 2 },
};
const PLANS = [];
(() => {
  const R = 1, J = 2, B = 3, W = 4, O = 5, E = 6, M = 7, K = 8, A = 9, C = 10, N = 11, T = 12, L = 13, X = 14, G = 15, Q = 16, D = 17;
  const plan = (id, nom, theme, rang, phrase, f, opt = {}) => PLANS.push({ id, nom, theme, rang, phrase, f, ...opt });
  const S = Math.sin, Co = Math.cos, H = Math.hypot, F = Math.floor, ang = (x, z) => Math.atan2(x, z);

  /* ================= RANG 0 : rouge, jaune, bleu, blanc ================= */
  plan('canard', 'Canard', 'mare', 0, 'Le premier. Il fait coin-coin quand on ne regarde pas.', m => {
    m.e(0, 2, -1, 3.4, 3.2, 5.6, J).t(0, 3.4, -5, 0, 5.6, -6.6, 1.3, .8, J).e(0, 7.3, 1.8, 2.7, 2.7, 2.7, J).q(-1, 6, 4, 1, 7.2, 6, R);
    m.miroir(() => m.v(2, 6, 2, B).v(3, 2, -2, J).v(3, 2, -3, J).v(3, 2, -1, J).v(3, 1, -2, J).v(3, 1, -1, J));
  });
  plan('coeur', 'Cœur', 'jardin', 0, 'Garanti sans pile et sans chagrin.', m => {
    m.q(-3, 0, -2, 3, 1.2, 2, W).q(-1, 1.2, -1, 1, 4, 1, R);
    m.f(-7, 1, -4, 7, 15, 4, (x, y, z) => { x /= 5.6; y = (y - 7) / 5.2; z /= 5.2; const a = x * x + 2.25 * z * z + y * y - 1; return a * a * a - x * x * y * y * y - .1125 * z * z * y * y * y <= 0; }, R);
  });
  plan('champignon', 'Champignon', 'jardin', 0, 'À admirer. Surtout pas à cuisiner.', m => {
    m.c(0, 0, 0, 7, 3, 2.1, W).f(-7, 5.8, -7, 7, 13, 7, (x, y, z) => (x * x + z * z) / 42 + ((y - 6) / 6.6) ** 2 <= 1 && y > 5.9, R);
    m.peint(() => { for (const [x, y, z, r] of [[0, 12.6, 0, 2.1], [4, 9.5, 4, 1.7], [-4.6, 8.6, 3.6, 1.8], [1.4, 8, -5.8, 1.7], [-3.4, 10.6, -3, 1.6], [5.8, 7.4, -1.6, 1.5], [-.2, 7.6, 6.2, 1.5]]) m.e(x, y, z, r, r, r, W); });
  });
  plan('poisson', 'Poisson des coraux', 'ocean', 0, 'Il a oublié pourquoi il est entré dans cette salle.', m => {
    m.c(0, 0, 0, 1.2, 3.6, 3.6, B).c(0, 0, 1, 5, 1.1, 1.1, B);
    m.e(-.5, 8, 0, 5.6, 4.6, 2.3, (x) => (F((x + 9) / 2) & 1) ? J : B);
    m.f(4, 3, -1, 9, 13, 1, (x, y) => Math.abs(y - 8) < (x - 3.6) * .95 && x < 8.4, J);
    m.f(-3, 11, -1, 4, 15.5, 1, (x, y) => y < 14.8 - Math.abs(x - 1) * .7 && y > 11, J).f(-2, 2.4, -1, 3, 5, 1, (x, y) => y > 2.6 + Math.abs(x) * .5, J);
    m.v(-5, 7, -1, W).v(-5, 7, 0, W).v(-6, 6, 0, R).v(-6, 6, -1, R); m.v(-4, 7, 1, W).v(-4, 7, -2, W);
  });
  plan('fusee', 'Fusée', 'espace', 0, 'Compte à rebours : 3, 2, 1... clac !', m => {
    m.c(0, 0, 0, 3.4, 1.6, 2.4, (x, y, z) => H(x, z) > 1.4 ? R : J).c(0, 0, 3, 5, 2.1, 2.9, W);
    m.c(0, 0, 4.8, 17, 3.2, 3.2, W).f(-4, 17, -4, 4, 26, 4, (x, y, z) => H(x, z) <= 3.2 * Math.sqrt(Math.max(0, 1 - ((y - 16.9) / 8) ** 2)), R);
    m.peint(() => { m.q(-4, 7.2, -4, 4, 8.4, 4, R); m.q(-4, 15.6, -4, 4, 16.8, 4, B); });
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) m.f(-7, 0, -7, 7, 10, 7, (x, y, z) => { const u = a ? x * a : z * b, v = a ? z : x; return Math.abs(v) < 1 && u > 2.4 && u < 6.4 && y > (u - 3) * .9 - 1 && y < 10.2 - (u - 2.4) * 1.55; }, R);
    m.peint(() => m.cz(0, 12.4, 1.6, 4, 1.7, B));
  });
  plan('voilier', 'Voilier', 'ocean', 0, 'Vent de côté, moral au beau fixe.', m => {
    m.f(-6, 0, -11, 6, 1.2, 11, (x, y, z) => (x / 5.6) ** 2 + (z / 10.6) ** 2 < 1, B);
    m.f(-4, 1, -10, 4, 6, 10, (x, y, z) => Math.abs(x) < 3.1 * Math.sqrt(Math.max(0, 1 - ((z + 1) / 9.2) ** 2)) * (.62 + y * .075) && y < 4.8 + Math.max(0, z - 4) * .22, (x, y) => y > 3.6 ? W : R);
    m.q(-.99, 3, -1, .99, 23, 1, (x, y, z) => x > 0 === z > 0 || true ? J : 0); m.creuse(() => m.q(0, 5, -1, 1, 24, 1, 1)); m.creuse(() => m.q(-1, 5, 0, 0, 24, 1, 1));
    m.f(-1, 6, -9, 1, 22, -1, (x, y, z) => x < 0 && z < -1 && z > -1 - (22 - y) * .5, (x, y) => (y > 10.6 && y < 13.2) ? R : W);
    m.f(-1, 6, 0, 1, 20, 9, (x, y, z) => x < 0 && z < (20 - y) * .58, B);
    m.v(-1, 19, 0, R).v(-1, 19, 1, R).v(-1, 18, 0, R);
  });
  plan('camion', 'Camion à benne', 'machines', 0, 'Il livre des briques. En briques.', m => {
    const roue = (x, z) => m.cx(2, z, x, x + 2, 2.1, B);
    m.q(-3, 1.8, -8, 3, 3.6, 8, W); for (const z of [-5.4, 5]) { roue(-4, z); roue(2, z); } m.peint(() => { for (const z of [-6, 4]) for (const x of [-4, 3]) m.v(x, 1, z, W).v(x, 1, z + 1, W); });
    m.q(-3, 3.6, 2, 3, 9.6, 8, R).creuse(() => m.q(-3, 7.2, 7, 3, 9.6, 8, 1)); m.q(-2, 7.2, 6, 2, 9.4, 7, B); m.peint(() => { m.q(-3, 7.2, 3, -2, 9.4, 6, B); m.q(2, 7.2, 3, 3, 9.4, 6, B); m.v(-3, 3, 7, J).v(2, 3, 7, J); m.q(-1, 3.6, 7, 1, 4.8, 8, W); });
    m.q(-4, 3.6, -9, 4, 9.6, 1, J).creuse(() => m.q(-3, 4.8, -8, 3, 12, 0, 1)); m.f(-3, 4, -8, 3, 12, 0, (x, y, z) => y < 9.4 + 2 * Co(x * .5) * Co((z + 4) * .42), (x, y, z) => [R, B, W][(F(x + 9) * 7 + F(z + 20) * 3 + F(y)) % 3]);
  });
  plan('maison', 'Petite maison', 'monuments', 0, 'Trois pièces, vue sur musée.', m => {
    m.q(-8, 0, -7, 8, 1.2, 7, B); m.q(-6, 1.2, -5, 6, 9.6, 5, W);
    m.f(-7, 9, -7, 7, 18, 7, (x, y, z) => y > 9.4 && y < 16.6 - Math.abs(z) * 1.05 && Math.abs(x) < 7, R); m.creuse(() => m.f(-7, 9, -5, 7, 15, 5, (x, y, z) => Math.abs(x) > 6 && y < 14.6 - Math.abs(z) * 1.05, 1));
    m.f(-6, 9, -5, 6, 16, 5, (x, y, z) => y < 14.8 - Math.abs(z) * 1.05, W); m.q(2, 12, -4, 5, 19, -1, R); m.q(2, 18, -4, 5, 19.3, -1, W);
    m.peint(() => { m.q(-1, 1.2, 4, 1, 6, 5, B); m.q(-5, 4, 4, -2, 7.4, 5, J); m.q(2, 4, 4, 5, 7.4, 5, J); m.q(5, 4, -2, 6, 7.4, 2, J); m.q(5, 10.6, -1, 6, 12.4, 1, J); m.q(-6, 4, -2, -5, 7.4, 2, J); });
    m.q(-1, 1.2, 5, 1, 2.4, 7, W);
  });
  plan('avion', 'Biplan', 'machines', 0, 'Interdit de vol en intérieur. En théorie.', m => {
    m.q(-1, 0, -1, 1, 5, 1, W).q(-2, 0, -3, 2, 1.2, 3, W);
    m.f(-3, 3, -11, 3, 10, 8, (x, y, z) => H(x, (y - 6.2) * .95) < (z > 3 ? 2.9 - (z - 3) * .16 : 2.9 * (1 - ((3 - z) / 16.5) ** 1.6)), R); m.cz(0, 6.2, 6.6, 8.2, 2.4, J).cz(0, 6.2, 8, 9, .8, W); m.q(-4, 5.6, 9, 4, 6.9, 10, J);
    m.f(-11, 4.8, -1, 11, 6, 5, (x, y, z) => z > -.9 + Math.max(0, Math.abs(x) - 8) * .9 && z < 4.6 - Math.max(0, Math.abs(x) - 8) * .5, W); m.f(-11, 11, -1, 11, 12, 5, (x, y, z) => z > -.9 + Math.max(0, Math.abs(x) - 8) * .9 && z < 4.6 - Math.max(0, Math.abs(x) - 8) * .5, W);
    m.miroir(() => { m.q(7, 6, 0, 8, 11.5, 1, R); m.q(7, 6, 3, 8, 11.5, 4, R); m.q(1, 8, 2, 2, 11.5, 3, R); m.peint(() => { m.q(8, 11, -1, 10, 12, 5, B); m.q(8, 4.8, -1, 10, 6, 5, B); }); m.f(0, 6, -12, 5, 7.2, -8, (x, y, z) => x < 4.6 && z < -8.2 && z > -11 + x * .3, W); });
    m.f(-1, 6, -12, 1, 12, -7, (x, y, z) => x < 0 && y < 11.4 + (z + 8) * .4 && z > -11.6 && z < -7.4 - (y - 7) * .35, B); m.creuse(() => m.q(-1, 8, -1, 1, 11, 1, 1));
  });
  plan('phare', 'Phare', 'ocean', 0, 'Il éclaire les visiteurs égarés du vendredi soir.', m => {
    m.f(-9, 0, -9, 9, 5, 9, (x, y, z) => H(x, z) + 1.2 * S(x * 1.3 + z) < 8.6 - y * 1.1, B); m.peint(() => m.f(-9, 0, -9, 9, 1.2, 9, (x, y, z) => H(x, z) > 7, W));
    m.f(-6, 2, -6, 6, 28, 6, (x, y, z) => H(x, z) < 5 - (y - 2) * .075, (x, y) => (F((y - 2.2) / 3.6) & 1) ? W : R);
    m.c(0, 0, 27.6, 28.8, 4.7, 4.7, W).c(0, 0, 28.8, 32.4, 2.4, 2.4, J).miroir(() => { m.q(2, 28.8, 2, 3, 32.4, 3, W); m.q(2, 28.8, -3, 3, 32.4, -2, W); });
    m.c(0, 0, 32.4, 36, 3.9, .6, R).c(0, 0, 36, 37.2, .9, .9, W); m.peint(() => { m.q(-1, 3.6, 3, 1, 8.4, 6, B); m.q(-1, 14.4, 2, 1, 16.8, 6, J); m.q(-1, 21.6, 2, 1, 24, 6, J); });
  });
  plan('sousmarin', 'Sous-marin de poche', 'ocean', 0, 'Périscope sorti, tout va bien là-haut.', m => {
    m.q(-4, 0, -2, 4, 1.2, 2, B); m.miroir(() => m.q(2, 1, -1, 4, 4, 1, B));
    m.f(-11, 2, -5, 10, 11, 5, (x, y, z) => ((x + .3) / 9.6) ** 2 + ((y - 6.6) / 4) ** 2 + (z / 4) ** 2 < 1, J);
    m.f(-4, 9, -3, 3, 15, 3, (x, y, z) => (x / 3.2) ** 2 + (z / 2.2) ** 2 < 1 && y < 13.4, J); m.peint(() => m.q(-5, 12, -3, 4, 13.4, 3, R));
    m.q(0, 13, -1, 1, 19, 0, W).q(-2, 18, -1, 1, 19.2, 0, W); m.v(-3, 15, -1, B);
    m.peint(() => { for (const x of [-5, -.2, 4.6]) for (const s of [1, -1]) { m.f(x - 2.4, 4, s > 0 ? 1 : -5, x + 2.4, 10, s > 0 ? 5 : -1, (a, y) => H(a - x, (y - 6.8)) < 2.1, W); m.f(x - 2, 4, s > 0 ? 1 : -5, x + 2, 10, s > 0 ? 5 : -1, (a, y) => H(a - x, y - 6.8) < 1.25, B); } });
    m.cx(6.6, 0, 9, 11, .9, W); m.q(11, 2.4, -1, 12, 10.8, 1, R).q(11, 6, -4, 12, 7.2, 4, R); m.f(6, 3, -1, 10, 12, 1, (x, y) => x > 6.4 && x < 9.4 && Math.abs(y - 6.6) < 4.6, R);
  });
  plan('chapiteau', 'Chapiteau', 'fete', 0, 'Le plus petit cirque du monde. Entrée : une brique.', m => {
    const raie = (x, z) => (F((ang(x, z) + Math.PI + .26) / (Math.PI / 6)) & 1) ? R : W;
    m.c(0, 0, 0, 1.2, 10.6, 10.6, B).f(-9, 1, -9, 9, 8, 9, (x, y, z) => H(x, z) < 8.7, (x, y, z) => raie(x, z)); m.f(-11, 7, -11, 11, 21, 11, (x, y, z) => { const h = (y - 7) / 12.4; return h > 0 && h < 1 && H(x, z) < 10.2 * Math.pow(1 - h, 1.35) + .9; }, (x, y, z) => raie(x, z));
    m.peint(() => m.f(-11, 7, -11, 11, 8.4, 11, (x, y, z) => H(x, z) > 8.4, J)); m.creuse(() => m.f(-3, 1.2, 5, 3, 6.6, 9, (x, y) => Math.abs(x) < 2.1 - Math.max(0, y - 4.6), 1)); m.q(-1, 19, -1, 1, 24, 1, J); m.creuse(() => m.q(0, 19.2, -1, 1, 25, 1, 1)); m.creuse(() => m.q(-1, 19.2, 0, 0, 25, 1, 1)); m.q(0, 21.6, -1, 4, 24, 0, B);
  });
  plan('robot', 'Robot à ressort', 'espace', 0, 'Remontez la clé, il vous dira merci.', m => {
    m.miroir(() => { m.q(1, 0, -2, 4, 1.2, 3, B); m.q(1, 1.2, -1, 3, 6, 1, W); m.q(5, 12, -1, 7, 14.4, 1, W); m.q(5, 7.2, -1, 7, 12, 1, R); m.q(5, 6, -1, 7, 7.2, 2, J); m.v(5, 4, 1, J).v(6, 4, 1, J); });
    m.q(-5, 6, -3, 5, 15.6, 3, B); m.q(-2, 15.6, -1, 2, 16.8, 1, W); m.q(-4, 16.8, -3, 4, 22.8, 3, W); m.miroir(() => { m.peint(() => { m.q(1, 19.2, 2, 3, 21.6, 3, J); m.v(1, 17, 2, B); }); m.v(4, 15, -1, R).v(4, 15, 0, R).v(4, 16, -1, R).v(4, 16, 0, R); });
    m.peint(() => { m.q(-3, 9.6, 2, 3, 14.4, 3, W); m.v(-2, 10, 2, R).v(0, 10, 2, J).v(1, 10, 2, B).v(-2, 8, 2, J).v(-1, 8, 2, J).v(0, 8, 2, R).v(1, 8, 2, R); m.q(-1, 17, 2, 1, 18.2, 3, R); });
    m.q(-1, 22.8, -1, 1, 24, 1, R).c(0, 0, 24, 26.4, .8, .8, J).e(0, 27.6, 0, 1.6, 1.6, 1.6, R); m.q(-1, 9.6, -5, 1, 10.8, -3, J).q(-3, 8.4, -6, 3, 12, -5, J).creuse(() => m.q(-1, 9.6, -6, 1, 10.8, -5, 1));
  });
  plan('cadeau', 'Cadeau', 'fete', 0, 'On sait tous que c\'est des briques.', m => {
    m.q(-6, 0, -6, 6, 9.6, 6, R).q(-7, 9.6, -7, 7, 12, 7, R); m.peint(() => { m.q(-1, 0, -8, 1, 14, 8, J); m.q(-8, 0, -1, 8, 14, 1, J); });
    m.miroir(() => m.f(0, 12, -2, 8, 19, 2, (x, y, z) => { const a = (x - 3.2) * .8 + (y - 14.6) * .6, b = -(x - 3.2) * .6 + (y - 14.6) * .8, r = (a / 3.6) ** 2 + (b / 2.3) ** 2; return Math.abs(z) < 1.1 && r < 1 && r > .16; }, J)); m.e(0, 13.4, 0, 1.8, 1.8, 1.8, W);
  }, { noel: true });
  plan('bonhomme', 'Bonhomme de neige', 'fete', 0, 'Le seul qui tienne au chaud.', m => {
    m.e(0, 4, 0, 6.2, 5.6, 6, W).e(0, 11.6, 0, 4.7, 4.3, 4.5, W).e(0, 18, .2, 3.7, 3.6, 3.6, W); m.peint(() => { m.v(0, 9, 4, B).v(-1, 9, 4, B).v(0, 11, 4, B).v(-1, 11, 4, B); m.miroir(() => m.v(1, 15, 3, B)); });
    m.f(-5, 14, -5, 5, 15.6, 5, (x, y, z) => H(x, z) < 4.3, R); m.q(1, 10.8, 3, 3, 14.6, 5, R); m.q(-1, 16.8, 3, 1, 18, 6.9, J); m.creuse(() => m.q(0, 16.8, 5, 1, 18, 7, 1));
    m.c(0, 0, 20.4, 21.6, 4.5, 4.5, B).c(0, 0, 21.6, 26.4, 2.9, 2.9, B); m.peint(() => m.q(-4, 21.6, -4, 4, 22.8, 4, R)); m.miroir(() => m.t(4, 12, 1, 8, 14.6, 2, 1, .9, W).e(8.6, 15, 2.2, 1.5, 1.5, 1.5, R));
  }, { noel: true });

  /* ================= RANG 1 : orange, vert, violet, rose, azur, crème ================= */
  plan('grenouille', 'Grenouille', 'mare', 1, 'Un bisou ? Tentez votre chance.', m => {
    m.e(0, 4, -1, 6, 4.4, 5.6, E).e(0, 7.6, 2, 5.8, 3.3, 4.6, E); m.miroir(() => { m.e(3.4, 11, 2, 2.1, 2.1, 2, E); m.e(6, 3, -2.4, 2.6, 3.6, 4, E); m.t(5, 1, -2, 8, .4, 4, 1.4, 1.2, E); m.t(3.4, 4, 3.4, 4.4, .5, 6, 1.5, 1.2, E); m.v(3, 0, 7, L_).v(5, 0, 7, L_); m.peint(() => { m.f(2, 9, 2, 6, 13, 5, (x, y, z) => H(x - 3.6, y - 11.2) < 1.35 && z > 2.6, W); m.v(3, 9, 3, B); }); });
    m.peint(() => { m.f(-5, 0, 2, 5, 6, 8, (x, y, z) => H(x, y - 3) < 3.4 && z > 2, W); m.f(-6, 6, 2, 6, 7.2, 8, (x, y, z) => z > 3, R); });
  });
  const L_ = E;
  plan('cochon', 'Cochon', 'mare', 1, 'Rose de la tête aux pieds, fier de l\'être.', m => {
    m.e(0, 6.6, -1, 4.9, 4.5, 6.6, K).e(0, 8.4, 5.6, 4.1, 3.9, 3.7, K).cz(0, 7.6, 8, 10.6, 2, K); m.miroir(() => { m.c(2.6, 3, 0, 5, 1.5, 1.5, K).c(2.6, -4.4, 0, 5, 1.5, 1.5, K); m.f(1, 10, 4, 5, 14, 7, (x, y, z) => z > 4.6 && z < 6.4 && Math.abs(x - 2.8) < 1.7 - (y - 11) * .5, K); m.peint(() => { m.v(0, 6, 10, R).v(1, 8, 8, B).v(2, 8, 8, W); m.q(1, 0, 1, 5, 1.2, 5, M); m.q(1, 0, -7, 5, 1.2, -2, M); }); });
    m.q(-1, 8.4, -9, 1, 9.6, -7, K).q(0, 9.6, -9, 2, 10.8, -8, K);
  });
  plan('flamant', 'Flamant rose', 'savane', 1, 'Il tient sur une jambe depuis mardi.', m => {
    m.f(-6, 0, -6, 6, 1.2, 6, (x, y, z) => H(x, z) < 5.8 + .6 * S(3 * ang(x, z)), A); m.peint(() => m.f(-6, 0, -6, 6, 1.2, 6, (x, y, z) => { const r = H(x + 1, z); return r > 2.2 && r < 3.3; }, W));
    m.q(-1, 1.2, -1, 0, 10, 0, K).q(1, 6, -2, 2, 11, -1, K).q(1, 6, -1, 2, 7.2, 2, K); m.e(0, 13, -1, 3.4, 3.2, 5, K); m.t(0, 13.6, -4, 0, 14.6, -8, 2, .9, K); m.p([[0, 14, 2.6, 1.6], [0, 17, 5, 1.2], [0, 20, 4.6, 1.1], [0, 23, 2.6, 1.1], [0, 26, 3, 1.2], [0, 27.4, 5, 1.7]], K);
    m.q(-1, 25.2, 6, 1, 27.6, 8, W).q(-1, 24, 7, 1, 26.4, 9, B); m.miroir(() => { m.peint(() => { m.v(1, 22, 5, B); m.f(1, 11, -7, 5, 15, 1, (x, y, z) => x > 2 && y < 14, R); }); });
  });
  plan('cactus', 'Cactus fleuri', 'jardin', 1, 'Câlins déconseillés.', m => {
    m.c(0, 0, 0, 6, 3.1, 4.1, O).c(0, 0, 6, 7.2, 4.8, 4.8, O).c(0, 0, 7.2, 8.4, 3.6, 3.6, C); m.peint(() => m.q(-6, 2.4, -6, 6, 3.6, 6, W));
    m.t(0, 8, 0, 0, 20, 0, 3.1, 2.9, E); m.p([[2, 13, 0, 1.4], [6, 13.4, 0, 1.6], [6.2, 18.4, 0, 1.6]], E).p([[-2, 11, 0, 1.4], [-5.8, 11.4, 0, 1.5], [-6, 15, 0, 1.5]], E);
    m.peint(() => m.f(-9, 8, -4, 9, 24, 4, (x, y, z, a, b, c) => ((a * 3 + b * 5 + c * 7) % 11 + 11) % 11 === 0, C)); m.f(-3, 22, -3, 3, 26, 3, (x, y, z) => H(x, z) < 1 + (y - 22) * .8 && y < 25, (x, y, z) => H(x, z) < 1 ? J : K); m.e(6.2, 20.8, 0, 1.3, 1.2, 1.3, K).e(-6, 17, 0, 1.2, 1.1, 1.2, K);
  });
  plan('bouquet', 'Bouquet de tulipes', 'jardin', 1, 'Aucun arrosage nécessaire. Jamais.', m => {
    m.f(-5, 0, -5, 5, 10, 5, (x, y, z) => H(x, z) < (y < 1.2 ? 3.2 : 2.7 + 1.5 * S(y * .42 - .2)), A); m.peint(() => m.f(-5, 3.6, -5, 5, 6, 5, (x, y, z, a, b, c) => ((a + c) & 1) === (b & 1), W));
    const tul = (x, z, h, c) => { m.t(x * .25, 9, z * .25, x, h, z, .8, .8, E); m.f(x - 2.4, h - .5, z - 2.4, x + 2.4, h + 5, z + 2.4, (a, y, b) => { const r = H(a - x, b - z); return r < Math.min(2.2, 1.1 + (y - h) * .7) && (y < h + 3.4 || (F(ang(a - x, b - z) * 1.6 + 9) & 1)); }, c); };
    tul(0, 0, 20, R); tul(4.6, 1.6, 17, J); tul(-4.6, 1.2, 17.6, K); tul(1.6, 4.8, 15.4, O); tul(-2, -4.6, 16.6, M); tul(3.4, -4, 14.8, W); tul(-3.4, 5.2, 13.6, J);
    for (const [x, z] of [[4, 4], [-5, -1], [5, -2], [-3, 4]]) m.t(x * .3, 9, z * .3, x * 1.25, 13.4, z * 1.25, 1.2, .5, E);
  });
  plan('lapin', 'Lapin gourmand', 'mare', 1, 'Il jure que c\'est sa première carotte de la journée.', m => {
    m.e(0, 5, -1.4, 4.9, 5, 5, W).e(0, 11.4, 1.2, 4, 3.8, 3.8, W).e(0, 4, -6.4, 1.9, 1.9, 1.7, W); m.miroir(() => { m.e(3.6, 2, 1.4, 2.1, 2.2, 4, W); m.f(0, 14, -1, 4, 24, 2, (x, y, z) => ((x - 2) / 1.45) ** 2 + ((y - 18) / 5.4) ** 2 < 1 && Math.abs(z - .5) < 1.1, W); m.peint(() => { m.f(1, 15, 0, 3, 22, 2, (x, y, z) => ((x - 2) / .9) ** 2 + ((y - 18) / 4) ** 2 < 1 && z > .9, K); m.v(1, 10, 4, B); m.v(2, 8, 4, K); }); m.t(3, 7, 2.4, 1.4, 6.6, 5, 1.2, 1.1, W); });
    m.peint(() => m.v(0, 8, 4, K).v(-1, 8, 4, K)); m.t(0, 7.6, 6.2, 0, 2.6, 6.6, 1.5, .6, O); m.t(0, 8.6, 6.2, 0, 10, 6.4, .9, 1.3, E);
  });
  plan('glace', 'Cornet de glace', 'gourmand', 1, 'Fraise, vanille et zéro brûlure au cerveau.', m => {
    m.c(0, 0, 0, 1.2, 3, 3, W); m.f(-5, 1, -5, 5, 15, 5, (x, y, z) => H(x, z) < .9 + (y - 1) * .29, (x, y, z, a, b, c) => ((a + b) % 3 + 3) % 3 === 0 || ((c - b) % 3 + 3) % 3 === 0 ? O : C); m.c(0, 0, 14, 15.6, 5.2, 5.2, C);
    m.e(0, 18, 0, 5.4, 4.6, 5.4, K); m.f(-6, 13, -6, 6, 16.6, 6, (x, y, z) => { const r = H(x, z), a = ang(x, z); return r > 4 && r < 5.8 && y > 15.6 - 1.6 * Math.max(0, S(a * 4)); }, K); m.e(0, 24, 0, 4.5, 4.2, 4.5, W); m.peint(() => { for (let i = 0; i < 26; i++) { const a = i * 2.4, y = 20.6 + (i % 7) * 1.05; m.e(Co(a) * 4.2, y, S(a) * 4.2, .8, .7, .8, [R, J, B, E, O][i % 5]); } });
    m.e(.6, 29.4, .4, 1.8, 1.8, 1.8, R); m.q(1, 31, 0, 2, 33, 1, E); m.t(-2.4, 26, -1, -5.6, 32, -2, .9, .9, O);
  });
  plan('fraise', 'Fraise géante', 'gourmand', 1, 'Récoltée à la grue.', m => {
    m.f(-7, 0, -7, 7, 15, 7, (x, y, z) => { const h = y / 14, r = 6.4 * Math.pow(S(Math.min(1, h * .82 + .1) * Math.PI), .72) * (h < 1 ? 1 : 0); return H(x, z) < r; }, R); m.peint(() => { for (let k = 0; k < 6; k++) for (let i = 0; i < 9; i++) { const a = (i + (k & 1) * .5) / 9 * TAU, y = 2.2 + k * 1.9, r = 6.3 * Math.pow(S(Math.min(1, y / 14 * .82 + .1) * Math.PI), .72); m.v(F(Co(a) * r), F(y / 1.2), F(S(a) * r), J); } });
    m.f(-7, 11, -7, 7, 16, 7, (x, y, z) => { const r = H(x, z), a = ang(x, z); return r < 3 + 3.4 * Math.max(0, S(a * 3)) && y > 13.6 - r * .42 && y < 15.6 - r * .42; }, E); m.t(0, 14.4, 0, 1, 18, .6, 1.1, .9, E);
  });
  plan('ananas', 'Ananas', 'gourmand', 1, 'Coiffure impeccable en toutes circonstances.', m => {
    m.f(-6, 0, -6, 6, 17, 6, (x, y, z) => (H(x, z) / 5.7) ** 2 + ((y - 8) / 9) ** 2 < 1, (x, y, z, a, b, c) => { const k = F((ang(x, z) + 3.15) * 2.55); return ((k + b) % 3 + 3) % 3 === 0 ? O : ((k - b) % 3 + 3) % 3 === 0 ? O : J; });
    for (let i = 0; i < 15; i++) { const a = i * 2.4, r = i < 5 ? 1 : i < 10 ? 3.2 : 5.2, h = i < 5 ? 25 : i < 10 ? 22.4 : 19.4; m.t(Co(a) * .8, 15.6, S(a) * .8, Co(a) * r, h, S(a) * r, 1.2, .55, i % 3 ? E : E); }
  });
  plan('poissonclown', 'Poisson-clown', 'ocean', 1, 'Loue une anémone, charges comprises.', m => {
    for (let i = 0; i < 22; i++) { const a = i * 2.4, r = Math.sqrt(i / 22) * 6.4; m.t(Co(a) * r, 0, S(a) * r * .8, Co(a) * r * 1.12, 3.4 + (i % 4) * 1.1, S(a) * r * .9, .95, .8, i % 3 ? K : M); } m.c(0, 0, 0, 1.2, 7.4, 7.4, M); m.c(0, 0, 1, 7.6, 1, 1, M);
    m.f(-9, 6, -4, 8, 17, 4, (x, y, z) => ((x + .6) / 7.2) ** 2 + ((y - 11) / 4.3) ** 2 + (z / 2.9) ** 2 < 1, x => (x > -4.2 && x < -2) || (x > 1 && x < 3) || (x > 5 && x < 6.2) ? W : O);
    m.f(6, 6, -1, 11, 16, 1, (x, y) => H(x - 7.6, y - 11) < 3 && x > 6.2, x => x > 9.4 ? B : O); m.f(-4, 14, -1, 5, 18, 1, (x, y) => y < 17 - Math.abs(x - .4) * .5, (x, y) => y > 16.2 ? B : O); m.f(-2, 5, -1, 3, 8, 1, (x, y) => y > 5.4 + Math.abs(x - .5), O);
    m.miroirZ = 0; for (const s of [2, -3]) { m.peint(() => m.v(-6, 9, s, W).v(-5, 9, s, W)); } for (const z of [2, -3]) m.v(-6, 9, z, B); m.f(-1, 8, 2, 3, 12, 5, (x, y, z) => H(x - 1, y - 10) < 1.6 && z < 4, O).f(-1, 8, -5, 3, 12, -2, (x, y, z) => H(x - 1, y - 10) < 1.6 && z > -4, O);
  });
  plan('papillon', 'Papillon', 'jardin', 1, 'Battement d\'ailes ici, tempête de likes là-bas.', m => {
    m.c(0, 0, 0, 1.2, 4, 4, E).q(-1, 1, -1, 1, 9, 1, E); for (const [x, z] of [[3, 1], [-3, -1]]) m.t(0, 3, 0, x, 5, z, .9, .7, E);
    const aile = (x, y) => { x = Math.abs(x); const a = ((x - 6.2) * .82 + (y - 19) * .57) / 6.6, b = (-(x - 6.2) * .57 + (y - 19) * .82) / 4.5, c = ((x - 4.6) * .8 - (y - 11.4) * .6) / 4.6, d = ((x - 4.6) * .6 + (y - 11.4) * .8) / 3.4; const p = a * a + b * b, q = c * c + d * d; return Math.min(p, q); };
    m.f(-13, 6, -1, 13, 26, 1, (x, y, z) => z < 0 && aile(x, y) < 1, (x, y) => { const v = aile(x, y); return v > .72 ? M : v > .42 ? O : v > .16 ? J : K; }); m.t(0, 9, 0, 0, 20, 0, 1.1, 1.3, M); m.miroir(() => { m.t(.6, 21, .4, 3, 26, .4, .6, .6, M); m.v(3, 21, 0, J); });
  });
  plan('theiere', 'Théière', 'gourmand', 1, 'Pour un thé de 400 personnes.', m => {
    m.c(0, 0, 0, 1.2, 3.8, 3.8, W).e(0, 6.6, 0, 6.4, 5.8, 6.4, A); m.peint(() => { m.f(-7, 5.8, -7, 7, 8.4, 7, (x, y, z) => H(x, z) > 4, (x, y, z) => (F((ang(x, z) + 3.2) * 3) & 1) ? W : K); }); m.c(0, 0, 11.4, 13.2, 4, 3.4, W).c(0, 0, 13, 14.4, 2.4, 1.6, A).e(0, 15.6, 0, 1.4, 1.4, 1.4, K);
    m.p([[-5, 5, 0, 1.8], [-8.4, 7.6, 0, 1.3], [-9.6, 11.6, 0, 1.1], [-10.6, 12.4, 0, 1]], A); m.p([[5, 10, 0, .95], [9, 10.6, 0, .95], [10, 7.4, 0, .95], [8.6, 4.6, 0, .95], [5, 3.8, 0, .95]], W);
  });
  plan('perroquet', 'Perroquet', 'savane', 1, 'Il répète tout. Tout. Tout.', m => {
    m.c(0, 0, 0, 1.2, 4.6, 4.6, C).c(0, 0, 1, 9, .9, .9, C).cx(9.4, 0, -5, 5, .9, C); m.e(0, 14.4, 0, 3.3, 5.2, 3, R).e(0, 20.6, .6, 2.9, 2.8, 2.9, R); m.miroir(() => { m.f(2, 8, -4, 5, 19, 3, (x, y, z) => ((y - 14) / 5.4) ** 2 + ((z + .6) / 2.8) ** 2 < 1 && x < 4, (x, y) => y > 15 ? J : y > 11.4 ? E : B); m.peint(() => { m.f(1, 19, 1, 4, 23, 4, (x, y, z) => x > 1.4 && y < 22.6, W); m.v(2, 17, 2, B); }); m.v(1, 7, 1, C).v(1, 8, 1, C); });
    m.t(0, 11, -2, 0, 2.6, -5, 1.8, 1, (x, y) => y < 5 ? B : y < 8 ? R : R); m.q(-1, 19.2, 3, 1, 21.6, 5, C).q(-1, 18, 4, 1, 19.2, 5, C); m.t(0, 23, 0, 0, 25, -2, 1.2, .8, R);
  });
  plan('baleine', 'Baleine bleue', 'ocean', 1, 'Son chant dure vingt minutes. Prévoyez un siège.', m => {
    m.q(-4, 0, -4, 4, 1.2, 6, A); m.q(-2, 1, -2, 2, 4, 4, A);
    m.f(-8, 2, -14, 8, 15, 13, (x, y, z) => { const t = (z + 13) / 25.4; if (t < 0 || t > 1) return false; const r = 7 * Math.pow(S(Math.pow(t, .62) * Math.PI * .97), .62); return (x / r) ** 2 + ((y - 8.6 - (1 - t) ** 3 * 4) / (r * .88)) ** 2 < 1; }, B);
    m.peint(() => m.f(-8, 0, -12, 8, 9, 14, (x, y, z) => y < 6.4 + (z > 6 ? (z - 6) * .28 : 0) && z > -9, (x) => (F(x + 20) & 1) ? W : A)); m.miroir(() => { m.t(5.4, 5, 3, 10.4, 2.8, -1, 1.5, .8, B); m.peint(() => { m.v(5, 6, 7, W).v(5, 6, 6, B).v(6, 6, 6, B).v(5, 6, 8, W); }); m.t(1, 14, -13, 6, 17.6, -16, 1.6, .9, B); });
    m.t(0, 12, -11, 0, 14.4, -14, 2, 1.6, B); m.p([[0, 14.4, 5, .9], [0, 19, 5, .9]], W); m.miroir(() => m.p([[.6, 19, 5, .9], [3, 21, 5, .9], [4.4, 18.6, 5, .8]], W));
  });
  plan('montgolfiere', 'Montgolfière', 'machines', 1, 'Elle ne plane pas, mais elle en jette.', m => {
    m.q(-3, 0, -3, 3, 4.8, 3, C).creuse(() => m.q(-2, 1.2, -2, 2, 6, 2, 1)); m.peint(() => m.q(-3, 3.6, -3, 3, 4.8, 3, O)); m.miroir(() => { m.q(2, 4.8, 2, 3, 13, 3, C); m.q(2, 4.8, -3, 3, 13, -2, C); }); m.c(0, 0, 8.4, 9.6, 1.2, 1.2, J);
    m.f(-12, 10, -12, 12, 36, 12, (x, y, z) => { const h = (y - 10.6) / 25; if (h < 0 || h > 1) return false; const r = 11.6 * Math.pow(S(Math.PI * Math.pow(h, .72)), .66); return H(x, z) < Math.max(r, h < .2 ? 3.4 : 0); }, (x, y, z) => { if (y > 21 && y < 24.4) return W; return [R, J, B, E, O, M][((F((ang(x, z) + Math.PI) / (Math.PI / 6))) % 6 + 6) % 6]; });
  });
  plan('donut', 'Donut', 'gourmand', 1, 'Le trou est offert.', m => {
    m.q(-5, 0, -3, 5, 1.2, 3, W); m.o(0, 10, 0, 6.4, 3.5, 'z', (x, y, z) => { const a = ang(x, y - 10); return z > -.6 + .9 * S(a * 7) * .9 ? K : C; });
    m.peint(() => { for (let i = 0; i < 34; i++) { const a = i * 2.4, r = 4 + (i * 1.7) % 5; m.e(Co(a) * r, 10 + S(a) * r, 3.2, .9, .8, 1.4, [R, J, B, W, E, O][i % 6]); } });
  });
  plan('pieuvre', 'Pieuvre', 'ocean', 1, 'Huit bras, et toujours pas de monnaie.', m => {
    m.f(-7, 6, -7, 7, 22, 7, (x, y, z) => (H(x, z) / 6.2) ** 2 + ((y - 13.6) / 7.6) ** 2 < 1, M); m.c(0, 0, 4, 9, 5, 5.4, M);
    for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .39, c = Co(a), s = S(a), u = i & 1 ? 1 : -1; const pt = (r, h, d, q) => [c * r - s * d * u, h, s * r + c * d * u, q]; m.p([pt(3.6, 6, 0, 2.2), pt(7, 2.4, .6, 1.9), pt(10.4, 1.4, 2, 1.6), pt(12.6, 2, 4.4, 1.3), pt(12, 4.6, 6.4, 1.1), pt(10, 6, 6, .9)], M); m.peint(() => { for (const r of [6, 8, 10]) { const p = pt(r, .5, r > 9 ? 2 : .8, 0); m.e(p[0], p[1], p[2], 1, 1.2, 1, K); } }); }
    m.miroir(() => m.peint(() => { m.f(0, 10, 2, 6, 17, 8, (x, y, z) => H(x - 2.9, (y - 13.6) * .8) < 1.9 && z > 2, W); m.f(0, 10, 2, 6, 17, 8, (x, y, z) => H(x - 2.5, (y - 13.4) * .9) < 1 && z > 2, B); })); m.peint(() => m.q(-1, 9.6, 3, 1, 10.8, 8, K));
  });
  plan('gateau', 'Gâteau d\'anniversaire', 'gourmand', 1, 'Joyeux anniversaire à la personne qui lit cette étiquette.', m => {
    m.c(0, 0, 0, 1.2, 12, 12, W); m.c(0, 0, 1.2, 8.4, 10, 10, C); m.c(0, 0, 8.4, 14.4, 7, 7, C); m.c(0, 0, 14.4, 19.2, 4.2, 4.2, C);
    const nap = (r, y, h, c) => { m.f(-13, y - 5, -13, 13, y + 1.2, 13, (x, yy, z) => { const q = H(x, z), a = ang(x, z); return q < r + .9 && (yy > y || (q > r - 1 && yy > y - 1.4 - h * Math.max(0, S(a * 6 + y)))); }, c); }; nap(10, 7.4, 3.2, K); nap(7, 13.4, 2.8, W); nap(4.2, 18.4, 2.2, K);
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; m.e(Co(a) * 8.8, 9.6, S(a) * 8.8, 1.1, 1.1, 1.1, i & 1 ? R : W); } for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + .2; m.e(Co(a) * 5.8, 15.4, S(a) * 5.8, 1, 1.1, 1, R); }
    const bg = (x, z, c) => { m.q(x, 19.2, z, x + 1, 24, z + 1, c); m.q(x, 24, z, x + 1, 25.2, z + 1, J).q(x, 25.2, z, x + 1, 26.4, z + 1, O); }; bg(-3, 0, B); bg(2, 0, E); bg(0, 2, M); bg(-1, -3, A); bg(0, 0, W);
  });
  plan('moulin', 'Moulin', 'monuments', 1, 'Ne tournez pas autour : c\'est lui qui tourne.', m => {
    m.f(-11, 0, -11, 11, 2.4, 11, (x, y, z) => H(x, z) < 10.6 - y * 1.2, E); m.f(-8, 1, -8, 8, 24, 8, (x, y, z) => { const r = 7 - (y - 2) * .125; const o = Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * .72); return o < r; }, (x, y) => y < 6 ? O : W);
    m.c(0, 0, 13.2, 14.4, 7.4, 7.4, C); m.f(-6, 23, -7, 6, 30, 7, (x, y, z) => (x / 5) ** 2 + (z / 6) ** 2 + ((y - 23.4) / 6.2) ** 2 < 1, R); m.cz(0, 25, 4, 9, 1.1, C);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .42, c = Co(a), s = S(a); m.f(-16, 8, 8, 16, 42, 9, (x, y) => { const u = x * c + (y - 25) * s, v = -x * s + (y - 25) * c; return u > 0 && u < 15 && Math.abs(v) < .62; }, C); m.f(-16, 8, 8, 16, 42, 9, (x, y) => { const u = x * c + (y - 25) * s, v = -x * s + (y - 25) * c; return u > 3.4 && u < 14.6 && v > .4 && v < 4; }, W); }
    m.peint(() => { m.q(-2, 2.4, 5, 2, 8.4, 8, B); m.q(-1, 9.6, 4, 1, 12, 8, A); m.q(-1, 16.8, 4, 1, 19.2, 8, A); m.q(4, 9.6, -1, 8, 12, 1, A); });
  });
  plan('licorne', 'Licorne', 'legendes', 1, 'Elle existe : vous êtes devant.', m => {
    m.e(0, 14, -2, 4.4, 4.4, 7.4, W); m.miroir(() => { m.p([[2.4, 12, 3, 1.9], [2.4, 5, 3.6, 1.3], [2.4, 0, 3.4, 1.4]], W); m.p([[2.4, 12, -6.6, 2.2], [2.4, 6, -7.6, 1.4], [2.4, 0, -7, 1.4]], W); m.peint(() => { m.q(0, 0, -10, 6, 2.4, 6, M); }); m.f(0, 26, 4, 4, 30, 8, (x, y, z) => z > 5 && z < 6.4 && Math.abs(x - 2) < 1.4 - (y - 27) * .4, W); });
    m.p([[0, 16, 3.6, 3.2], [0, 21, 6.4, 2.6], [0, 25, 8, 2.7], [0, 22.8, 12, 1.9]], W); m.miroir(() => m.peint(() => { m.v(2, 21, 9, B).v(1, 18, 13, K); m.v(2, 20, 9, B); })); m.p([[0, 27.4, 9.6, 1], [0, 34, 12.4, .55]], J);
    const ar = [K, M, A, J, K]; for (let i = 0; i < 9; i++) { const t = i / 8; m.e((i & 1 ? 1 : -1) * .8, 28.6 - t * 12, 6.4 - t * 5.4 + S(t * 3) * -1.2, 1.7, 1.9, 1.7, ar[i % 4]); } for (let i = 0; i < 8; i++) { const t = i / 7; m.e(S(t * 5) * 1.4, 16 - t * 12, -9.4 - S(t * 2.6) * 3.6, 1.6, 1.7, 1.6, ar[i % 4]); }
  });
  plan('sapin', 'Sapin de Noël', 'fete', 1, 'Aiguilles garanties inoffensives sous le pied. Les briques, non.', m => {
    m.c(0, 0, 0, 5, 3, 3.6, R).c(0, 0, 4.8, 6, 4.2, 4.2, J); m.c(0, 0, 5, 9, 1.4, 1.4, C);
    for (const [y, r, h] of [[8, 10.4, 9], [14, 8.4, 8], [19.6, 6.4, 7.4], [25, 4.4, 7]]) m.f(-11, y, -11, 11, y + h, 11, (x, yy, z) => H(x, z) < r * (1 - (yy - y) / (h + 2)) + .7 * S(ang(x, z) * 7 + y), E);
    m.peint(() => m.f(-12, 8, -12, 12, 32, 12, (x, y, z) => { const a = (ang(x, z) + Math.PI) / TAU, u = (y * .16 + a) % 1; return u < .07; }, J)); for (let i = 0; i < 26; i++) { const a = i * 2.4, k = i / 26, y = 9 + k * 19, r = 9.6 * (1 - k * .72); m.e(Co(a) * r, y, S(a) * r, 1.25, 1.25, 1.25, [R, B, W, M, O][i % 5]); }
    m.f(-4, 30, -1, 4, 39, 1, (x, y, z) => { const a = Math.atan2(x, y - 34.6), r = H(x, y - 34.6); return z < 1 && z > -1 && r < 1.7 + 1.9 * Math.max(0, Co(a * 5)); }, J);
  }, { noel: true });
  plan('pyramide', 'Pyramide et sphinx', 'monuments', 1, 'Chantier terminé avec 4 500 ans d\'avance.', m => {
    m.q(-16, 0, -14, 16, 1.2, 16, J); m.f(-14, 1, -14, 14, 22, 12, (x, y, z) => Math.max(Math.abs(x), Math.abs(z + 1.5)) < 12.6 - (F(y / 1.2) - 1) * .78, (x, y, z, a, b) => y > 15.6 ? W : b % 4 === 0 ? J : C); m.creuse(() => m.q(-1, 1.2, 8, 1, 4.8, 12, 1));
    m.q(7, 1.2, 4, 12, 5, 13, O).f(7, 4, 4, 12, 8, 7, (x, y, z) => y < 7.2 - Math.max(0, z - 5) * .6, O); m.miroir(() => 0); m.q(7, 1.2, 13, 8, 2.4, 16, O).q(11, 1.2, 13, 12, 2.4, 16, O); m.q(8, 5, 10, 11, 9.6, 13, C); m.f(6, 4, 9, 13, 11, 13, (x, y, z) => Math.abs(x - 9.5) < 2.6 - Math.max(0, y - 8.6) * .8 && z < 12, (x, y) => (F(y / 1.2) & 1) ? B : J); m.peint(() => m.v(8, 6, 12, B).v(10, 6, 12, B));
  });
  plan('arc', 'Arc de Triomphe', 'monuments', 1, 'Rond-point non fourni.', m => {
    m.q(-15, 0, -8, 15, 1.2, 8, W); m.q(-13, 1.2, -6, 13, 26.4, 6, C); m.q(-14, 21.6, -7, 14, 24, 7, W).q(-13, 24, -6, 13, 28.8, 6, C).q(-14, 28.8, -7, 14, 30, 7, W);
    m.creuse(() => { m.f(-5, 1.2, -9, 5, 18, 9, (x, y) => Math.abs(x) < 4.6 && (y < 12 || H(x, y - 12) < 4.6), 1); m.f(-16, 1.2, -3, 16, 13, 3, (x, y, z) => Math.abs(z) < 2.6 && (y < 8 || H(z, y - 8) < 2.6), 1); });
    m.peint(() => { m.q(-14, 14.4, -8, 14, 15.6, 8, W); m.f(-14, 24, -8, 14, 28.8, 8, (x, y, z) => (F(x + 40) % 3) === 0 && y > 25, W); }); m.miroir(() => { for (const z of [6, -7]) { m.f(5, 3, z, 13, 13, z + 1, (x, y) => ((x - 9) / 3) ** 2 + ((y - 7.4) / 5) ** 2 < 1, W); m.f(6, 16, z, 12, 21, z + 1, (x, y) => y > 16.8 && y < 20.6 && x > 6 && x < 12, W); } });
    m.q(-1, 1.2, -1, 1, 2.4, 1, R).q(-1, 2.4, -1, 0, 3.6, 0, O);
  });
  plan('chateau', 'Château fort', 'monuments', 1, 'Pont-levis en option, courants d\'air de série.', m => {
    m.f(-20, 0, -20, 20, 1.2, 20, (x, y, z) => Math.max(Math.abs(x), Math.abs(z)) < 19, (x, y, z) => Math.max(Math.abs(x), Math.abs(z)) > 16 ? B : W); const cr = (x, z) => (F(x + 60) + F(z + 60)) % 4 < 2;
    m.f(-14, 1, -14, 14, 15, 14, (x, y, z) => { const a = Math.max(Math.abs(x), Math.abs(z)); return a > 11.9 && a < 13.9 && (y < 12 || (y < 13.2 && a > 12.9 && cr(x, z))); }, W);
    const tour = (x, z, r, h, c) => { m.c(x, z, 1.2, h, r, r, W); m.f(x - r - 1, h - .1, z - r - 1, x + r + 1, h + 2.4, z + r + 1, (a, y, b) => { const q = H(a - x, b - z); return q < r + .95 && (y < h + 1.2 || q > r - .3); }, W); m.c(x, z, h + 1.2, h + 1.2 + r * 2.7, r + .4, .5, c); m.c(x, z, h + r * 2.7, h + 3.6 + r * 2.7, .8, .8, O); m.q(x, h + 2 + r * 2.7, z, x + 3, h + 4.4 + r * 2.7, z + 1, O); m.peint(() => m.f(x - r, 5, z - r, x + r, h - 2, z + r, (a, y, b) => (F(y / 1.2) % 6 < 2) && (Math.abs(a - x) < 1 || Math.abs(b - z) < 1), B)); };
    for (const [x, z] of [[13, 13], [-13, 13], [13, -13], [-13, -13]]) tour(x, z, 3.6, 18, B); m.q(-5, 1.2, -7, 5, 22, 3, W); m.f(-6, 21, -8, 6, 24, 4, (x, y, z) => y < 22.8 || (Math.max(Math.abs(x), Math.abs(z + 2)) > 4.8 && cr(x, z)), W); tour(4, 2, 2.6, 26, B); tour(-4, -6, 2.6, 30, B);
    m.miroir(() => tour(4.6, 13.6, 2.4, 13, B)); m.creuse(() => m.f(-3, 1.2, 10, 3, 8, 16, (x, y) => y < 6 || H(x, y - 6) < 2, 1)); m.f(-2, 1.2, 12, 2, 7, 13, (x, y) => y < 6, (x, y, z, a, b) => ((a + b) & 1) ? O : W); m.q(-2, 1.2, 14, 2, 2.4, 20, O); m.peint(() => { m.q(-2, 8.4, 0, 2, 12, 4, B); m.q(-1, 14.4, 0, 1, 18, 4, B); });
  });
  plan('dragon', 'Dragon', 'legendes', 1, 'Très gentil. A mangé. Attendez quand même.', m => {
    const dos = [[0, 3, -30, .8], [6, 2.6, -27, 1.3], [9, 2.8, -21, 1.9], [6, 4.4, -15, 2.8], [1, 8, -9, 4.4], [0, 11, -2, 5.8], [0, 13, 5, 5.2], [0, 18, 10, 3.6], [0, 25, 12.4, 2.8], [0, 31, 12, 2.7]]; m.p(dos, E);
    m.peint(() => m.f(-7, 2, -13, 7, 32, 17, (x, y, z) => Math.abs(x) < 3 && ((z > 8.8 && z > 13.6 - Math.abs(y - 22) * .3) || (y < 9 - Math.max(0, z) * .1 && z < 9)), (x, y) => (F(y / 1.2) & 1) ? M : K)); for (let i = 0; i < 18; i++) { const k = i / 17 * 8.6, a = F(k), f = k - a, p = dos[a], q = dos[a + 1]; const r = lerp(p[3], q[3], f); m.t(lerp(p[0], q[0], f), lerp(p[1], q[1], f) + r * .8, lerp(p[2], q[2], f) - (i > 12 ? r * .8 : 0), lerp(p[0], q[0], f), lerp(p[1], q[1], f) + r * .9 + 2.2, lerp(p[2], q[2], f) - 1 - (i > 12 ? r + .6 : 0), 1, .5, O); }
    m.e(0, 33, 14.6, 3.6, 3, 4, E).f(-3, 32, 16, 3, 36, 24, (x, y, z) => Math.abs(x) < 2.7 - (z - 16) * .1 && y > 33 && y < 35.6 - (z - 16) * .1, E).f(-3, 28, 15, 3, 32, 23, (x, y, z) => Math.abs(x) < 2.4 - (z - 16) * .1 && y > 29.4 - (z - 16) * .12 && y < 31.4 - (z - 15) * .16, E); m.f(-3, 30, 14, 3, 34, 22, (x, y, z) => Math.abs(x) < 1.9 && y > 31 - (z - 15) * .1 && y < 33.4, 0).vide(() => m.q(-1, 31, 15, 1, 32.2, 19, R));
    m.miroir(() => { m.v(1, 26, 21, W).v(1, 26, 18, W).v(1, 28, 20, W); m.p([[2, 35, 12.6, 1.1], [3.4, 38.6, 9.4, .9], [3.6, 41, 7.6, .55]], O); m.peint(() => m.v(3, 28, 16, J).v(3, 28, 17, J).v(2, 28, 17, J)); m.v(1, 29, 22, O); });
    m.miroir(() => { m.p([[4.6, 10, 5, 2.4], [7.4, 5, 7.6, 1.8], [7, 1, 9, 1.6]], E).p([[4.6, 8, -7, 3], [8.4, 5, -5, 2.2], [7.8, 1, -4, 1.7]], E); for (const z of [9, -4]) for (const d of [-1.4, 0, 1.4]) m.q(7 + d - .5, 0, z + 1, 7 + d + .5, 1.2, z + 4, O).q(7 + d - 1, 0, z, 7 + d + 1, 1.2, z + 2, E); });
    m.miroir(() => { const ep = [4, 16, 2], co = [13, 27, -3], pn = [[30, 33, -4], [27, 20, -13], [19, 12, -16]]; m.p([[...ep, 1.7], [...co, 1.4]], E); for (const p of pn) m.p([[...co, 1.2], [...p, .7]], E); m.p([[...co, 1], [14, 31, -2, .5]], O);
      const face = (a, b, c) => { const n = 46; for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const u = i / n, v = j / n, w = 1 - u - v; const s = 1 - .22 * 4 * u * v; const x = a[0] * w + b[0] * u + c[0] * v, y = a[1] * w + b[1] * u + c[1] * v, z = a[2] * w + b[2] * u + c[2] * v; m.vide(() => m.v(F(lerp(a[0], x, s)), F(lerp(a[1], y, s) / 1.2), F(lerp(a[2], z, s)), M)); } }; face(co, pn[0], pn[1]); face(co, pn[1], pn[2]); face(co, pn[2], ep); });
    m.f(-4, 28, 22, 4, 36, 34, (x, y, z) => { const r = .8 + (z - 22) * .24; return H(x, y - 31.8 + (z - 22) * .12) < r * (1 + .2 * S(z * 2 + x)); }, (x, y, z) => { const r = H(x, y - 31.8 + (z - 22) * .12); return r < 1 ? J : r < 2 ? O : R; }); m.creuse(() => m.f(-4, 28, 30, 4, 37, 35, (x, y, z) => (F(x * 7 + y * 3 + z * 5) % 3) === 0, 1));
  }, { nef: true });

  /* ================= RANG 2 : marron, turquoise, citron vert ================= */
  plan('girafe', 'Girafe', 'savane', 2, 'La vue est meilleure d\'en haut.', m => {
    m.f(-6, 0, -8, 6, 1.2, 8, (x, y, z) => (x / 5.8) ** 2 + (z / 7.8) ** 2 < 1, L); m.e(0, 15.4, -1, 3.4, 3.7, 5.6, J); m.miroir(() => { m.p([[2, 14, 2.6, 1.6], [2, 1, 3, 1.1]], J); m.p([[2, 14, -5, 1.7], [2, 1, -5, 1.1]], J); m.peint(() => m.q(0, 0, -8, 6, 2.4, 8, (x, y) => y < 1.2 ? 0 : N)); });
    m.p([[0, 17, 2.6, 2.4], [0, 24, 5, 1.8], [0, 33, 7, 1.6]], J); m.e(0, 34.6, 8, 2, 2, 2.4, J).cz(0, 33.8, 9, 12.4, 1.6, C); m.miroir(() => { m.v(1, 28, 9, X_); m.q(2, 34.8, 7, 3, 36, 8, J); m.v(0, 28, 12, N); m.v(1, 30, 7, N).v(1, 31, 7, N); });
    m.peint(() => m.f(-5, 11, -8, 5, 33, 9, (x, y, z) => { const n = noise2((x + z) * .5 + 30, y * .42 + (z - x) * .22 + 30); return n > .56; }, (x, y, z) => Math.abs(x) < 1 && y < 14 ? C : N)); m.t(0, 16, -6.4, 0, 10, -8, .8, .7, J); m.e(0, 9, -8, 1, 1.4, 1, N);
    m.f(-1, 20, -1, 1, 34, 8, (x, y, z) => { const t = (y - 18) / 15; const c = 2.6 + t * 4.4 - (2.4 - t * .7); return Math.abs(z - c) < .8; }, N);
  });
  const X_ = N;
  plan('lion', 'Lion', 'savane', 2, 'Brushing du matin : quarante minutes.', m => {
    m.e(0, 6, -2.4, 4.8, 6, 5.4, O); m.miroir(() => { m.p([[2.8, 8, 2.6, 2], [2.8, 1, 3.8, 1.5]], O); m.e(4, 3, -3, 2.4, 3.4, 4, O); m.e(2.8, .8, 5, 1.7, 1.3, 1.9, O); m.e(4.4, .8, 1.4, 1.6, 1.2, 2, O); });
    m.f(-9, 6, -3, 9, 24, 6, (x, y, z) => { const r = H(x, (y - 15) * .96), a = ang(x, y - 15); return r < 7 + 1 * S(a * 9) && Math.abs(z - 2) < 3.2 - Math.max(0, r - 4.4) * .5; }, (x, y, z) => H(x, y - 15) > 6 ? N : N); m.e(0, 14.8, 4.4, 4.4, 4.4, 3.4, O); m.e(0, 13, 7.4, 2.3, 1.8, 1.6, C);
    m.miroir(() => { m.v(1, 13, 7, N).v(2, 13, 7, N); m.peint(() => { m.v(1, 13, 7, B); m.v(2, 13, 7, W); }); m.e(4, 20.4, 3, 1.5, 1.6, 1.2, O); }); m.q(-1, 13.2, 8, 1, 14.4, 9.4, N); m.p([[2, 3, -7, 1], [7, 2, -8, 1], [9, 5, -6, .9]], O); m.e(9.4, 7, -5.6, 1.5, 1.7, 1.5, N);
  });
  plan('tortue', 'Tortue de mer', 'ocean', 2, 'Elle arrivera. Elle n\'a jamais dit quand.', m => {
    m.f(-10, 0, -9, 10, 1.2, 9, (x, y, z) => (x / 7) ** 2 + (z / 7.6) ** 2 < 1, C).c(0, 0, 1, 5, 2, 2, C); m.f(-8, 4, -9, 8, 13, 8, (x, y, z) => (x / 6.8) ** 2 + (z / 8) ** 2 + ((y - 6) / 5.4) ** 2 < 1 && y > 5.8, (x, y, z) => { const u = x * .5 + 40, v = z * .43 + 40 + (F(u) & 1) * .5; const du = u - F(u) - .5, dv = v - F(v) - .5; return Math.max(Math.abs(du), Math.abs(dv)) > .34 ? N : E; });
    m.f(-7, 4, -9, 7, 6, 8, (x, y, z) => (x / 6.4) ** 2 + (z / 7.4) ** 2 < 1, L); m.e(0, 7, 10, 2.5, 2.4, 3, L).t(0, 6.4, 6, 0, 6.8, 9, 1.6, 1.6, L); m.miroir(() => { m.v(2, 6, 10, B).v(2, 6, 11, W); m.t(5, 6, 5, 11.6, 5, 2, 1.8, 1.1, L).t(11, 5, 2.4, 13, 4.6, -2, 1.2, .8, L); m.t(4.4, 5.4, -5.6, 7.6, 4.4, -9.4, 1.5, .9, L); }); m.t(0, 5.4, -7, 0, 5, -10, 1, .6, L);
  });
  plan('crocodile', 'Crocodile', 'savane', 2, 'Grand sourire commercial.', m => {
    m.p([[7, 2, -19, .8], [4, 2.4, -15, 1.5], [0, 3.4, -9, 2.8], [0, 4, -2, 3.7], [0, 4, 4, 3.3], [0, 4.4, 8, 2.8]], E); m.peint(() => m.f(-5, 0, -20, 9, 2.6, 9, (x, y) => y < 2.4, L)); m.f(-3, 1.4, 8, 3, 4, 20, (x, y, z) => Math.abs(x) < 2.9 - (z - 9) * .08 && y > 2.4, E).f(-3, 5, 8, 3, 9, 20, (x, y, z) => Math.abs(x) < 2.9 - (z - 9) * .08 && y > 4.8 + (z - 8) * .26 && y < 7.4 + (z - 8) * .2, E);
    m.f(-3, 3.4, 8, 3, 8.4, 20, (x, y, z) => Math.abs(x) > 1.6 - (z - 9) * .08 && Math.abs(x) < 2.8 - (z - 9) * .08 && ((F(z) & 1) ? (y > 3.6 && y < 4.8) : (y > 3.6 + (z - 8) * .26 && y < 4.9 + (z - 8) * .26)), W); m.vide(() => m.q(-2, 3.6, 7, 2, 4.8, 17, R));
    m.miroir(() => { m.e(1.7, 8.4, 9, 1.3, 1.5, 1.4, E).v(1, 7, 10, J); m.p([[3, 3, 4.4, 1.5], [5.6, 1, 6.4, 1.3]], E); m.p([[3, 3, -6, 1.6], [5.6, 1, -5, 1.4]], E); m.v(1, 7, 19, N); }); for (let z = -17; z < 6; z += 2) { const t = clamp((z + 19) / 17, 0, 1); m.t(z < -14 ? 6 - (z + 17) * .7 : z < -9 ? (-9 - z) * .7 : 0, 3 + t * 3.4, z, z < -14 ? 6 - (z + 17) * .7 : z < -9 ? (-9 - z) * .7 : 0, 4.4 + t * 4.4, z, 1, .6, L); }
  });
  plan('burger', 'Burger', 'gourmand', 2, 'Sept étages, zéro cornichon. On a débattu.', m => {
    m.c(0, 0, 0, 3.6, 7.4, 8, O).c(0, 0, 3.6, 6, 8.2, 8.2, N); m.f(-10, 6, -10, 10, 7.2, 10, (x, y, z) => Math.abs(x) + Math.abs(z) < 11.6, J); m.miroir(() => { m.q(9, 4.8, -1, 10, 6, 1, J); }); m.q(-1, 4.8, 9, 1, 6, 10, J).q(-1, 4.8, -10, 1, 6, -9, J);
    m.c(0, 0, 7.2, 8.4, 7.4, 7.4, R); m.f(-11, 8, -11, 11, 11, 11, (x, y, z) => { const r = H(x, z), a = ang(x, z); return y > 8.4 && y < 10.8 && r < 8.8 + 1.1 * S(a * 9) && (y < 9.6 || r < 8 || S(a * 9) > .2); }, L); m.f(-9, 10, -9, 9, 18, 9, (x, y, z) => (H(x, z) / 8.3) ** 2 + ((y - 10.6) / 6.6) ** 2 < 1 && y > 10.7, O);
    m.peint(() => { for (let i = 0; i < 30; i++) { const a = i * 2.4, r = Math.sqrt(i / 30) * 7; m.e(Co(a) * r, 10.6 + 6.6 * Math.sqrt(Math.max(0, 1 - (r / 8.3) ** 2)) - .4, S(a) * r, .7, 1, .7, C); } });
  });
  plan('guitare', 'Guitare', 'fete', 2, 'Accordée par un sourd, jouée par un gaucher.', m => {
    m.q(-5, 0, -3, 5, 1.2, 4, N); const c = (x, y) => Math.min(H(x / 6.6, (y - 7.4) / 6), H(x / 4.8, (y - 16) / 4.8), Math.abs(x) < 3.4 && y > 8 && y < 16 ? .97 : 9); m.f(-8, 1, -2, 8, 22, 2, (x, y, z) => c(x, y) < 1, (x, y) => { const v = c(x, y); return v > .84 ? N : v > .56 ? O : J; });
    m.peint(() => { m.f(-3, 10, 1, 3, 16, 2, (x, y) => H(x, y - 13) < 2.2, N); m.f(-2, 10, 1, 2, 16, 2, (x, y) => H(x, y - 13) < 1.3, N); m.q(-3, 4.8, 1, 3, 6, 2, N); }); m.q(-1, 13, 1, 1, 38, 2.9, N); m.q(-1, 6, 2, 1, 7.2, 3, N); m.q(-2, 38, 1, 2, 43.2, 2.9, N); m.miroir(() => { m.v(2, 32, 1, W).v(2, 34, 1, W); }); for (let y = 21; y < 38; y += 3.6) m.peint(() => m.q(-1, y, 1, 1, y + 1.2, 3, C));
    m.q(-1, 1.2, 2, 1, 3.6, 3, N);
  });
  plan('hibou', 'Hibou', 'jardin', 2, 'Gardien de nuit. Très à cheval sur le règlement.', m => {
    m.p([[-10, 2, 0, 1.4], [0, 2.4, 0, 1.7], [10, 1.6, 0, 1.3]], N); m.q(-3, 0, -2, 3, 1.2, 2, N); m.t(8, 2, 0, 10.4, 5, 1, 1, .7, L).e(11, 6, 1.4, 1.6, 1.2, 1.4, L); m.e(0, 10, -.4, 5.8, 7.2, 4.8, N).e(0, 17.6, 0, 5.4, 4.4, 4.6, N); m.peint(() => { m.f(-5, 3, 1, 5, 15, 6, (x, y, z) => (x / 4) ** 2 + ((y - 9) / 5.6) ** 2 < 1, (x, y, z, a, b) => ((a + b * 2) % 4 + 4) % 4 === 0 ? N : C); });
    m.miroir(() => { m.f(0, 13, 1, 6, 22, 7, (x, y, z) => H(x - 2.6, y - 17.6) < 2.7 && z > 2.4 && z < 5, C); m.f(0, 14, 4, 6, 22, 6, (x, y, z) => H(x - 2.6, y - 17.6) < 1.9 && z < 6, J); m.q(2, 16.8, 5, 3, 19.2, 7, B); m.f(2, 20, -1, 6, 25, 2, (x, y, z) => x > 2.2 + (y - 20) * .4 && x < 5.4 && z < 1.4, N); m.e(5.6, 10, -.6, 1.6, 5.6, 3.6, N); m.q(1, 3.6, 2, 3, 4.8, 5, O); }); m.q(-1, 14.4, 5, 1, 16.8, 7, O);
  });
  plan('automne', 'Arbre d\'automne', 'jardin', 2, 'Balayage des feuilles compris dans le billet.', m => {
    m.f(-9, 0, -9, 9, 2.4, 9, (x, y, z) => H(x, z) < 8.6 - y, L); m.p([[0, 1, 0, 3], [.4, 6, 0, 2.1], [0, 13, 0, 1.9]], N); for (const [x, y, z] of [[5, 18, 2], [-5, 17, -1], [1, 19, -5], [-1, 18, 5]]) m.t(0, 10, 0, x, y, z, 1.4, .9, N);
    for (const [x, y, z, r] of [[0, 23, 0, 7], [6, 19, 2, 5], [-6, 18.6, -1, 5.2], [1, 19.6, -6, 5], [-1, 19, 6, 5], [3, 26, -2, 4.4], [-3, 26, 2, 4.2]]) m.f(x - r, y - r, z - r, x + r, y + r, z + r, (a, b, c) => (a - x) ** 2 + (b - y) ** 2 * 1.15 + (c - z) ** 2 < r * r, (a, b, c) => { const n = noise2(a * .33 + 40, b * .3 + c * .37 + 40); return n > .64 ? R : n > .36 ? O : J; });
    m.peint(() => m.f(-9, 0, -9, 9, 2.4, 9, (x, y, z, a, b, c) => ((a * 7 + c * 5) % 9 + 9) % 9 === 0 && H(x, z) > 3, (x) => x > 0 ? O : R));
  });
  plan('tournesol', 'Tournesol', 'jardin', 2, 'Il suit le soleil. Et les gens louches.', m => {
    m.c(0, 0, 0, 6, 3.2, 4, T).c(0, 0, 6, 7.2, 4.6, 4.6, W); m.p([[0, 6, 0, 1], [.6, 14, 0, .95], [0, 23, 0, 1.2], [0, 24, 1.6, 1.4]], E); m.miroir(() => 0); m.f(0, 10, -3, 9, 16, 3, (x, y, z) => Math.abs(z) < 2.5 * S(clamp(x / 8.4, 0, 1) * Math.PI) + .3 && Math.abs(y - 11.4 - x * .34) < .9, L).f(-9, 14, -3, 0, 20, 3, (x, y, z) => Math.abs(z) < 2.5 * S(clamp(-x / 8.4, 0, 1) * Math.PI) + .3 && Math.abs(y - 15.4 + x * -.3) < .9, L);
    m.f(-11, 14, 1, 11, 36, 5, (x, y, z) => { const r = H(x, y - 25), a = ang(x, y - 25); return z < 3 && r < 7.6 + 2.6 * Math.abs(S(a * 7)); }, (x, y, z) => { const r = H(x, y - 25), a = ang(x, y - 25); return r > 7.6 && Math.abs(S(a * 7)) < .5 ? O : J; }); m.f(-5, 19, 3, 5, 31, 5, (x, y, z) => H(x, y - 25) < 4.9 && z < 4.4, (x, y) => H(x, y - 25) > 3.4 ? N : ((F(x + 20) + F(y / 1.2)) & 1) ? N : O);
  });
  plan('ile', 'Île au trésor', 'ocean', 2, 'Wi-Fi inexistant. Bonheur illimité.', m => {
    m.f(-14, 0, -14, 14, 1.2, 14, (x, y, z) => H(x, z) < 13.4, (x, y, z) => { const r = H(x * .92, z) + S(ang(x, z) * 3) * .8; return r > 11.6 ? W : r > 9 ? T : A; }); m.f(-9, 1, -9, 9, 7, 9, (x, y, z) => ((x + 1) / 8) ** 2 + (z / 7) ** 2 + (y / 5.4) ** 2 < 1, C); m.p([[-2, 4, -1, 1.5], [-3.6, 10, -1.4, 1.2], [-2.6, 17, -1, 1.1], [0, 22, 0, 1.1]], N); m.peint(() => { for (const y of [8.6, 13.4, 18.2]) m.q(-6, y, -4, 3, y + 1, 2, C); });
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + .3, c = Co(a), s = S(a); m.p([[0, 22.6, 0, 1.1], [c * 4.4, 24, s * 4.4, 1.2], [c * 8, 21.6, s * 8, 1], [c * 9.8, 18, s * 9.8, .7]], i & 1 ? E : L); } m.e(1.4, 21, 1.4, 1.1, 1.1, 1.1, N).e(-1.2, 20.8, 1.2, 1.1, 1.1, 1.1, N);
    m.q(2, 3.6, 2, 6, 6, 5, N); m.q(2, 6, 2, 6, 7.2, 5, J); m.t(-6, 3, 3.6, -7, 9, 4.4, .6, .6, W); m.f(-12, 8, -1, -2, 11, 10, (x, y, z) => H(x + 7, z - 4.4) < 4.4 - (y - 8.4) * 1.3 && y > 8.4, (x, y, z) => (F(ang(x + 7, z - 4.4) * 1.3 + 9) & 1) ? R : W);
  });
  plan('cerisier', 'Cerisier en fleurs', 'jardin', 2, 'Floraison garantie douze mois sur douze.', m => {
    m.f(-11, 0, -9, 11, 2.4, 9, (x, y, z) => (x / 10.6) ** 2 + (z / 8.6) ** 2 < 1 - y * .06, (x, y, z) => Math.abs(z - 3 - S(x * .4) * 2) < 1.5 && y < 2.4 ? T : L); m.p([[2, 1, -2, 2.8], [1, 6, -2, 2], [-1.4, 11, -2, 1.8], [-3, 15, -1, 1.5]], N).p([[-.6, 9, -2, 1.6], [4, 13, -1, 1.3], [7.6, 16, 0, 1]], N).p([[-3, 14, -1, 1.2], [-8, 17, 0, .9]], N);
    for (const [x, y, z, r] of [[-3, 21, -1, 6], [3.6, 19.6, -2, 5.2], [8, 18, 0, 4.4], [-8.4, 19, 0, 4.4], [-1, 23.4, -3, 4.6], [0, 19, 3.4, 4.2]]) m.f(x - r, y - r, z - r, x + r, y + r, z + r, (a, b, c) => (a - x) ** 2 + ((b - y) * 1.35) ** 2 + (c - z) ** 2 < r * r, (a, b, c) => { const n = noise2(a * .45 + 60, b * .4 + c * .5 + 60); return n > .66 ? W : n > .3 ? K : K; });
    m.peint(() => m.f(-11, 0, -9, 11, 2.4, 9, (x, y, z, a, b, c) => ((a * 5 + c * 3) % 8 + 8) % 8 === 0, K)); m.q(-9, 1.2, 1, -7, 2.4, 6, R).q(-9, 2.4, 2, -7, 3.6, 5, R);
  });
  plan('renne', 'Renne', 'fete', 2, 'Nez rouge, cœur d\'or, sabots propres.', m => {
    m.e(0, 11, -1.4, 3.8, 3.7, 6, N); m.miroir(() => { m.p([[2.1, 10, 2.6, 1.7], [2.1, 0, 3, 1.1]], N); m.p([[2.1, 10, -5.4, 1.8], [2.1, 0, -5.6, 1.1]], N); m.peint(() => m.q(0, 0, -8, 5, 1.2, 6, C)); m.p([[1, 24, 6, .8], [3.4, 28, 5, .7], [7, 31, 5, .7], [7.4, 35, 5, .5]], C); m.p([[4.4, 29, 5, .7], [4, 33.4, 5, .5]], C); m.p([[6.6, 30.6, 5, .6], [9.4, 32, 5, .5]], C); m.t(2.4, 22, 5.6, 5, 22.6, 4.8, 1, .7, N); m.v(2, 17, 8, B).v(2, 17, 7, W); });
    m.p([[0, 13, 2.6, 2.5], [0, 18, 5, 2], [0, 21, 6.4, 2.6]], N); m.t(0, 20.4, 8, 0, 19.4, 10.4, 1.9, 1.6, C); m.e(0, 20.6, 12, 1.5, 1.5, 1.4, R); m.f(-4, 14, 1, 4, 17, 8, (x, y, z) => { const r = H(x, z - 4.4); return y > 14.4 && y < 16.8 && r < 3.3; }, R); m.e(0, 14.2, 7.6, 1, 1.2, 1, J); m.e(0, 13, -7.6, 1.2, 1.4, 1.2, W);
  }, { noel: true });
  plan('pagode', 'Pagode', 'monuments', 2, 'Cinq toits, pour cinq fois moins de pluie.', m => {
    m.q(-12, 0, -12, 12, 1.2, 12, L).q(-10, 1.2, -10, 10, 3.6, 10, C); m.miroir(() => 0); m.q(-2, 1.2, 10, 2, 2.4, 12, C);
    for (let i = 0; i < 5; i++) { const y = 3.6 + i * 7.2, r = 7.6 - i * 1.1; m.q(-r, y, -r, r, y + 4.8, r, W); m.peint(() => { m.f(-9, y, -9, 9, y + 4.8, 9, (x, yy, z) => { const a = Math.max(Math.abs(x), Math.abs(z)) > r - 1.2; return a && (Math.min(Math.abs(Math.abs(x) - r), Math.abs(Math.abs(z) - r)) < 1.1 && Math.abs(Math.abs(x) - Math.abs(z)) < 1.1 || Math.min(Math.abs(x), Math.abs(z)) < 1.1); }, R); });
      m.f(-13, y + 4.6, -13, 13, y + 9.4, 13, (x, yy, z) => { const h = (yy - y - 4.8) / 1.2, a = Math.max(Math.abs(x), Math.abs(z)), b = Math.min(Math.abs(x), Math.abs(z)); const co = Math.max(0, b / a - .6) * 2.6; return h >= 0 && a < r + 3.6 - h * 1.5 + (h < 2 ? co * .5 : 0) && h < 3 && (h > .9 || a < r + 1.6) || (h >= 1 && h < 2.6 && a > r + 2 && a < r + 3.8 && b > r + 1.8); }, i & 1 ? T : T); }
    m.c(0, 0, 40, 44, 1.6, 1.2, J).c(0, 0, 44, 50, .8, .8, J).c(0, 0, 45.6, 46.8, 1.8, 1.8, J); m.peint(() => m.q(-1, 3.6, 7, 1, 7.2, 8, N));
  });

  /* ================= RANG 3 : noir et gris ================= */
  plan('panda', 'Panda', 'savane', 3, 'Mange, dort, recommence.', m => {
    m.e(0, 6.4, -1, 5.6, 6.4, 5, W).e(0, 14.6, .4, 5, 4.4, 4.2, W); m.miroir(() => { m.e(4, 1.8, 4, 2.3, 2.2, 3.6, X); m.p([[4.4, 10, .6, 1.9], [5, 7, 3.4, 1.7], [2.6, 7, 5.4, 1.5]], X); m.e(3.8, 18.6, 0, 1.8, 1.7, 1.3, X); m.peint(() => { m.f(0, 12, 2, 5, 17, 6, (x, y, z) => ((x - 2.2) / 1.7) ** 2 + ((y - 14.6) / 1.9) ** 2 < 1, X); m.v(1, 12, 4, W); m.v(4, 1, 7, K).v(3, 1, 7, K); }); }); m.q(-1, 12, 4, 1, 13.2, 5.4, X); m.peint(() => m.f(-6, 8, -6, 6, 11, 5, (x, y, z) => y > 8.6 && z < 4, X)); m.p([[0, 5, 7, .8], [2, 14, 7.6, .7]], L); m.t(2, 14, 7.6, 5, 15.6, 8, .8, .5, E).t(1.4, 11, 7.4, -2, 13, 8.4, .8, .5, E);
  });
  plan('manchot', 'Manchots', 'ocean', 3, 'Papa gère. Papa panique un peu.', m => {
    m.f(-9, 0, -7, 10, 2.4, 7, (x, y, z) => ((x - .5) / 9) ** 2 + (z / 6.6) ** 2 < 1 - y * .08, W); m.peint(() => m.f(-9, 0, -7, 10, 1.2, 7, () => true, A)); const mc = (cx, cz, s, dos, ven) => { m.e(cx, 2.4 + 6 * s, cz, 4 * s, 6.4 * s, 3.6 * s, dos).e(cx, 2.4 + 13.4 * s, cz + .2, 3 * s, 2.8 * s, 2.8 * s, X); m.peint(() => { m.f(cx - 4 * s, 2.4, cz + .8 * s, cx + 4 * s, 2.4 + 11.6 * s, cz + 4 * s, (x, y, z) => ((x - cx) / (3 * s)) ** 2 + ((y - 2.4 - 5.6 * s) / (5.8 * s)) ** 2 < 1, ven); }); };
    mc(-2, -1, 1.15, X, W); m.peint(() => { m.f(-6, 14, -3, 3, 17, 5, (x, y, z) => z > 1 && y < 16.8, J); }); for (const s of [-1, 1]) { m.p([[-2 + s * 4.4, 13, -1, 1.2], [-2 + s * 6, 7, -.6, .9]], X); m.q(-2 + (s > 0 ? 0 : -3), 2.4, 1, -2 + (s > 0 ? 3 : 0), 3.6, 5, O); m.v(-2 + (s > 0 ? 1 : -2), 15, 1, W); } m.q(-3, 16.8, 2, -1, 18, 4.4, O); mc(6, 3, .55, G, W); m.q(5, 9.4, 4, 7, 10.6, 6, O); m.v(5, 8, 4, W).v(6, 8, 4, W); m.q(4, 2.4, 4, 8, 3.6, 6, O);
  });
  plan('vache', 'Vache', 'mare', 3, 'Meuh. (Traduction : bonjour.)', m => {
    m.f(-6, 6, -9, 6, 16, 6, (x, y, z) => (x / 4.8) ** 4 + ((y - 11) / 4.4) ** 4 + ((z + 1.6) / 7) ** 4 < 1, W); m.miroir(() => { m.c(3, 3.4, 0, 8, 1.5, 1.7, W).c(3, -6.4, 0, 8, 1.5, 1.7, W); m.peint(() => m.q(0, 0, -9, 6, 1.2, 6, X)); m.q(3, 18, 6, 6, 19.2, 8, X); m.p([[2.4, 19.6, 6.6, .8], [3.4, 22.6, 7, .6]], C); });
    m.e(0, 16.4, 7.6, 3.4, 3.8, 3.4, W).f(-4, 12, 9, 4, 16, 13, (x, y, z) => (x / 3) ** 2 + ((y - 14) / 2.2) ** 2 + ((z - 10) / 2.6) ** 2 < 1, K); m.miroir(() => m.peint(() => { m.v(2, 14, 10, X); m.v(1, 11, 11, M); m.v(1, 11, 12, M); })); m.peint(() => { for (const [x, y, z, r] of [[4.6, 13, 0, 2.8], [-4.8, 10.6, -4, 3], [-4.6, 14, 2.6, 2], [4.4, 9, -6.4, 2.2], [1, 15.6, -5, 2.6], [2.6, 18, 7, 2.2]]) m.e(x, y, z, r, r, r, X); }); m.e(0, 6.4, -4.4, 2.2, 1.8, 2, K); m.p([[0, 14, -8.4, .8], [0, 6, -9.6, .7]], W).e(0, 5, -9.6, 1, 1.3, 1, X); m.q(-1, 10.8, 8, 1, 13.2, 10, J);
  });
  plan('elephant', 'Éléphant', 'savane', 3, 'Il se souvient de votre dernière visite.', m => {
    m.e(0, 12.6, -3.4, 7, 7, 8.6, G); m.miroir(() => { m.c(4, 2.4, 0, 11, 2.4, 2.6, G).c(4, -8.4, 0, 11, 2.4, 2.6, G); m.q(3, 0, 4, 6, 1.2, 5.4, W).q(3, 0, -7, 6, 1.2, -5.6, 0); m.f(4, 10, 2, 13, 25, 6, (x, y, z) => ((x - 7.6) / 4.6) ** 2 + ((y - 18) / 6) ** 2 < 1 && Math.abs(z - 3.6 + (x - 5) * .24) < 1, G); m.peint(() => m.f(5, 11, 3, 13, 24, 7, (x, y, z) => ((x - 8) / 3) ** 2 + ((y - 18) / 4.4) ** 2 < 1 && z > 3.6 - (x - 5) * .24, K)); m.p([[2.6, 14, 9.4, 1], [3.4, 11.6, 12, .9], [3.2, 12.4, 14.4, .6]], W); m.v(3, 15, 9, X).v(3, 16, 9, X); m.peint(() => m.v(3, 16, 9, W)); });
    m.e(0, 18, 6, 5, 5.4, 5, G); m.p([[0, 16, 10, 2.2], [0, 10, 13, 1.8], [0, 6.6, 16, 1.5], [0, 9.6, 19, 1.3], [0, 14, 19.4, 1.1]], G); m.p([[0, 14, -11.6, .8], [0, 7, -12.6, .6]], G).e(0, 6, -12.6, 1, 1.4, 1, X);
  });
  plan('requin', 'Requin', 'ocean', 3, 'Il veut juste un câlin. Avec les dents.', m => {
    m.f(-6, 0, -6, 6, 1.2, 6, (x, y, z) => H(x, z) < 5.6, T).q(-1, 1, -2, 1, 6, 1, T); m.f(-6, 3, -17, 6, 16, 14, (x, y, z) => { const t = (z + 16) / 29; if (t < 0 || t > 1) return false; const r = 5 * Math.pow(S(Math.pow(t, .74) * Math.PI), .8) + .5; return (x / r) ** 2 + ((y - 9 - (t > .8 ? (t - .8) * 6 : 0)) / (r * .98)) ** 2 < 1; }, (x, y, z) => y < 8.4 ? W : G);
    m.creuse(() => m.f(-4, 5, 7, 4, 9.6, 15, (x, y, z) => y > 6.4 && y < 9.4 && z > 7.6, 1)); m.f(-3, 6, 6, 3, 9.6, 8, (x, y) => Math.abs(x) < 3 && y > 6, R); m.miroir(() => { for (let z = 8; z < 13; z += 1) { const t = (z + 16) / 29, r = 5 * Math.pow(S(Math.pow(t, .74) * Math.PI), .8) - .3; if ((z & 1) === 0) m.v(F(r), 7, z, W); else m.v(F(r), 5, z, W); } m.v(3, 9, 7, X); m.peint(() => m.v(3, 9, 7, X).v(4, 9, 7, X).v(4, 8, 5, X)); m.f(3, 5, -2, 13, 8, 6, (x, y, z) => z < 4 - (x - 3) * .7 && z > -1 - (x - 3) * .24 && Math.abs(y - 7.4 + (x - 3) * .18) < .9 && x < 11, G); m.f(1, 5, -11, 5, 7.4, -7, (x, y, z) => z < -7 - (x - 1) * .5 && y > 5.8, G); });
    m.f(-1, 12, -5, 1, 21, 3, (x, y, z) => z < 2 - (y - 12) * .72 && z > -3.6 - (y - 12) * .12 && y < 19.6, G); m.f(-1, 2, -22, 1, 20, -14, (x, y, z) => { const u = y - 9.4; return z < -14 - Math.abs(u) * .62 && z > -17.4 - Math.abs(u) * .5 && u < 8.6 && u > -6; }, G);
  });
  plan('coccinelle', 'Coccinelle', 'jardin', 3, 'Sept points, comme demandé par le comité.', m => {
    m.f(-12, 0, -9, 12, 1.2, 9, (x, y, z) => Math.abs(z) < 7.4 * S(clamp((x + 12) / 23, 0, 1) * Math.PI) ** .8, (x, y, z) => Math.abs(z) < 1 || (F(Math.abs(z) + x + 40) % 5) === 0 ? L : E); m.f(-7, 1, -7, 7, 9, 7, (x, y, z) => ((x + .6) / 6.4) ** 2 + (z / 5.6) ** 2 + ((y - 2) / 6) ** 2 < 1 && y > 2.4, (x, y, z) => Math.abs(z) < 1 ? X : R); m.f(-6, 1, -5, 6, 2.5, 5, (x, y, z) => ((x + .6) / 5.6) ** 2 + (z / 4.8) ** 2 < 1, X);
    m.peint(() => { for (const [x, y, z] of [[-3.4, 6.4, 3], [1.4, 6.4, 3.4], [-1, 4, 5.2], [-3.4, 6.4, -3], [1.4, 6.4, -3.4], [-1, 4, -5.2], [3.8, 4.4, 3], [3.8, 4.4, -3]]) m.e(x, y, z, 1.5, 1.5, 1.4, X); }); m.e(6.2, 4, 0, 2.8, 2.7, 3.2, X); for (const s of [2, -3]) { m.v(7, 3, s, W).v(7, 4, s, W).v(8, 3, s, W); m.t(7, 6, s + .5, 9.6, 9, s * 1.3 + .5, .6, .6, X); for (const x of [-4, 0, 4]) m.t(x, 2.4, s > 0 ? 4 : -4, x, 1, s > 0 ? 7 : -7, .8, .7, X); }
  });
  plan('chat', 'Chat', 'mare', 3, 'A fait tomber le plan de travail. Ne regrette rien.', m => {
    m.e(0, 5.6, -1.6, 4.4, 5.8, 4.8, O).e(0, 13.4, .6, 4.2, 3.9, 3.7, O); m.miroir(() => { m.p([[1.9, 7, 2, 1.5], [1.9, 0, 3, 1.3]], O).e(3.4, 2, -1, 2, 2.4, 3.6, O); m.f(1, 15, -1, 5, 21, 2, (x, y, z) => Math.abs(x - 2.8) < 2 - (y - 15.6) * .42 && z < 1.4, O); m.peint(() => { m.v(2, 13, 1, K); m.f(0, 12, 3, 4, 15, 5, (x, y) => Math.abs(x - 2) < 1.1 && y > 13.2, E); m.v(1, 11, 4, X); m.v(1, 11, 3, X); m.q(1, 0, 3, 3, 1.2, 6, W); }); m.t(2.4, 12, 4, 7, 12.6, 4, .5, .5, W); });
    m.e(0, 11.8, 4, 1.8, 1.3, 1.2, W); m.v(0, 10, 4, K).v(-1, 10, 4, K); m.peint(() => { m.f(-5, 3, 1, 5, 11, 5, (x, y, z) => (x / 2.4) ** 2 + ((y - 7) / 3.6) ** 2 < 1, W); m.f(-6, 3, -8, 6, 12, 1, (x, y, z) => (F(y / 1.2) % 3) === 0 && (z < -1.4 || Math.abs(x) > 3), C); m.q(-1, 15.6, -4, 1, 18, 5, C); }); m.p([[2, 1.4, -6, 1.2], [6.4, 1.6, -5, 1.2], [8, 4, -2, 1.1], [7.2, 7, 0, 1]], O); m.e(7.2, 8, .2, 1.1, 1.2, 1.1, W);
  });
  plan('locomotive', 'Locomotive', 'machines', 3, 'Tchou-tchou contractuel toutes les heures.', m => {
    m.q(-7, 0, -18, 7, 1.2, 19, G); for (let z = -17; z < 18; z += 3) m.peint(() => m.q(-7, 0, z, 7, 1.2, z + 1.5, N)); m.miroir(() => m.q(3, 1.2, -18, 4, 2.4, 19, X));
    m.q(-4, 5, -15, 4, 6.4, 15, R); m.cz(0, 11, -5, 13, 4.3, X).cz(0, 11, 13, 14.4, 3.4, G); m.peint(() => { for (const z of [-1, 4, 9]) m.cz(0, 11, z, z + 1, 5, J); }); m.q(-5, 6, -15, 5, 18, -5, R).creuse(() => { m.q(-4, 7.2, -14, 4, 17, -6, 1); m.q(-6, 12, -13, 6, 16.4, -8, 1); m.q(-3, 7.2, -16, 3, 16.4, -14, 1); }); m.q(-6, 18, -16, 6, 19.4, -4, X); m.peint(() => { m.q(-5, 10.8, -15, 5, 12, -5, J); m.q(-3, 13, -6, -1, 16, -5, A); m.q(1, 13, -6, 3, 16, -5, A); });
    m.c(0, 10, 15, 20.4, 1.5, 1.7, X).c(0, 10, 20.4, 22.8, 2.6, 3, X); m.c(0, 4, 15, 18, 1.8, 1.8, J).c(0, -1, 15, 17, 1.3, 1.3, J); m.e(0, 25, 9, 2.4, 1.9, 2.4, W).e(0, 28, 7, 3.4, 2.6, 3.4, W).e(1, 31.4, 3.4, 4, 3, 4, W); m.miroir(() => { for (const [z, r] of [[-11, 3.6], [-3, 3.6], [5, 3.6]]) { m.cx(r + 2.2, z, 4, 5, r, (x, y, zz) => { const q = H(y - r - 2.2, zz - z); return q > r - 1.2 || q < 1 || Math.abs(Math.abs(y - r - 2.2) - Math.abs(zz - z)) < .7 ? R : 0; }); } m.cx(4.4, 12, 3.4, 4.6, 2, R); m.q(5, 5.4, -11, 6, 6.6, 5, G); m.v(4, 9, 13, J); }); m.f(-5, 1.6, 14, 5, 7, 20, (x, y, z) => z < 19.4 - (y - 1.6) * .9 - Math.abs(x) * .35, (x) => (F(x + 20) & 1) ? R : J); m.cz(0, 17, 12, 14.4, 1.5, J);
  });
  plan('piano', 'Piano à queue', 'fete', 3, 'Seules les briques blanches et noires.', m => {
    const forme = (x, z) => x > -8.9 && x < 9 && z < 6 && (z > -1 || (x < 0 ? z > -14 + Math.max(0, x + 5) * .9 : z > -8 + x * .8 - (x > 4 ? (x - 4) * -.2 : 0))); m.f(-9, 7, -15, 9, 11, 6, (x, y, z) => forme(x, z) && y > 7.2, X); m.creuse(() => m.f(-9, 9.6, -15, 9, 12, 3, (x, y, z) => forme(x + 1.3, z) && forme(x - 1.3, z) && forme(x, z - 1.4) && z < 2, 1)); m.peint(() => m.f(-9, 8, -15, 9, 9.7, 3, (x, y, z) => forme(x + 1.3, z) && forme(x - 1.3, z) && forme(x, z - 1.4) && z < 2, J));
    m.creuse(() => m.q(-8, 9.6, 3, 8, 12, 6, 1)); m.q(-8, 8.4, 3, 8, 9.6, 7, W); for (let x = -8; x < 8; x++) if ([1, 2, 4, 5, 6].includes(((x + 8) % 7))) m.q(x, 9.6, 3, x + 1, 10.8, 5, X); m.miroir(() => m.c(7.6, 4.4, 0, 7.4, 1.1, 1.1, X)); m.c(-6, -10, 0, 7.4, 1.1, 1.1, X); m.q(-1, 1.2, 1, 1, 7.4, 2, X).q(-2, 0, 1, 2, 1.2, 4, J); m.t(8, 10, -4, 4, 20, -4, .5, .5, J);
    m.f(-10, 10, -15, 9, 32, 3, (x, y, z) => { const u = (x + 9) / .82; const xx = u - 9; return Math.abs((y - 10.4) - (x + 9) * .86) < 1.25 && forme(xx, z) && z < 2 && y > 10; }, X); m.q(-5, 10.8, 1, 5, 14.4, 2, X); m.q(-3, 12, 2, 3, 15.6, 3, W); m.q(-4, 5, 11, 4, 6.2, 15, R); m.miroir(() => { m.q(3, 0, 11, 4, 5, 12, X).q(3, 0, 14, 4, 5, 15, X); });
  });
  plan('eiffel', 'Tour Eiffel', 'monuments', 3, 'Trois étages, 12 millions de sosies en porte-clés.', m => {
    const pr = y => y < 12 ? 11.4 - y * .33 : y < 24 ? 7.2 - (y - 12) * .26 : Math.max(.9, 4 * Math.pow(1 - (y - 24) / 44, 1.5) + .6), ep = y => y < 12 ? 3.4 : y < 24 ? 2.4 : 9; m.f(-15, 0, -15, 15, 1.2, 15, (x, y, z) => Math.max(Math.abs(x), Math.abs(z)) < 13.6, G);
    m.f(-13, 1, -13, 13, 68, 13, (x, y, z) => { const r = pr(y), a = Math.max(Math.abs(x), Math.abs(z)), b = Math.min(Math.abs(x), Math.abs(z)); if (a > r) return false; if (y > 30) return true; if (b < r - ep(y)) return false; const f = a > r - 1.2; return f ? ((F(y / 1.2) + F(b + 20)) % 3 !== 0 || b > r - 1.2 || b < r - ep(y) + 1.1) : b > r - 1.2; }, N); m.miroir(() => 0);
    m.f(-13, 6, -13, 13, 13, 13, (x, y, z) => { const a = Math.max(Math.abs(x), Math.abs(z)), b = Math.min(Math.abs(x), Math.abs(z)); return a > 7.2 && a < 8.4 && b < 7 && H(b, y - 2.4) > 7 && H(b, y - 2.4) < 9 && y < 13; }, N);
    m.q(-9, 12, -9, 9, 13.2, 9, N).q(-9, 13.2, -9, 9, 14.4, 9, C).creuse(() => m.q(-5, 11, -5, 5, 15, 5, 1)); m.q(-6, 24, -6, 6, 25.2, 6, N).q(-6, 25.2, -6, 6, 26.4, 6, C); m.q(-2, 60, -2, 2, 61.2, 2, N).q(-2, 61.2, -2, 2, 62.4, 2, C).q(-1, 62, -1, 1, 70, 1, N).q(-1, 70, -1, 1, 71.2, 1, R);
  }, { nef: true });
  plan('astronaute', 'Astronaute', 'espace', 3, 'Un petit pas pour lui, 500 briques pour vous.', m => {
    m.f(-10, 0, -10, 10, 3.6, 10, (x, y, z) => H(x, z) < 9.6 - y * .5, G); m.creuse(() => { m.e(6, 3.8, 5, 2, 1.4, 2, 1); m.e(-6, 3.8, -5, 2.4, 1.4, 2.4, 1); }); m.miroir(() => { m.p([[2.2, 12, 0, 2.3], [2.4, 4.6, .4, 1.9]], W); m.q(1, 3.6, -2, 4, 6, 3, G); m.p([[4.6, 18, 0, 1.8], [7, 13.4, 1.2, 1.7]], W); m.e(7.4, 12, 1.4, 1.6, 1.6, 1.6, G); m.peint(() => { m.q(4, 15.6, -3, 9, 16.8, 4, R); m.q(0, 8.4, -4, 5, 9.6, 4, B); }); });
    m.e(0, 15.4, 0, 4.4, 5, 3.3, W).e(0, 23.4, .4, 4.6, 4.4, 4.4, W); m.peint(() => { m.f(-4, 20, 2, 4, 27, 6, (x, y, z) => (x / 3.3) ** 2 + ((y - 23.4) / 2.7) ** 2 < 1 && z > 1.6, O); m.f(-4, 23, 2, 4, 26, 6, (x, y, z) => x > 0 && x < 2.2 && y > 24 && z > 2, J); m.q(-2, 15.6, 2, 2, 18, 5, G); m.v(-2, 13, 3, R).v(1, 13, 3, B).v(0, 14, 3, J); }); m.q(-4, 12, -6, 4, 21.4, -2, G); m.miroir(() => m.q(2, 21.4, -5, 3, 27, -4, G)); m.v(2, 22, -5, R);
    m.q(8, 3.6, -3, 9, 21, -2, G).img(['BBWWRR', 'BBWWRR', 'BBWWRR'], 9, 14, -3, 1);
  });
  const D2 = J;
  plan('cavalier', 'Cavalier d\'échecs', 'fete', 3, 'Il avance en L. Le musée est tout droit. Il est perdu.', m => {
    m.q(-7, 0, -7, 7, 1.2, 7, (x, y, z) => ((F((x + 7) / 2) + F((z + 7) / 2)) & 1) ? W : N); m.c(0, 0, 1.2, 3.6, 5.8, 5.8, X).c(0, 0, 3.6, 7.2, 5, 3.8, X).c(0, 0, 7.2, 8.4, 4.8, 4.8, X); m.peint(() => m.c(0, 0, 3.6, 4.8, 6, 6, D2));
    m.p([[-1, 8, 0, 3.7], [-2, 13, 0, 3.6], [-1, 18, 0, 3.5], [1, 22, 0, 3.1]], X).p([[1, 22.6, 0, 3], [5, 20, 0, 2.3], [7.6, 17.8, 0, 1.9]], X).t(3, 18, 0, 6, 17, 0, 1.6, 1.4, X); for (const s of [1.4, -1.4]) m.t(-.6, 24, s, -.8, 27.6, s, 1.2, .6, X);
    m.f(-7, 9, -1, 0, 28, 1, (x, y, z) => { const t = (y - 9) / 17; return x < -3.8 + t * 3.4 - .4 * S(y * 2.4) && x > -6.6 + t * 4.2 - .6 * S(y * 2.4); }, G); m.peint(() => { for (const s of [2, -3]) { m.v(3, 18, s, W); m.v(8, 14, s === 2 ? 1 : -2, G); } m.q(6, 15.6, -3, 11, 16.8, 3, G); });
  });
  plan('trex', 'Tyrannosaure', 'legendes', 3, 'Bras courts, idées longues.', m => {
    m.p([[0, 9, -26, .8], [0, 11, -20, 1.8], [0, 14, -12, 3.4], [0, 16, -3, 5.2], [0, 20, 5, 4.2], [0, 25, 8.4, 3.2]], E); m.peint(() => { m.f(-6, 6, -22, 6, 26, 14, (x, y, z) => Math.abs(x) < 3 && (z > 0 ? z > 5.6 + (y - 16) * .5 : y < 13 - Math.max(0, z + 12) * .16), C); m.f(-7, 8, -26, 7, 32, 12, (x, y, z) => (F(z / 2 + 30) % 3) === 0 && y > 15 + z * .3, L); });
    m.f(-4, 26, 5, 4, 33, 18, (x, y, z) => Math.abs(x) < 3.9 - Math.max(0, z - 11) * .16 && y > 27.4 && y < 32.4 - Math.max(0, z - 11) * .26 + (z < 10 ? .8 : 0), E).f(-4, 21, 5, 4, 26, 17, (x, y, z) => Math.abs(x) < 3.4 - Math.max(0, z - 11) * .14 && y > 22 + (z - 6) * .02 && y < 24.8 - (z - 6) * .06, E); m.f(-3, 24, 5, 3, 28, 9, () => true, E); m.vide(() => m.q(-2, 24, 9, 2, 25.2, 14, R)); m.miroir(() => { for (let z = 9; z < 17; z += 2) m.v(F(3.4 - Math.max(0, z - 11) * .16), 22, z, W).v(F(2.9 - Math.max(0, z - 11) * .14), 20, z - 1, W); m.v(3, 25, 10, J).v(3, 25, 9, X); m.v(1, 25, 17, X); m.q(3, 32, 8, 4, 33.4, 11, L); });
    m.miroir(() => { m.p([[4, 15, -4, 3.4], [5.4, 8, -1, 2.4], [5, 3.4, -4, 1.6], [5, 1, -1, 1.5]], E); for (const d of [-1.5, 0, 1.5]) m.q(5 + d - .5, 0, 0, 5 + d + .5, 1.2, 3, W); m.q(3, 0, -4, 7, 1.2, 0, E); m.p([[3.6, 18, 7.4, 1.2], [4.4, 15.4, 10, .9]], E).v(4, 11, 10, W).v(3, 12, 11, W); });
  });
  plan('tractopelle', 'Tractopelle', 'machines', 3, 'Bip. Bip. Bip. Marche arrière.', m => {
    m.miroir(() => { m.cx(4, -6, 4, 7, 4.1, (x, y, z) => H(y - 4, z + 6) < 1.8 ? J : X); m.cx(2.8, 7, 4, 6, 2.9, (x, y, z) => H(y - 2.8, z - 7) < 1.2 ? J : X); }); m.q(-4, 3.6, -10, 4, 8.4, 10, J); m.q(-3, 8.4, 2, 3, 12, 10, J).q(-3, 6, 10, 3, 10.8, 11, X); m.c(-2, 7, 12, 16, .9, .9, X); m.q(-4, 8.4, -8, 4, 20.4, 2, J).creuse(() => { m.q(-3, 9.6, -7, 3, 19.2, 1, 1); m.q(-5, 12, -7, 5, 18, 1, 1); m.q(-3, 12, -9, 3, 18, 4, 1); }); m.f(-4, 12, -8, 4, 18, 2, (x, y, z) => { const a = Math.abs(x) > 3, b = z > 1 || z < -7; return (a !== b) && !(a && b); }, A); m.q(-4, 20.4, -8, 4, 21.6, 2, X); m.q(-1, 9.6, -5, 1, 13, -3, X);
    m.miroir(() => m.p([[3.4, 8, 8, 1], [3.4, 9, 13, 1], [3, 5, 16.4, 1]], J)); m.f(-7, 1, 14, 7, 7, 21, (x, y, z) => y < 6.6 && z > 16 && z < 20 - Math.abs(y - 2) * .4 && (z < 17.4 || y < 2.4 || Math.abs(x) > 6), G); m.f(-6, 2.4, 17, 6, 5, 20, (x, y, z) => y < 4.4 - (z - 17) * .5, (x, y, z) => [R, B, J, W][(F(x + 9) * 3 + F(z)) % 4]);
    m.p([[0, 8, -10, 1.4], [0, 19, -14, 1.3], [0, 23, -17, 1.2]], J).p([[0, 23, -17, 1.2], [0, 11, -22, 1]], J); m.f(-3, 5, -24, 3, 11, -18, (x, y, z) => H(y - 8.4, z + 21) < 3 && (H(y - 8.4, z + 21) > 1.6 || Math.abs(x) > 2) && !(z > -20.4 && y > 7), G);
  });
  plan('helico', 'Hélicoptère', 'machines', 3, 'Il décoiffe surtout les étiquettes.', m => {
    m.miroir(() => { m.q(3, 0, -7, 4, 1.2, 9, G); m.v(3, 1, 9, G); for (const z of [-4, 4]) m.t(3.5, 1, z, 2.4, 4.4, z, .6, .6, G); }); m.f(-5, 3, -9, 5, 14, 10, (x, y, z) => (x / 4.4) ** 2 + ((y - 8.4) / 4.8) ** 2 + ((z - 1) / 7.6) ** 2 < 1, R); m.peint(() => { m.f(-5, 7, 2, 5, 14, 10, (x, y, z) => z > 3.4 && y > 7.2, A); m.q(-1, 7.2, 3, 1, 14, 10, R); m.f(-5, 5, -7, 5, 7, 10, () => true, W); m.f(-5, 8, -3, 5, 12, 3, (x, y, z) => Math.abs(x) > 3 && z > -2 && z < 2, A); });
    m.f(-2, 7, -20, 2, 12, -4, (x, y, z) => H(x, y - 9.4) < 2.1 + (z + 6) * .09, R); m.f(-1, 9, -22, 1, 17, -17, (x, y, z) => z > -21 - (y - 9) * .1 && z < -17.6 - (y - 9) * .32, W); m.cx(13, -20, 1, 2, 2.9, (x, y, z) => Math.abs(y - 13) < .7 || Math.abs(z + 20) < .7 ? X : 0); m.c(0, 0, 13, 16.8, 1.1, 1.1, G); m.f(-15, 16.8, -15, 15, 18, 15, (x, y, z) => { const a = .5, u = Math.abs(x * Co(a) + z * S(a)), v = Math.abs(-x * S(a) + z * Co(a)); return (u < 1 && v < 14.6) || (v < 1 && u < 14.6) || H(x, z) < 1.8; }, X); m.c(0, 0, 18, 19.2, 1, 1, R);
  });
  plan('autobus', 'Autobus à plateforme', 'machines', 3, 'Prochain arrêt : le musée. Terminus aussi.', m => {
    m.miroir(() => { for (const z of [-10, 9]) m.cx(2.6, z, 3, 5, 2.7, (x, y, zz) => H(y - 2.6, zz - z) < 1.1 ? W : X); }); m.q(-5, 2.4, -16, 5, 9.6, 12, E); m.q(-5, 9.6, -9, 5, 18, 10, C); m.q(-3, 3.6, 12, 3, 9.6, 17, E).q(-2, 4.8, 17, 2, 9.6, 18, G); m.miroir(() => { m.v(3, 5, 15, J).v(3, 5, 16, J); m.f(3, 2, 12, 6, 6, 18, (x, y, z) => H(y - 2, z - 14.4) < 3.4 && H(y - 2, z - 14.4) > 2.2 && x < 5, X); m.cx(2.6, 14.4, 3, 5, 2.4, (x, y, z) => H(y - 2.6, z - 14.4) < 1.1 ? W : X); });
    m.f(-6, 18, -17, 6, 21, 11, (x, y, z) => Math.abs(x) < 5.6 - Math.max(0, y - 19) * .8, W); m.peint(() => { m.f(-5, 10.8, -8, 5, 16.4, 9, (x, y, z) => Math.abs(x) > 4 && ((F(z + 40) % 4) !== 0), A); m.f(-5, 10.8, 8, 5, 16.4, 10, (x) => Math.abs(x) < 3.9 && Math.abs(x) > .9, A); m.q(-4, 15.6, 9, 4, 16.8, 10, X); }); m.creuse(() => m.q(-4, 4.8, -16, 4, 18, -10, 1)); m.creuse(() => m.q(-5, 9.6, -16, 5, 18, -9, 1)); m.miroir(() => { m.q(4, 9.6, -16, 5, 18, -15, N); m.q(4, 9.6, -13, 5, 10.8, -9, N); }); m.creuse(() => m.q(-2, 3.6, -17, 2, 9.6, -15, 1)); m.peint(() => m.q(-5, 7.2, -16, 5, 8.4, 12, C));
  });
  plan('voiture', 'Voiture ancienne', 'machines', 3, 'Consomme zéro litre aux cent mètres.', m => {
    m.miroir(() => { for (const z of [-7, 7]) { m.cx(2.9, z, 4, 6, 3, (x, y, zz) => { const r = H(y - 2.9, zz - z); return r < 1.8 ? W : X; }); m.f(3, 3, z - 4, 6, 8, z + 4, (x, y, zz) => { const r = H(y - 2.9, zz - z); return r > 3 && r < 4.3 && y > 3.4; }, T); } m.q(4, 2.4, -4, 6, 3.6, 4, X); m.e(3, 7.4, 11, 1.3, 1.3, 1.2, J); }); m.q(-4, 2.4, -10, 4, 6, 10, T); m.f(-4, 5, 1, 4, 10, 11, (x, y, z) => Math.abs(x) < 2.8 && y < 9.4, T); m.q(-2, 3.6, 10, 2, 9.6, 11.4, G);
    m.f(-4, 5, -10, 4, 16, 2, (x, y, z) => y < 14.6 - Math.max(0, -z - 6) * .7, T); m.peint(() => { m.f(-4, 9.6, -7, 4, 13.2, 1, (x, y, z) => Math.abs(x) > 3 && z > -6.4 && Math.abs(z + 2.6) > .7, A); m.q(-3, 9.6, 1, 3, 13.2, 2, A); m.f(-5, 13.2, -10, 5, 16, 3, () => true, W); m.f(-3, 9.6, -10, 3, 13.2, -6, (x) => Math.abs(x) < 2, A); }); m.q(-5, 2.4, 11, 5, 3.6, 12, G).q(-1, 2.4, 9, 1, 3.6, 12, G); m.cz(0, 7, -12, -10, 2.6, X); m.v(0, 8, 10, D_).v(-1, 8, 10, D_);
  });
  const D_ = J;
  plan('horloge', 'Tour de l\'horloge', 'monuments', 3, 'Donne l\'heure exacte deux fois par jour.', m => {
    m.q(-9, 0, -9, 9, 2.4, 9, G); m.q(-6, 2.4, -6, 6, 50, 6, C); m.miroir(() => { for (const z of [5, -7]) m.q(5, 2.4, z, 7, 52, z + 2, C); }); m.peint(() => { m.f(-6, 6, -6, 6, 32, 6, (x, y, z) => { const a = Math.max(Math.abs(x), Math.abs(z)) > 5, b = Math.min(Math.abs(x), Math.abs(z)); return a && F(b) % 2 === 1 && b < 4.6 && (F(y / 1.2) % 8) > 1; }, N); });
    m.q(-7, 34.8, -7, 7, 36, 7, G).q(-7, 49.2, -7, 7, 50.4, 7, G); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, c = Math.round(Co(a)), s = Math.round(S(a)); m.f(-8, 36, -8, 8, 50, 8, (x, y, z) => { const u = x * c + z * s, v = -x * s + z * c; return v > 6 && v < 7 && H(u, y - 42.6) < 5.6; }, (x, y, z) => { const u = x * c + z * s, dy = y - 42.6, r = H(u, dy); if (r > 4.6) return J; if ((Math.abs(u) < .9 && dy > 0 && dy < 4) || (Math.abs(dy) < .7 && u > 0 && u < 2.9)) return X; return W; }); }
    m.f(-7, 50, -7, 7, 72, 7, (x, y, z) => { const a = Math.max(Math.abs(x), Math.abs(z)); return a < (y < 54 ? 5.4 : 6.4 * Math.pow(1 - (y - 54) / 19, 1.25)); }, (x, y, z) => y < 54 ? ((F(Math.min(Math.abs(x), Math.abs(z)) + 20) & 1) ? C : G) : (F(y / 1.2) % 5) === 0 ? J : G); m.q(-1, 72, -1, 1, 75.6, 1, J); m.peint(() => m.q(-1, 2.4, 5, 1, 7.2, 7, N));
  }, { nef: true });
  plan('saturne', 'Saturne', 'espace', 3, 'Livrée avec ses anneaux. Garantie 4 milliards d\'années.', m => {
    m.c(0, 0, 0, 2.4, 6, 5, X).c(0, 0, 2.4, 8, 1.2, 1.2, X); m.peint(() => { for (const [x, z] of [[4, 2], [-3, 4], [-5, -1], [2, -4]]) m.q(x, 0, z, x + 1, 2.4, z + 1, W); }); m.e(0, 17, 0, 9, 9, 9, (x, y) => [C, O, C, J, C, N, C][((F((y + x * .3) / 1.9) % 7) + 7) % 7]);
    m.f(-19, 8, -19, 19, 26, 19, (x, y, z) => { const r = H(x * 1.04, z); return r > 11.6 && r < 18 && Math.abs(y - 17 - x * .3) < .72 && Math.abs(r - 15) > .5; }, (x, y, z) => H(x * 1.04, z) > 15 ? G : N); m.f(-13, 12, -1, 13, 22, 1, (x, y, z) => Math.abs(y - 17 - x * .3) < .7 && Math.abs(x) > 8, G);
  });
  plan('pirate', 'Bateau pirate', 'legendes', 3, 'Capitaine recherché. Équipage aussi.', m => {
    m.f(-13, 0, -21, 13, 1.2, 21, (x, y, z) => (x / 12) ** 2 + (z / 20.4) ** 2 < 1, (x, y, z) => S(z * .8 + x * .3) > .82 ? W : T); m.f(-7, 1, -17, 7, 13, 19, (x, y, z) => { const t = z > 4 ? 1 - ((z - 4) / 14) ** 2 : 1; const w = 5.8 * Math.sqrt(Math.max(0, t)) * (.64 + Math.min(1, y / 9) * .36); return Math.abs(x) < w && z > -15.6 - y * .08 && z < 12 + y * .6 && y < (z < -8 ? 13 : z > 11 ? 10.8 : 8.4); }, (x, y) => y > 7.2 && y < 8.4 ? J : (F(y / 1.2) & 1) ? N : N);
    m.creuse(() => { m.f(-7, 7.2, -8, 7, 9, 11, (x, y, z) => Math.abs(x) < 4.6 * Math.sqrt(Math.max(0, z > 4 ? 1 - ((z - 4) / 12) ** 2 : 1)), 1); m.q(-4, 12, -15, 4, 14, -9, 1); }); m.f(-6, 6, -9, 6, 7.2, 12, (x, y, z) => Math.abs(x) < 5.2 * Math.sqrt(Math.max(0, z > 4 ? 1 - ((z - 4) / 13) ** 2 : 1)), C); m.miroir(() => { for (const z of [-5, -1, 3, 7]) { m.v(z > 5 ? 4 : 5, 3, z, X).v(z > 5 ? 5 : 6, 3, z, X); } m.v(3, 10, -16, J).v(3, 9, -16, J); }); m.peint(() => m.q(-2, 8.4, -17, 2, 12, -15, J));
    const mat = (z, h) => m.q(-1, 6, z, 1, h, z + 2, N); mat(6, 36); mat(-5, 42); m.p([[0, 9, 17, .9], [0, 13, 24, .7]], N); const voile = (z, y0, y1, w, c) => m.f(-w, y0, z - 1, w, y1, z + 5, (x, y, q) => { const v = (y - y0) / (y1 - y0), b = 2.6 * S(v * Math.PI) * Co(x / w * 1.2); return Math.abs(q - z - 1.6 - b) < .75; }, c); const cr = (cy, s) => (x, y) => { const u = Math.abs(x), v = (y - cy) / 1.2; return (H(u, v - .6) < 2.4 && !(H(u - 1, v - .4) < .72)) || (u < 1.4 && v > -2.8 && v < -1.2) ? W : X; };
    voile(-3.6, 26, 37, 7.6, cr(32)); voile(-3.6, 13, 25, 8.6, (x) => (F((x + 40) / 3) & 1) ? R : W); voile(7.4, 23, 32, 5.6, W); voile(7.4, 12, 22, 6.6, (x) => (F((x + 40) / 3) & 1) ? R : W); m.q(-1, 42, -5, 1, 43.2, -3, J); m.f(-1, 40, -12, 0, 44, -4, (x, y) => y > 40.4, X); m.c(0, -4, 37, 39.4, 2.4, 2.8, N);
  }, { nef: true });
  plan('zebre', 'Zèbre', 'savane', 3, 'Blanc à rayures noires, ou l\'inverse. Le débat continue.', m => {
    m.e(0, 12, -1.6, 4, 4, 7, W); m.miroir(() => { m.p([[2.1, 11, 3.4, 1.8], [2.1, 0, 3.8, 1.2]], W); m.p([[2.1, 11, -6.4, 2], [2.1, 0, -6.6, 1.2]], W); m.f(1, 24, 5, 4, 28, 8, (x, y, z) => z < 7 && Math.abs(x - 2) < 1.2 - (y - 25) * .3, W); }); m.p([[0, 14, 3.6, 2.8], [0, 19, 6.4, 2.2], [0, 22.6, 8, 2.4]], W).t(0, 22.4, 9, 0, 20, 13, 2, 1.5, W);
    m.peint(() => { m.f(-5, 2.4, -10, 5, 27, 12, (x, y, z) => S((z < 3 ? z * 1.55 + Math.abs(y - 12) * .5 : (y + z * .6) * 1.5)) > .15, X); m.q(-4, 0, -10, 4, 1.2, 8, X); m.f(-3, 17, 12, 3, 23, 16, () => true, X); m.miroir(() => { m.v(2, 19, 9, X).v(1, 19, 10, W).v(2, 19, 10, W); }); }); m.f(-1, 15, 0, 1, 28, 7, (x, y, z) => { const t = (y - 15) / 11; return Math.abs(z - (.4 + t * 5.4)) < 1; }, X); m.p([[0, 13, -8, .8], [0, 7, -9.8, .7]], X);
  });

  /* ================= RANG 4 : transparent et doré ================= */
  plan('couronne', 'Couronne', 'legendes', 4, 'Taille unique : géante.', m => {
    m.f(-9, 0, -9, 9, 2.4, 9, (x, y, z) => { const r = H(x, z); return r < 8.4 + (y < 1.2 ? .3 : 0); }, M); m.f(-8, 2, -8, 8, 14, 8, (x, y, z) => { const r = H(x, z), a = ang(x, z), p = Math.abs(S(a * 4)); return r < 7 && r > 5.4 && y < 7 + p * p * 6; }, D); m.peint(() => { m.f(-8, 2.4, -8, 8, 3.6, 8, () => true, W); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + TAU / 16; m.e(S(a) * 6.8, 6, Co(a) * 6.8, 1.2, 1.4, 1.2, [R, B, E, M][i % 4]); } }); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + TAU / 16; m.e(S(a) * 6.2, 14, Co(a) * 6.2, 1.1, 1.1, 1.1, i & 1 ? Q : R); } m.f(-6, 2, -6, 6, 9, 6, (x, y, z) => (H(x, z) / 5.6) ** 2 + ((y - 2) / 6) ** 2 < 1, R);
  });
  plan('coffre', 'Coffre au trésor', 'legendes', 4, 'Contenu légalement déclaré, promis.', m => {
    m.q(-9, 0, -6, 9, 9.6, 6, N); m.creuse(() => m.q(-8, 6, -5, 8, 12, 5, 1)); m.f(-9, 9, -15, 9, 20, -5, (x, y, z) => { const r = H(y - 10.4, z + 6 + (y - 10) * .5); return z < -5 && y > 9.6 && H((y - 13.6) * .8, z + 8.4) < 5 && z < -5 - (y - 9) * .12; }, N); m.creuse(() => m.f(-8, 10, -9, 8, 19, -5, (x, y, z) => H((y - 13.6) * .8, z + 7.4) < 3.4, 1)); m.peint(() => { for (const x of [-9, -1, 7]) m.q(x, 0, -15, x + 2, 22, 7, D); m.q(-9, 0, -7, 9, 1.2, 7, D); m.q(-9, 8.4, 4, 9, 9.6, 7, D); });
    m.f(-8, 4, -5, 8, 13, 5, (x, y, z) => y < 9.6 + 2.6 * Co(x * .28) * Co(z * .3), (x, y, z, a, b, c) => { const k = ((a * 7 + b * 3 + c * 5) % 13 + 13) % 13; return k === 0 ? R : k === 4 ? E : k === 8 ? B : D; }); m.e(-3, 13, 0, 1.6, 1.8, 1.6, Q).e(3.6, 12.6, 1.4, 1.4, 1.6, 1.4, Q).e(1, 13.6, -2.4, 1.3, 1.6, 1.3, R); m.q(-1, 6, 6, 1, 9.6, 7, D); m.f(8, 0, 4, 14, 2.4, 10, (x, y, z) => H(x - 11, z - 7) < 2.8 - y * .7, D);
  });
  plan('diamant', 'Le Grand Diamant', 'legendes', 4, 'Pureté : brique. Éclat : aveuglant.', m => {
    m.c(0, 0, 0, 1.2, 5, 5, X).c(0, 0, 1.2, 2.4, 4, 4, D); m.f(-3, 2, -3, 3, 5, 3, (x, y, z) => { const r = H(x, z); return r < 2.6 && r > 1.2; }, D); const oc = (x, z) => Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * .72); m.f(-10, 2, -10, 10, 20, 10, (x, y, z) => { const r = oc(x, z); return y < 13.4 ? r < .9 + (y - 2) * .78 : r < 9.8 - (y - 13.4) * .95 && y < 18; }, Q); m.peint(() => m.f(-10, 2, -10, 10, 20, 10, (x, y, z, a, b, c) => ((a * 3 + b * 5 + c * 7) % 17 + 17) % 17 === 0, W));
  });
  plan('meduse', 'Méduse', 'ocean', 4, 'Elle flotte. On ne vous dira pas comment.', m => {
    m.c(0, 0, 0, 1.2, 6, 6, B); m.f(-8, 12, -8, 8, 26, 8, (x, y, z) => (H(x, z) / 7.6) ** 2 + ((y - 16) / 8.4) ** 2 < 1 && y > 15.6, (x, y, z) => H(x, z) > 5.4 && y < 18 ? K : Q); m.f(-6, 14, -6, 6, 22, 6, (x, y, z) => (H(x, z) / 4) ** 2 + ((y - 16) / 5) ** 2 < 1, M); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU, r = i % 3 ? 5.6 : 3; const c = [K, Q, M][i % 3]; const pts = []; for (let k = 0; k <= 8; k++) { const y = 16 - k * (i % 3 ? 1.5 : 1.86); pts.push([Co(a + S(k * .9 + i) * .22) * r, y, S(a + S(k * .9 + i) * .22) * r, .85]); } m.p(pts, c); } m.c(0, 0, 1, 14, 1.1, 1.6, K); m.peint(() => m.miroir(() => { m.v(2, 14, 3, X).v(2, 14, 2, X); }));
  });
  plan('soucoupe', 'Soucoupe volante', 'espace', 4, 'Ils viennent en paix. Et pour les briques.', m => {
    m.c(0, 0, 0, 1.2, 8, 8, E); m.peint(() => m.f(-8, 0, -8, 8, 1.2, 8, (x, y, z) => H(x, z) < 5 && H(x, z) > 3.6, L)); m.f(-8, 1, -8, 8, 14, 8, (x, y, z) => { const r = H(x, z); return r < 5.4 - y * .18 && r > 4 - y * .18 && (F(ang(x, z) * 2.6 + 20) & 1); }, Q); m.q(-1, 1.2, -1, 1, 4.8, 1, N).q(-2, 4.8, -2, 2, 7.2, 3, W).q(-1, 6, 3, 1, 8.4, 5, W);
    m.f(-13, 13, -13, 13, 20, 13, (x, y, z) => (H(x, z) / 12.6) ** 2 + ((y - 16.4) / 3.4) ** 2 < 1, G); m.peint(() => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; m.e(Co(a) * 11.4, 16.2, S(a) * 11.4, 1.5, 1.3, 1.5, [R, J, L, A][i % 4]); } }); m.c(0, 0, 18, 20, 7, 6.4, X); m.f(-6, 19, -6, 6, 28, 6, (x, y, z) => { const v = (H(x, z) / 5.8) ** 2 + ((y - 19.4) / 7.4) ** 2; return v < 1 && v > .5; }, Q); m.e(0, 21.4, 0, 1.7, 2, 1.6, L).e(0, 24, .2, 2, 1.4, 1.6, L); m.miroir(() => m.v(1, 19, 1, X)); m.c(0, 0, 26.4, 28.8, .9, .9, G).e(0, 29.4, 0, 1.2, 1.2, 1.2, R);
  });
  plan('bouleneige', 'Boule à neige', 'fete', 4, 'Merci de ne pas la secouer. Elle pèse 400 kilos.', m => {
    m.c(0, 0, 0, 3.6, 10, 9, N).c(0, 0, 3.6, 4.8, 9.4, 9.4, D); m.f(-11, 4, -11, 11, 26, 11, (x, y, z) => { const v = H(x, y - 14, z); return v < 10.6 && v > 9.2 && y > 4.6; }, Q); m.f(-9, 4, -9, 9, 8, 9, (x, y, z) => H(x, y - 14, z) < 9.4 && y < 7.2, W);
    m.q(-5, 7.2, -4, 1, 12, 1, R); m.f(-6, 11, -5, 2, 17, 2, (x, y, z) => y > 11.8 && y < 16 - Math.abs(z + 1.5) * 1.1, W); m.peint(() => { m.q(-3, 7.2, 0, -1, 10.8, 1, N); m.v(-5, 7, 0, J).v(0, 7, 0, J); }); m.q(-1, 13, -3, 0, 18, -2, N); for (const [y, r] of [[7.2, 3.2], [10, 2.5], [12.8, 1.7]]) m.f(1, y, -1, 8, y + 4, 7, (x, yy, z) => H(x - 4.4, z - 2.6) < r * (1 - (yy - y) / 5), (x, yy) => yy < y + 1 ? E : E); m.peint(() => { for (const [x, y, z] of [[4, 12, 2], [5, 9, 3], [3, 8, 4]]) m.v(x, F(y), z, W); }); m.v(4, 14, 2, J); for (let i = 0; i < 16; i++) { const a = i * 2.4, r = 3 + (i * 1.9) % 5; m.vide(() => m.v(F(Co(a) * r), 13 + (i % 5), F(S(a) * r), 0)); }
  }, { opt: { coque: 9 } });
  plan('module', 'Module lunaire', 'espace', 4, 'Stationnement gratuit, mer de la Tranquillité.', m => {
    m.f(-13, 0, -13, 13, 2.4, 13, (x, y, z) => H(x, z) < 12.6 - y * .6, G); m.creuse(() => { m.e(8, 2.6, -5, 2.4, 1.4, 2.4, 1); m.e(-7, 2.6, 7, 2, 1.4, 2, 1); }); const oc = (x, z) => Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * .74); m.f(-7, 6, -7, 7, 13, 7, (x, y, z) => oc(x, z) < 6.4 && y > 6 && y < 12, D); m.c(0, 0, 3.6, 6, 2.6, 1.6, X); for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { m.p([[x * 4.4, 10, z * 4.4, .9], [x * 8, 3.4, z * 8, .8]], D); m.p([[x * 4, 6.6, z * 4, .7], [x * 7.6, 4, z * 7.6, .6]], D); m.c(x * 8, z * 8, 2.4, 3.6, 1.7, 1.7, D); }
    m.f(-6, 12, -6, 6, 21, 6, (x, y, z) => oc(x, z) < 5.2 - Math.max(0, y - 17) * .7 && y > 12 && y < 20.4, (x, y, z) => ((F(x / 3 + 20) + F(z / 3 + 20) + F(y / 3)) & 1) ? G : W); m.f(-3, 13, 4, 3, 18, 8, (x, y, z) => z < 6.4, W); m.peint(() => { m.miroir(() => { m.f(1, 16, 4, 4, 19, 7, (x, y) => x > 1 && y < 18.6 - (x - 1) * .8, X); }); m.q(-1, 13.2, 5, 1, 15.6, 8, X); }); m.t(4, 19, -2, 7, 22.4, -3, .6, .6, W); m.f(5, 21, -6, 11, 27, 0, (x, y, z) => { const u = (x - 8) * .7 + (y - 23.6) * .7, r = H((x - 8) * .7 - (y - 23.6) * .7, z + 3); return r < 2.9 && Math.abs(u - r * r * .12) < .8; }, W); for (let i = 0; i < 6; i++) m.q(-1, 2.4 + i * 1.8, 6 + (5 - i) * .8, 1, 3.6 + i * 1.8, 7.4 + (5 - i) * .8, G); m.q(9, 2.4, 6, 10, 14, 7, W).img(['RRRRR', 'WWWWW', 'BBBBB'], 10, 8, 6, 1);
  });
  plan('gramophone', 'Gramophone', 'fete', 4, 'Joue uniquement du brique and roll.', m => {
    m.q(-7, 0, -6, 7, 1.2, 6, N).q(-6, 1.2, -5, 6, 6, 5, N).q(-7, 6, -6, 7, 7.2, 6, N); m.peint(() => { m.q(-4, 2.4, 4, 4, 4.8, 5, D); m.miroir(() => m.q(5, 1.2, 4, 6, 6, 5, D)); }); m.c(1, 0, 7.2, 8.4, 5, 5, X); m.peint(() => m.f(-5, 7.2, -6, 7, 8.4, 6, (x, y, z) => H(x - 1, z) < 1.8, R)); m.v(0, 7, 0, D); m.p([[-6, 7, -4, 1], [-6, 14, -4.6, 1], [-4, 17, -4, 1.1]], D); m.p([[-6, 11, -4, .8], [-2, 9.6, -1, .7]], D).v(-2, 7, -1, W); m.t(7, 4, 0, 9, 4, 0, .7, .7, D).q(8, 4, 0, 9, 7.2, 1, D);
    const A0 = [-5, 16.4, -4], d = V.norm([.55, .5, .67]); m.f(-8, 12, -8, 16, 38, 18, (x, y, z) => { const p = [x - A0[0], y - A0[1], z - A0[2]], t = V.dot(p, d); if (t < 0 || t > 15.4) return false; const r = Math.sqrt(Math.max(0, V.dot(p, p) - t * t)), R0 = 1.1 + Math.pow(t / 15.4, 2.1) * 8.4; return r < R0 && r > R0 - 1.5; }, (x, y, z) => { const p = [x - A0[0], y - A0[1], z - A0[2]], t = V.dot(p, d); return t > 14 ? R : D; });
  });
  plan('phenix', 'Phénix', 'legendes', 4, 'Peut renaître de ses cendres, mais prévenir la sécurité.', m => {
    m.f(-7, 0, -6, 7, 3.6, 6, (x, y, z) => H(x, z) < 6.4 - y * .5 + S(x * 2 + z) * .5, X); m.peint(() => m.f(-7, 0, -6, 7, 3.6, 6, (x, y, z, a, b, c) => ((a * 5 + c * 3 + b) % 5 + 5) % 5 === 0, O)); m.p([[0, 3, -1, 2], [0, 8, -.6, 2.4], [0, 14, 0, 3.7], [0, 20, 1.6, 2.6], [0, 25, 3, 1.8], [0, 28.4, 3.6, 2.2]], (x, y) => y < 9 ? O : y < 18 ? R : O); m.peint(() => m.f(-4, 8, 1, 4, 24, 6, (x, y, z) => Math.abs(x) < 2.4 && z > 1.4 + (y - 14) * .16, J));
    m.q(-1, 27.6, 5, 1, 29, 8, D).q(-1, 26.4, 6, 1, 27.6, 8, D); m.miroir(() => { m.v(1, 24, 5, B); m.v(1, 24, 4, B); }); for (const [x, y] of [[0, 35], [1.8, 33.6], [-1.8, 33.6]]) m.t(0, 30, 2.6, x, y, .6, .9, .6, x ? J : D);
    m.miroir(() => { m.p([[2.6, 18, -.4, 1.8], [8, 24, -2, 1.6], [14, 30, -3, 1.2]], R); for (let i = 0; i < 9; i++) { const t = i / 8, x = 3.6 + t * 11, y = 18.6 + t * 12; const L_ = 9 + 5 * S(t * 2.6); m.t(x, y, -1.4 - t * 2, x + 1.6 + t * 7, y - L_ * (1 - t * .78), -3.4 - t * 2, 1.3, .7, (a, b) => { const q = H(a - x, b - y) / L_; return q > .72 ? J : q > .4 ? O : R; }); } m.t(14, 30, -3, 20, 36, -4, 1.2, .6, D); }); for (const [x, z, c] of [[0, -14, D], [4, -12, O], [-4, -12, O], [7, -9, R], [-7, -9, R]]) m.p([[x * .1, 10, -2.6, 1.3], [x * .6, 7, -7, 1.2], [x, 9, z, .9]], c);
  }, { nef: true });
  plan('cathedrale', 'Cathédrale', 'monuments', 4, 'Commencée au Moyen Âge, terminée par vous.', m => {
    const L0 = -30, L1 = 30; m.q(-20, 0, -36, 20, 1.2, 36, G); m.q(-13, 1.2, L0 + 6, 13, 18, L1 - 6, C); m.q(-7, 1.2, L0 + 6, 7, 34.8, L1 - 6, C); m.f(-8, 34, L0 + 5, 8, 46, L1 - 6, (x, y, z) => y > 34.6 && y < 45 - Math.abs(x) * 1.32, B); m.miroir(() => m.f(7, 17, L0 + 6, 15, 23, L1 - 6, (x, y, z) => y > 18 && y < 23 - (x - 7) * .72, B)); m.q(-18, 1.2, -9, 18, 32.4, 3, C); m.f(-19, 32, -10, 19, 43, 4, (x, y, z) => y > 32.4 && y < 42.4 - Math.abs(z + 3) * 1.4, B);
    m.f(-9, 1, -36, 9, 32, -22, (x, y, z) => H(x, z + 24) < 8.6 && z < -23, C); m.f(-9, 30, -36, 9, 44, -22, (x, y, z) => y > 31 && H(x, z + 24) < 9 - (y - 31) * .75 && z < -23, B); m.miroir(() => { m.q(3, 1.2, 22, 14, 50, 33, C); m.q(3, 50, 22, 14, 51.2, 33, G); for (const x of [3, 13]) for (const z of [22, 32]) m.q(x, 51.2, z, x + 1, 54, z + 1, G); m.f(3, 51, 22, 14, 53, 33, (x, y, z) => (x < 4 || x > 13 || z < 23 || z > 32) && ((F(x) + F(z)) & 1), G); }); m.q(-3, 1.2, 24, 3, 42, 32, C);
    m.q(-2, 44, -5, 2, 48, -1, G); m.c(0, -3, 48, 74, 2.3, .4, B).c(0, -3, 74, 77, .8, .8, D); m.creuse(() => { m.f(-3, 1.2, 29, 3, 13, 34, (x, y, z) => Math.abs(x) < 2.8 - Math.max(0, y - 8) * .6 - (33 - z) * .3, 1); m.miroir(() => m.f(5, 1.2, 30, 12, 12, 34, (x, y, z) => Math.abs(x - 8.5) < 2.5 - Math.max(0, y - 7) * .6 - (33 - z) * .3, 1)); }); m.q(-2, 1.2, 28, 2, 9, 29, N); m.miroir(() => m.q(7, 1.2, 29, 10, 8, 30, N));
    m.f(-5, 24, 31, 5, 38, 34, (x, y, z) => H(x, y - 29.4) < 4.9 && z < 33, (x, y) => { const r = H(x, y - 29.4), a = ang(x, y - 29.4); return r > 4.2 ? D : r < 1.1 ? J : (F(a * 2.55 + 20) & 1) ? (r > 2.6 ? B : R) : (r > 2.6 ? M : Q); }); m.peint(() => { const vt = [R, B, J, E, M, A]; const vit = (x0, x1, y0, y1, z0, z1, ax) => m.f(x0, y0, z0, x1, y1 + 2, z1, (x, y, z) => { const u = ax ? z - (z0 + z1) / 2 : x - (x0 + x1) / 2, w = (ax ? z1 - z0 : x1 - x0) / 2; return Math.abs(u) < w - Math.max(0, y - y1 + 1) * .6; }, (x, y, z, a, b, c) => vt[((a * 2 + b * 3 + c * 5) % 6 + 6) % 6]);
      for (let z = -21; z < 20; z += 4) { if (z > -11 && z < 3) continue; for (const s of [-1, 1]) { vit(s > 0 ? 12 : -13, s > 0 ? 13 : -12, 6, 14, z, z + 2, 1); vit(s > 0 ? 6 : -7, s > 0 ? 7 : -6, 24, 32, z, z + 2, 1); } } for (const s of [-1, 1]) { m.f(s > 0 ? 17 : -18, 12, -9, s > 0 ? 18 : -17, 30, 3, (x, y, z) => H(z + 3, y - 22) < 4.4, (x, y, z) => { const r = H(z + 3, y - 22); return r > 3.4 ? B : (F(ang(z + 3, y - 22) * 2 + 20) & 1) ? R : J; }); vit(s > 0 ? 5 : -12, s > 0 ? 12 : -5, 38, 46, 32, 33, 0); vit(s > 0 ? 6 : -11, s > 0 ? 11 : -6, 16, 22, 32, 33, 0); } m.q(-14, 34.8, 22, 14, 36, 33, G).q(-14, 13.2, 22, 14, 14.4, 33, G); });
    m.miroir(() => { for (let z = -21; z < 20; z += 4) { if (z > -11 && z < 4) continue; m.q(13, 1.2, z - 1.5, 15, 20, z - .5, G); m.f(6, 18, z - 1.5, 15, 32, z - .5, (x, y) => Math.abs(y - (31 - (x - 7) * 1.35)) < 1.1, G); m.q(13, 20, z - 1.5, 14, 24, z - .5, G); } });
  }, { nef: true });
  plan('globe', 'Globe terrestre', 'espace', 4, 'Vous êtes ici. À peu près.', m => {
    m.c(0, 0, 0, 1.2, 7, 7, N).c(0, 0, 1.2, 2.4, 5, 5, D).c(0, 0, 2.4, 6, 1.2, 1.2, D); m.o(0, 18, 0, 13.4, .9, 'z', (x, y) => x < 6 ? D : 0); const terre = (x, y, z) => { const la = Math.asin(clamp((y - 18) / 11, -1, 1)), lo = Math.atan2(x, z); if (Math.abs(la) > 1.22) return W; const b = (a, o, ra, ro) => ((la - a) / ra) ** 2 + (wrapPi(lo - o) / ro) ** 2 < 1; if (b(.86, .16, .22, .3) || b(.95, .9, .34, .9) || b(.7, 1.5, .4, .6)) return E; if (b(.3, .3, .32, .36) || b(-.18, .46, .5, .24)) return b(.42, .3, .2, .34) ? J : E; if (b(.85, -1.7, .34, .55) || b(1.05, -1.6, .2, .8)) return E; if (b(.35, -1.5, .3, .16) || b(-.2, -1, .55, .26)) return E; if (b(-.44, 2.34, .22, .34)) return O; return B; };
    m.f(-11, 6, -11, 11, 30, 11, (x, y, z) => x * x + (y - 18) ** 2 + z * z < 121, terre); m.q(-1, 28, -1, 1, 33, 1, D); m.q(-1, 4, -1, 1, 8, 1, D);
  });
  /* ================= LA DERNIÈRE COMMANDE ================= */
  plan('grandcanard', 'Le Grand Canard', 'mare', 5, 'Commandé le 14 mars 1962. Livré avec un léger retard.', m => {
    const C0 = [0, 22, -4], T0 = [0, 62, 16], ell = (x, y, z, c, a, b, d) => ((x - c[0]) / a) ** 2 + ((y - c[1]) / b) ** 2 + ((z - c[2]) / d) ** 2;
    m.f(-46, 0, -52, 46, 1.2, 50, (x, y, z) => (x / 44) ** 2 + ((z + 1) / 50) ** 2 < 1, (x, y, z) => { const r = Math.sqrt((x / 44) ** 2 + ((z + 1) / 50) ** 2), v = r * 9 + S(ang(x, z) * 5) * .35; return r > .955 ? W : (v % 1.5) < .28 && r > .62 ? W : (v % 1.5) < .8 ? A : T; });
    m.f(-28, 0, -42, 28, 47, 34, (x, y, z) => ell(x, y, z, C0, 26, 24.4, 36) < 1, J).t(0, 32, -30, 0, 47, -43, 10, 4.5, J).f(-21, 42, -5, 21, 83, 37, (x, y, z) => ell(x, y, z, T0, 20, 19.4, 20) < 1, J);
    m.miroir(() => { m.f(20, 10, -30, 32, 40, 14, (x, y, z) => ell(x, y, z, [24, 25, -8], 6.4, 11.5 - (z + 8) * .12, 18) < 1, J); m.peint(() => m.f(24, 10, -30, 33, 40, 14, (x, y, z) => F((z - y * .5 + 80) / 5) % 3 === 0 && y < 27, O)); });
    m.f(-11, 52, 30, 11, 62, 48, (x, y, z) => ell(x, y, z, [0, 57, 36], 9.6, 4.2, 10) < 1, (x, y) => y < 56.4 ? R : O);
    // intérieur : une grande pièce, un puits d'ascenseur, une cabine de pilotage dans la tête
    m.creuse(() => { m.f(-26, 1.2, -40, 26, 46, 32, (x, y, z) => ell(x, y, z, C0, 23.6, 22, 33.6) < 1, 1); m.f(-20, 50.4, -3, 20, 82, 36, (x, y, z) => ell(x, y, z, T0, 17.6, 17, 17.6) < 1, 1); m.c(0, 12, 38, 54, 6.6, 6.6, 1); m.f(-6, 1.2, 18, 6, 24, 40, (x, y, z) => y < 18 || H(x, y - 18) < 6, 1); });
    m.f(-24, 0, -38, 24, 1.2, 30, (x, y, z) => ell(x, 1, z, [0, 1, -4], 21, 9, 30) < 1, (x, y, z) => (F((x + 60) / 4) + F((z + 60) / 4)) & 1 ? W : B); m.vide(() => m.f(-20, 48, -4, 20, 50.4, 36, (x, y, z) => y > 49 && ell(x, y, z, T0, 19, 19, 19) < 1 && H(x, z - 12) > 6.6, (x, y, z) => (F((x + 60) / 2) + F((z + 60) / 2)) & 1 ? A : W));
    // les yeux sont des fenêtres : cerne noir, blanc de l'œil, anneau de vitre, pupille et éclat
    const oeil = (dx = 0, dy = 0) => (x, y, z) => H((Math.atan2(x, z - 16) - .68 - dx) * 19.4, y - 67 - dy), T1 = (x, y, z) => ell(x, y, z, T0, 20, 19.4, 20), ro = oeil(), rp = oeil(-.05, -.3), re = oeil(.02, 1.5);
    m.miroir(() => { m.peint(() => { m.f(3, 56, 20, 21, 78, 38, (x, y, z) => ro(x, y, z) < 6.6 && H(x, z - 16) > 13, (x, y, z) => ro(x, y, z) > 5.6 ? X : W); }); m.creuse(() => m.f(4, 58, 20, 20, 76, 38, (x, y, z) => ro(x, y, z) < 4.1 && H(x, z - 16) > 12, 1)); m.f(4, 58, 20, 20, 76, 38, (x, y, z) => ro(x, y, z) < 4.1 && T1(x, y, z) < 1 && T1(x, y, z) > .87, (x, y, z) => re(x, y, z) < 1.2 ? W : rp(x, y, z) < 2.8 ? X : Q); });
    // hublots, encadrement de la porte, couronne, nénuphars
    m.miroir(() => { for (const z of [-20, -6]) { m.peint(() => m.f(18, 20, z - 6, 34, 34, z + 6, (x, y, zz) => H(y - 14, zz - z) < 4.4, M)); m.creuse(() => m.f(14, 8, z - 6, 34, 20, z + 6, (x, y, zz) => H(y - 14, zz - z) < 3.1 && x > 12, 1)); m.f(14, 8, z - 6, 34, 20, z + 6, (x, y, zz) => { const q = ell(x, y, zz, C0, 26, 24.4, 36); return H(y - 14, zz - z) < 3.1 && q < 1 && q > .86; }, Q); } });
    m.peint(() => m.f(-9, 1.2, 20, 9, 28, 36, (x, y, z) => { const r = y < 18 ? Math.abs(x) : H(x, y - 18); return r < 8 && r > 5.8; }, R)); m.f(-9, 79, 7, 9, 90, 25, (x, y, z) => { const r = H(x, z - 16), a = ang(x, z - 16), p = Math.abs(S(a * 3)); return r < 8 && r > 6.2 && y > 78 && y < 82.4 + p * p * 6; }, D); m.peint(() => { for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + TAU / 12; m.e(S(a) * 7.2, 82, 16 + Co(a) * 7.2, 1.2, 1.3, 1.2, [R, E, M][i % 3]); } });
    for (const [x, z, r, c] of [[32, 26, 6, K], [-34, 18, 5, W], [36, -18, 5.4, K], [-32, -26, 6, M], [-22, 38, 4.6, K]]) { m.f(x - r, 1.2, z - r, x + r, 2.4, z + r, (a, y, b) => H(a - x, b - z) < r && !(Math.abs(ang(a - x, b - z)) < .35), (a, y, b) => H(a - x, b - z) > r - 1.4 ? L : E); m.f(x - 3, 2.4, z - 3, x + 3, 6, z + 3, (a, y, b) => H(a - x, b - z) < 1.4 + (y - 2.4) * .4, (a, y, b) => H(a - x, b - z) < 1 ? J : c); }
    m.q(-4, 1.2, 36, 4, 2.4, 46, C).q(-5, 1.2, 44, 5, 2.4, 46, N); m.miroir(() => m.q(4, 1.2, 42, 5, 6, 43, G));
  }, { final: true, opt: { coque: 9 } });

  /* ================= GRANDS FORMATS : les mêmes sculptures, taillées plus finement ================= */
  const GF = { canard: 2.5, coeur: 2.5, champignon: 2.5, fraise: 2.5, poisson: 2, fusee: 2, camion: 2, maison: 2, cadeau: 2, cactus: 2, bouquet: 2, lapin: 2, ananas: 2, perroquet: 2, panda: 2, chat: 2, meduse: 2 }, G15 = 'voilier avion sousmarin chapiteau robot bonhomme grenouille cochon flamant glace poissonclown theiere donut lion burger automne tournesol renne manchot cavalier couronne coffre diamant bouleneige gramophone'.split(' ');
  for (const i of G15) GF[i] = 1.5; const DIT = ['Plus grand, et avec les détails.', 'Celui-là ne tient plus dans une poche.', 'On voit enfin ses courbes.', 'Le même, vu de beaucoup plus près.', 'Il a mangé toute sa soupe.', 'Prévoyez de la place.'];
  PLANS.filter(p => GF[p.id]).forEach((p, i) => plan('g_' + p.id, p.nom + ' XXL', p.theme, p.rang, DIT[i % DIT.length], p.f, { opt: p.opt, ech: GF[p.id], grand: p.id }));
})();

/* ================= LES GÉANTS DU HANGAR : retaillés plus finement, montés avec de grosses briques ================= */
const GEANTS = [['voilier', 'Le Voilier géant', 4, 90000, 1], ['fusee', 'La Fusée géante', 4, 180000, 1.2], ['phare', 'Le Phare géant', 3, 380000, 1.5], ['baleine', 'La Baleine géante', 3.5, 750000, 2], ['licorne', 'La Licorne géante', 3.5, 1400000, 2.5], ['trex', 'Le T-rex géant', 3, 2400000, 3.5], ['montgolfiere', 'La Montgolfière géante', 3, 3800000, 4.5], ['dragon', 'Le Dragon géant', 2, 6000000, 6]]
  .map(([de, nom, ech, prix, mult]) => { const p = PLANS.find(q => q.id === de); return { id: 'h_' + de, de, nom, theme: p.theme, ech, prix, mult, f: p.f, opt: { ...(p.opt || {}), grandes: true }, geant: true }; });
