// Jeu en ligne de téléphone à téléphone : même moteur que Marble Bonkers.
// La personne qui crée la partie est le centre ; elle relaie l'état de chacun. Aucun compte requis.
const HOST = 'free.expressturn.com:3478', ICE = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
  { urls: [`turn:${HOST}?transport=udp`, `turn:${HOST}?transport=tcp`], username: '000000002114095029', credential: '1jGtvWb1Ow7ckO7HG0/KwCamDKA=' }];
const PRE = 'trouperdu-', MAX = 8, OPTS = { config: { iceServers: ICE }, ...window.P2P_OPTS };
const bad = d => typeof d !== 'object' || d === null || Array.isArray(d), fits = d => !bad(d) && JSON.stringify(d).length < 6000;

function table(me, hub) { // qui est là, et l'état que chacun partage
  const links = new Map(), all = new Map(), subs = []; let dead = false, timer = 0, off = null;
  const blank = () => ({ joined: new Map(), updated: new Map(), left: new Map() }); let ch = blank();
  const flush = () => { timer ||= setTimeout(() => { timer = 0; const c = ch; ch = blank(); const o = { peers: [...all.values()], joined: [...c.joined.values()], updated: [...c.updated.values()], left: [...c.left.values()] }; for (const s of subs.slice()) s.fn(o); }, 12); };
  const put = (id, d, fresh) => { if (bad(d)) return; const was = all.get(id); if (!was && all.size >= MAX) return; const presence = { ...was?.presence }; for (const k in d) d[k] === null ? delete presence[k] : presence[k] = d[k]; const p = { peer: id, kind: 'viewer', sameTab: id === me, presence }; all.set(id, p); (was && !fresh ? ch.updated : ch.joined).set(id, p); flush(); };
  const drop = id => { const p = all.get(id); if (!p) return; all.delete(id); ch.joined.delete(id); ch.updated.delete(id); ch.left.set(id, p); flush(); };
  const send = (q, m) => { if (q?.open) q.send(m); }, cast = (m, but) => { for (const [id, q] of links) if (id !== but) send(q, m); };
  const end = () => { if (dead) return; dead = true; for (const s of subs.splice(0)) s.err?.(); };
  put(me, {}, true);
  let ecoute = null; const t = { put, drop, send, cast, end, links, all, me, stop() { }, voix(id, d) { if (!dead && !bad(d)) ecoute?.(id, d); }, tick(c) { const d = c - Date.now(); off = off === null ? d : Math.max(off - 2, d); } };
  t.ns = {
    me, ice: OPTS.config, onSignal(fn) { ecoute = fn; }, // mise en contact directe de deux joueurs (chat vocal)
    signal(to, d) { if (!dead) send(hub ? links.get(to) : links.get('hub'), { t: 'v', to, id: me, d }); },
    peers: () => [...all.values()], now: () => Date.now() + (off || 0), // heure du centre : les obstacles bougent pareil chez tout le monde
    async presence(d) { if (dead) throw { code: 'closed' }; put(me, d); const m = { t: 'p', id: me, d }; hub ? cast(m) : send(links.get('hub'), m); },
    onPeers(fn, err) { subs.push({ fn, err }); for (const p of all.values()) ch.joined.set(p.peer, p); flush(); },
    async leave() { subs.length = 0; dead = true; t.stop(); } };
  return t;
}
const meet = id => new Promise((ok, no) => { if (!window.Peer) return no({ code: 'slow' }); const p = id ? new Peer(id, OPTS) : new Peer(OPTS), t = setTimeout(() => { p.destroy(); no({ code: 'slow' }); }, 15000); p.on('open', () => { clearTimeout(t); ok(p); }); p.on('error', e => { clearTimeout(t); no({ code: e.type === 'unavailable-id' ? 'busy' : 'slow' }); }); });
const tidy = p => addEventListener('pagehide', e => { if (!e.persisted) p.destroy(); });
function watch(q, gone, secs) { // détecte une coupure sans fermeture propre
  let seen = Date.now(), prev = seen; const stop = () => { clearInterval(w); gone(); }, w = setInterval(() => { const n = Date.now(); if (n - prev > 5000) seen = n; prev = n; if (q.open) q.send({ t: '.', c: n }); const s = q.peerConnection?.connectionState; if (s === 'failed' || s === 'closed' || n - seen > secs * 1000) stop(); }, 1500);
  q.on('data', () => { seen = Date.now(); }); q.on('close', stop); q.on('error', stop);
}
async function create(code) {
  const p = await meet(PRE + code), T = table('h' + Math.random().toString(36).slice(2, 10), true); tidy(p);
  const again = () => { if (p.disconnected && !p.destroyed) try { p.reconnect(); } catch { } }, renew = () => { hid = 0; if (!p.destroyed) p.disconnected ? again() : p.disconnect(); };
  let hid = 0, last = Date.now(); p.on('disconnected', () => setTimeout(again, 400)); const vis = () => { if (document.hidden) hid = Date.now(); else if (hid && Date.now() - hid > 2500) renew(); };
  document.addEventListener('visibilitychange', vis); addEventListener('online', renew); const w = setInterval(() => { if (p.destroyed) return; const n = Date.now(); n - last > 20000 && !document.hidden ? renew() : again(); last = n; }, 4000);
  T.stop = () => { clearInterval(w); document.removeEventListener('visibilitychange', vis); removeEventListener('online', renew); p.destroy(); };
  p.on('connection', q => {
    const id = 'g' + Math.random().toString(36).slice(2, 10);
    q.on('open', () => { if (T.all.size >= MAX) { T.send(q, { t: 'full' }); setTimeout(() => q.close(), 500); return; } T.links.set(id, q); T.put(id, {}, true); T.send(q, { t: 'hi', you: id, c: Date.now(), all: [...T.all.values()].map(o => [o.peer, o.presence]) }); T.cast({ t: 'p', id, d: {} }, id); });
    q.on('data', m => { if (!T.links.has(id) || bad(m)) return; if (m.t === 'v') { if (bad(m.d) || JSON.stringify(m.d).length > 20000) return; m.to === T.me ? T.voix(id, m.d) : T.send(T.links.get(String(m.to)), { t: 'v', id, d: m.d }); return; } if (!fits(m) || m.t !== 'p') return; T.put(id, m.d); T.cast({ t: 'p', id, d: m.d }, id); });
    watch(q, () => { if (T.links.delete(id)) { T.drop(id); T.cast({ t: 'x', id }); } }, 14);
  });
  return T.ns;
}
async function join(code, say, limit = 70000) { // réessaie seule, et passe par le relais une fois sur trois
  const p = await meet(), cfg = p.options.config || {}, t0 = Date.now(); tidy(p);
  return new Promise((ok, no) => {
    let T = null, tries = 0, cur = null, timer = 0, miss = 0, why = 'absent', done = false;
    const fail = code => { if (done) return; done = true; clearTimeout(timer); p.destroy(); no({ code }); };
    const next = () => {
      if (done) return; if (cur) { const q = cur; cur = null; if (q.open) why = 'muet'; else if (q.peerConnection?.remoteDescription && why !== 'muet') why = 'blocked'; try { q.close(); } catch { } }
      if (Date.now() - t0 > limit) return fail(why); if (p.disconnected && !p.destroyed) try { p.reconnect(); } catch { }
      tries++; if (tries > 1) say(miss ? "Partie introuvable pour l'instant… Vérifie le code, et demande à ton ami de garder le jeu à l'écran." : why === 'absent' ? 'En attente de ton ami… Il doit garder le jeu à l\'écran.' : 'Connexion… essai ' + tries);
      const relay = tries % 3 === 0 && cfg.iceServers?.length; p.options.config = relay ? { ...cfg, iceTransportPolicy: 'relay' } : cfg; const q = cur = p.connect(PRE + code, { reliable: true, serialization: 'json' }); timer = setTimeout(next, relay ? 10000 : 7000); if (!q) return;
      q.on('data', m => {
        if (bad(m) || (!T && q !== cur) || (T && T.links.get('hub') !== q)) return; if (m.t === 'full') return fail('full');
        if (m.t === 'hi' && !T) { done = true; clearTimeout(timer); T = table(String(m.you), false); T.tick(+m.c || Date.now()); T.links.set('hub', q); T.stop = () => p.destroy(); for (const [id, d] of m.all) if (id !== T.me) T.put(String(id), d, true); watch(q, () => T.end(), 25); ok(T.ns); }
        else if (T && m.t === 'p' && m.id !== T.me) T.put(String(m.id), m.d); else if (T && m.t === 'v') T.voix(String(m.id), m.d); else if (T && m.t === 'x') T.drop(String(m.id)); else if (T && m.t === '.' && typeof m.c === 'number') T.tick(m.c);
      }); q.on('error', () => { });
    };
    p.on('error', e => { if (done) return; if (e.type === 'peer-unavailable') { if (++miss >= 3 && why === 'absent') fail('no_room'); } else if (e.type === 'browser-incompatible') fail('blocked'); }); next();
  });
}
async function open(code, say) { // code déjà ouvert par un ami : on le rejoint plutôt que de refuser
  try { const ns = await create(code); ns.created = true; return ns; } catch (e) { if (e.code !== 'busy') throw e; }
  try { return await join(code, say, 13000); } catch (e) { throw { code: e.code === 'full' ? 'full' : 'busy' }; }
}
export const room = (code, isNew, say = () => { }) => isNew ? open(code.toLowerCase(), say) : join(code.toLowerCase(), say);
