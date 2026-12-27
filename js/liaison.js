'use strict';
/* ------------------------------------------------------------------
   liaison.js : relie directement les ordinateurs des joueurs (WebRTC),
   sans compte. Le service public PeerJS ne sert qu'à se trouver avec un
   code ; la partie passe ensuite d'un ordinateur à l'autre.
   L'hôte est au centre : il relaie aux invités la position des autres.
   ------------------------------------------------------------------ */
const Liaison = (() => {
  const SERVICE = 'wss://0.peerjs.com/peerjs?key=peerjs&version=1.5.4', PREFIXE = 'musee-briques-', HOTE = 'hote', LETTRES = 'abcdefghjkmnpqrstuvwxyz23456789';
  const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' }] };
  const alea = n => { const u = crypto.getRandomValues(new Uint8Array(n)); return [...u].map(v => LETTRES[v % LETTRES.length]).join(''); }, erreur = code => Object.assign(new Error(code), { code });
  const propre = t => String(t || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6), valide = c => /^[a-z0-9]{6}$/.test(c);
  /* le standard : on s'y inscrit sous un nom, il fait passer les présentations */
  function standard(id, jeton, recoit) {
    let ws = null, fini = false, pret, rate, t = 0; const ouvert = new Promise((a, b) => { pret = a; rate = b; });
    const va = () => { try { ws = new WebSocket(`${SERVICE}&id=${id}&token=${jeton}`); } catch (e) { return rate(erreur('panne')); } ws.onopen = () => { clearTimeout(t); t = setTimeout(pret, 1500); /* une reprise avec le même jeton ne reçoit pas de OPEN */ }; ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (m.type === 'OPEN') pret(); else if (m.type === 'ID-TAKEN') { clearTimeout(t); rate(erreur('pris')); } else if (m.type === 'ERROR' || m.type === 'INVALID-KEY') { clearTimeout(t); rate(erreur('panne')); } else recoit(m); }; ws.onclose = () => { clearTimeout(t); rate(erreur('panne')); if (!fini) setTimeout(() => { if (!fini) va(); }, 3000); }; };
    va(); const bat = setInterval(() => { if (ws && ws.readyState === 1) ws.send('{"type":"HEARTBEAT"}'); }, 5000), limite = setTimeout(() => rate(erreur('panne')), 12000); ouvert.catch(() => { }).finally(() => clearTimeout(limite));
    return { ouvert, dit: (type, dst, payload) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type, dst, payload })); }, ferme: () => { fini = true; clearInterval(bat); if (ws) ws.close(); } };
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
  /* une ligne entre deux ordinateurs ; mort() n'est appelé qu'une fois */
  function ligne(dit, mort) { const pc = new RTCPeerConnection(ICE), att = []; let t = 0, fini = false; const L = { pc, ch: null, coupe() { if (fini) return; fini = true; clearTimeout(t); try { if (L.ch) L.ch.close(); pc.close(); } catch (e) { } mort(); }, async bout(c) { if (!c) return; if (!pc.remoteDescription) { if (att.length < 60) att.push(c); return; } try { await pc.addIceCandidate(c); } catch (e) { } }, async vide() { for (const c of att.splice(0)) await L.bout(c); } }; pc.onicecandidate = e => { if (e.candidate) dit('CANDIDATE', { candidate: e.candidate.toJSON() }); }; pc.onconnectionstatechange = () => { const s = pc.connectionState; clearTimeout(t); if (s === 'failed' || s === 'closed') L.coupe(); else if (s === 'disconnected') t = setTimeout(L.coupe, 9000); }; return L; }
  const lit = e => { if (typeof e.data !== 'string' || e.data.length > 9000) return null; try { const m = JSON.parse(e.data); return m && typeof m === 'object' ? m : null; } catch (x) { return null; } };

  async function heberge(code, jeton) {
    const S = salon(HOTE), L = new Map(); let sale = new Set(), vivant = true;
    const relai = q => { const o = {}; for (const k of ['nom', 'col', 'a', 'o', 'j']) if (q[k] !== undefined) o[k] = q[k]; return o; }; // le reste ne regarde que l'hôte
    const St = standard(PREFIXE + code, jeton, async m => {
      const src = String(m.src || ''); if (!vivant || !/^[a-z0-9-]{6,60}$/.test(src) || src === HOTE || !m.payload) return; let l = L.get(src);
      if (m.type === 'CANDIDATE') { if (l) l.bout(m.payload.candidate); return; } if (m.type !== 'OFFER' || l || L.size >= 8) return;
      l = ligne((t, p) => St.dit(t, src, p), () => { L.delete(src); sale.delete(src); S.ote(src); for (const q of L.values()) envoie(q.ch, { x: src }, true); }); L.set(src, l); setTimeout(() => { if (!l.ch || l.ch.readyState !== 'open') l.coupe(); }, 25000); let jet = 120, tj = performance.now();
      l.pc.ondatachannel = e => { if (l.ch) return; l.ch = e.channel; l.ch.onclose = l.coupe; l.ch.onopen = () => { for (const p of S.peers()) if (p.peer !== src) envoie(l.ch, { p: p.peer, d: relai(p.presence) }, true); }; l.ch.onmessage = v => { const n = performance.now(); jet = Math.min(120, jet + (n - tj) / 1000 * 60); tj = n; if (jet < 1) return; jet--; const q = lit(v); if (!q || typeof q.d !== 'object' || !q.d || Array.isArray(q.d)) return; S.met(src, q.d); sale.add(src); }; };
      try { await l.pc.setRemoteDescription(m.payload.sdp); await l.vide(); const r = await l.pc.createAnswer(); await l.pc.setLocalDescription(r); St.dit('ANSWER', src, { sdp: { type: r.type, sdp: r.sdp } }); } catch (e) { l.coupe(); }
    });
    try { await St.ouvert; } catch (e) { St.ferme(); throw e; }
    const flot = setInterval(() => { for (const id of sale) { const p = S.P.get(id); if (p) for (const [k, l] of L) if (k !== id) envoie(l.ch, { p: id, d: relai(p.presence) }); } sale.clear(); }, 60);
    return { ...S, emit: async (t, d) => { for (const l of L.values()) envoie(l.ch, { e: d }, true); }, presence: async p => { S.fond(p); sale.add(HOTE); }, retire: id => { const l = L.get(id); if (l) setTimeout(l.coupe, 700); }, leave: async () => { vivant = false; clearInterval(flot); St.ferme(); for (const l of [...L.values()]) l.coupe(); } };
  }
  async function rejoint(code) {
    const moi = 'j' + alea(15), S = salon(moi); let l = null, sale = false, vivant = true, ok, non; const lien = new Promise((a, b) => { ok = a; non = b; });
    const St = standard(moi, alea(12), async m => { if (m.src !== PREFIXE + code || !l || !vivant) return; try { if (m.type === 'ANSWER' && !l.pc.remoteDescription) { await l.pc.setRemoteDescription(m.payload.sdp); await l.vide(); } else if (m.type === 'CANDIDATE') l.bout(m.payload.candidate); else if (m.type === 'EXPIRE' || m.type === 'LEAVE') non(erreur('absent')); } catch (e) { non(erreur('panne')); } });
    const fin = () => { vivant = false; clearInterval(flot); St.ferme(); if (l) l.coupe(); }; const flot = setInterval(() => { if (sale && l && envoie(l.ch, { d: S.P.get(moi).presence })) sale = false; }, 40);
    try {
      await St.ouvert; l = ligne((t, p) => St.dit(t, PREFIXE + code, p), () => { non(erreur('bloque')); S.ote(HOTE); }); l.ch = l.pc.createDataChannel('jeu'); l.ch.onopen = () => ok(); l.ch.onclose = () => l.coupe();
      l.ch.onmessage = e => { const m = lit(e); if (!m || !vivant) return; if (m.e) S.entend(HOTE, m.e); else if (m.x) S.ote(String(m.x)); else if (m.p && m.d && typeof m.d === 'object' && m.p !== moi) S.met(String(m.p), m.d); };
      const o = await l.pc.createOffer(); await l.pc.setLocalDescription(o); St.dit('OFFER', PREFIXE + code, { sdp: { type: o.type, sdp: o.sdp }, type: 'data', connectionId: moi, label: 'jeu', serialization: 'json', reliable: true }); const t = setTimeout(() => non(erreur(l.pc.remoteDescription ? 'bloque' : 'absent')), 22000); try { await lien; } finally { clearTimeout(t); }
    } catch (e) { fin(); throw e; }
    return { ...S, emit: async () => { }, presence: async p => { S.fond(p); sale = true; }, leave: async () => fin() };
  }
  return { HOTE, alea, propre, valide, heberge, rejoint, possible: () => !(window.claude && window.claude.use) && typeof RTCPeerConnection === 'function' && typeof WebSocket === 'function' };
})();
