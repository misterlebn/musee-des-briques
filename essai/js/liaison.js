'use strict';
/* ------------------------------------------------------------------
   liaison.js : relie directement les ordinateurs des joueurs (WebRTC),
   sans compte. Le service public PeerJS ne sert qu'à se trouver avec un
   code ; la partie passe ensuite d'un ordinateur à l'autre.
   L'hôte est au centre : il relaie aux invités la position des autres.
   ------------------------------------------------------------------ */
const Liaison = (() => {
  /* bibliothèque officielle PeerJS (licence MIT), version figée et vérifiée, chargée seulement quand on joue à plusieurs */
  const BIBLI = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js', SCEAU = 'sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu', PREFIXE = 'musee-briques-', HOTE = 'hote', LETTRES = 'abcdefghjkmnpqrstuvwxyz23456789';
  const alea = n => { const u = crypto.getRandomValues(new Uint8Array(n)); return [...u].map(v => LETTRES[v % LETTRES.length]).join(''); }, erreur = code => Object.assign(new Error(code), { code });
  const propre = t => String(t || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6), valide = c => /^[a-z0-9]{6}$/.test(c);
  let bibli = null; const charge = () => window.Peer ? Promise.resolve() : bibli || (bibli = new Promise((ok, non) => { const e = document.createElement('script'); e.src = BIBLI; e.integrity = SCEAU; e.crossOrigin = 'anonymous'; e.onload = ok; e.onerror = () => { bibli = null; e.remove(); non(erreur('panne')); }; document.head.append(e); }));
  /* s'inscrire auprès du service sous un nom ; en cas de coupure on se réinscrit, sans toucher aux liaisons déjà faites */
  async function inscrit(id, jeton) {
    await charge(); const p = id ? new window.Peer(id, { token: jeton, debug: 0 }) : new window.Peer({ debug: 0 }); let t = 0; p.on('disconnected', () => { clearTimeout(t); t = setTimeout(() => { if (!p.destroyed && p.disconnected) try { p.reconnect(); } catch (e) { } }, 3000); }); const rac = () => { for (const L of Object.values(p.connections || {})) for (const c of L) try { if (c.open && c.dataChannel) c.dataChannel.send('{"adieu":1}'); c.close(); } catch (e) { } p.destroy(); }; actifs.add(rac); p.on('close', () => actifs.delete(rac));
    await new Promise((ok, non) => { const f = setTimeout(() => p.disconnected || p.destroyed ? non(erreur('panne')) : ok(), 7000); p.on('open', () => { clearTimeout(f); ok(); }); p.on('error', e => { clearTimeout(f); non(erreur(e && e.type === 'unavailable-id' ? 'pris' : 'panne')); }); }).catch(e => { p.destroy(); throw e; }); return p;
  }
  /* le salon : mêmes appels que la « room » de Claude, pour que reseau.js n'y voie pas de différence */
  function salon(moi) {
    const P = new Map([[moi, { peer: moi, sameTab: true, by: null, presence: {} }]]), E = new Set(), C = new Set(); let snap = [...P.values()];
    const annonce = (joined, left, updated) => { snap = [...P.values()]; for (const f of [...C]) f({ peers: snap, joined, left, updated }); };
    return { P, peers: () => snap, on: (t, f) => { E.add(f); return () => E.delete(f); }, onPeers: f => { C.add(f); Promise.resolve().then(() => C.has(f) && f({ peers: snap, joined: snap, left: [], updated: [] })); return () => C.delete(f); }, entend: (peer, data) => { for (const f of [...E]) f({ peer, data, topic: 'e', by: null }); },
      met(id, presence) { const n = !P.has(id), p = { peer: id, sameTab: id === moi, by: null, presence }; P.set(id, p); n ? annonce([p], [], []) : annonce([], [], [p]); }, ote(id) { const p = P.get(id); if (p) { P.delete(id); annonce([], [p], []); } },
      fond(patch) { const q = { ...P.get(moi).presence }; for (const k in patch) if (patch[k] === null) delete q[k]; else q[k] = patch[k]; P.set(moi, { ...P.get(moi), presence: q }); snap = [...P.values()]; return q; } };
  }
  const envoie = (ch, m, important) => { if (!ch || ch.readyState !== 'open' || !important && ch.bufferedAmount > 60000) return false; if (ch.bufferedAmount > 4e6) return false; try { ch.send(JSON.stringify(m)); return true; } catch (e) { return false; } };
  /* surveille une liaison ; mort() n'est appelé qu'une fois */
  function ligne(c, mort) { let fini = false, t = 0; const L = { c, get ch() { return c.open ? c.dataChannel : null; }, coupe() { if (fini) return; fini = true; clearTimeout(t); try { c.close(); } catch (e) { } mort(); } }; c.on('close', L.coupe); c.on('error', L.coupe); c.on('open', () => { const pc = c.peerConnection; if (pc) pc.addEventListener('connectionstatechange', () => { const s = pc.connectionState; clearTimeout(t); if (s === 'failed' || s === 'closed') L.coupe(); else if (s === 'disconnected') t = setTimeout(L.coupe, 20000); /* une coupure de quelques secondes se répare toute seule */ }); }); return L; }
  const lit = t => { if (typeof t !== 'string' || t.length > 9000) return null; try { const m = JSON.parse(t); return m && typeof m === 'object' ? m : null; } catch (x) { return null; } };

  async function heberge(code, jeton) {
    const S = salon(HOTE), L = new Map(); let sale = new Set(), vivant = true;
    const relai = q => { const o = {}; for (const k of ['nom', 'col', 'a', 'o', 'j']) if (q[k] !== undefined) o[k] = q[k]; return o; }; // le reste ne regarde que l'hôte
    const p = await inscrit(PREFIXE + code, jeton); p.on('connection', c => {
      const src = String(c.peer || ''); if (!vivant || !/^[a-zA-Z0-9-]{6,60}$/.test(src) || src === HOTE || L.has(src) || L.size >= 8) { try { c.close(); } catch (e) { } return; }
      const l = ligne(c, () => { if (L.get(src) !== l) return; L.delete(src); sale.delete(src); S.ote(src); for (const q of L.values()) envoie(q.ch, { x: src }, true); }); L.set(src, l); setTimeout(() => { if (!c.open) l.coupe(); }, 25000); let jet = 120, tj = performance.now();
      c.on('open', () => { envoie(l.ch, { ici: 1 }, true); for (const q of S.peers()) if (q.peer !== src) envoie(l.ch, { p: q.peer, d: relai(q.presence) }, true); });
      c.on('data', t => { const n = performance.now(); jet = Math.min(120, jet + (n - tj) / 1000 * 60); tj = n; if (jet < 1) return; jet--; const q = lit(t); if (q && q.adieu) return l.coupe(); if (!q || typeof q.d !== 'object' || !q.d || Array.isArray(q.d) || L.get(src) !== l) return; S.met(src, q.d); sale.add(src); });
    });
    const flot = setInterval(() => { for (const id of sale) { const p = S.P.get(id); if (p) for (const [k, l] of L) if (k !== id) envoie(l.ch, { p: id, d: relai(p.presence) }); } sale.clear(); }, 60);
    return { ...S, emit: async (t, d) => { for (const l of L.values()) envoie(l.ch, { e: d }, true); }, presence: async p => { S.fond(p); sale.add(HOTE); }, retire: id => { const l = L.get(id); if (l) setTimeout(l.coupe, 700); }, leave: async () => { vivant = false; clearInterval(flot); for (const l of [...L.values()]) l.coupe(); setTimeout(() => p.destroy(), 300); } };
  }
  async function rejoint(code) {
    const p = await inscrit(), moi = p.id, S = salon(moi); let sale = false, vivant = true, ok, non; const lien = new Promise((a, b) => { ok = a; non = b; }); lien.catch(() => { });
    p.on('error', e => non(erreur(e && e.type === 'peer-unavailable' ? 'absent' : 'panne'))); const c = p.connect(PREFIXE + code, { serialization: 'raw', reliable: true, label: 'jeu' }), l = ligne(c, () => { non(erreur('bloque')); S.ote(HOTE); });
    const flot = setInterval(() => { if (sale && envoie(l.ch, { d: S.P.get(moi).presence })) sale = false; }, 40), fin = () => { vivant = false; clearInterval(flot); l.coupe(); setTimeout(() => p.destroy(), 300); };
    c.on('open', () => ok()); c.on('data', t => { const m = lit(t); if (!m || !vivant) return; if (m.adieu) { S.entend(HOTE, { e: [[0, 'fin', 1]] }); return; } if (m.e) S.entend(HOTE, m.e); else if (m.x) S.ote(String(m.x)); else if (m.p && m.d && typeof m.d === 'object' && m.p !== moi) S.met(String(m.p), m.d); });
    const t = setTimeout(() => non(erreur(c.peerConnection && c.peerConnection.remoteDescription ? 'bloque' : 'absent')), 22000); try { await lien; } catch (e) { fin(); throw e; } finally { clearTimeout(t); }
    return { ...S, emit: async () => { }, presence: async q => { S.fond(q); sale = true; }, leave: async () => fin() };
  }
  /* onglet fermé ou rechargé : on raccroche tout de suite, pour disparaître aussitôt chez les autres */
  const actifs = new Set(); addEventListener('pagehide', () => { for (const f of actifs) try { f(); } catch (e) { } });
  return { HOTE, alea, propre, valide, heberge, rejoint, possible: () => !(window.claude && window.claude.use) && typeof RTCPeerConnection === 'function' && typeof WebSocket === 'function' };
})();
