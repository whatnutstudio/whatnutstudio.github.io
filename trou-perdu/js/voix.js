// Chat vocal : chaque téléphone envoie sa voix directement aux autres. La partie en ligne sert seulement à les mettre en contact.
// Présence partagée « v » : 0 = pas de micro, 1 = micro ouvert, 2 = micro coupé.
const AUDIO = { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 };
const POURQUOI = { NotAllowedError: 'Le micro est bloqué. Autorise-le dans les réglages du navigateur pour ce site, puis réessaie.', NotFoundError: 'Aucun micro trouvé sur cet appareil.', NotReadableError: 'Le micro est déjà pris par une autre application.' };
export const possible = ns => !!(ns?.signal && navigator.mediaDevices?.getUserMedia && window.RTCPeerConnection);
export function creeVoix(ns, { change = () => { }, dit = () => { }, volume = () => 1 } = {}) {
  const moi = ns.me, L = new Map(), sourds = new Set(); let flux = null, piste = null, etat = 0, mort = false, demande = false, ctx = null, ana = null, tampon = null;
  const voisin = id => ns.peers().find(p => p.peer === id), v = p => +p?.presence?.v || 0, ecrit = () => ns.presence({ v: etat }).catch(() => { });
  const regle = l => { const k = volume(); l.son.muted = sourds.has(l.id) || k <= 0; try { l.son.volume = Math.min(1, k); } catch { } };
  const ferme = id => { const l = L.get(id); if (!l) return; L.delete(id); clearTimeout(l.mn); l.pc.onconnectionstatechange = l.pc.onicecandidate = l.pc.ontrack = null; try { l.pc.close(); } catch { } l.son.srcObject = null; l.son.remove(); };
  const lance = l => l.son.play().catch(() => { }); // un navigateur peut exiger une touche avant de jouer le son
  const reveil = () => { ctx?.resume?.().catch(() => { }); for (const l of L.values()) if (l.son.srcObject && l.son.paused) lance(l); }; addEventListener('pointerdown', reveil);
  function lien(id, s) {
    ferme(id); const pc = new RTCPeerConnection(ns.ice), son = document.createElement('audio'), l = { id, s, pc, son, file: [], bon: false, mn: 0, t0: Date.now() }; son.autoplay = true; son.playsInline = true; son.setAttribute('playsinline', ''); son.hidden = true; document.body.append(son); L.set(id, l); regle(l);
    pc.onicecandidate = e => e.candidate && ns.signal(id, { k: 'c', s, c: e.candidate.toJSON() });
    pc.ontrack = e => { son.srcObject = new MediaStream([e.track]); lance(l); };
    const rate = () => { if (L.get(id) !== l) return; ferme(id); if (moi < id) setTimeout(maj, 800); else ns.signal(id, { k: 're' }); change(); };
    pc.onconnectionstatechange = () => { const q = pc.connectionState; clearTimeout(l.mn); if (q === 'connected') change(); else if (q === 'failed' || q === 'closed') rate(); else l.mn = setTimeout(rate, q === 'disconnected' ? 7000 : 20000); }; l.mn = setTimeout(rate, 20000); return l;
  }
  const pret = async l => { l.bon = true; for (const c of l.file.splice(0)) await l.pc.addIceCandidate(c).catch(() => { }); };
  async function appelle(id) { const l = lien(id, Math.random().toString(36).slice(2, 9)); try { const t = l.pc.addTransceiver('audio', { direction: 'sendrecv' }); l.tx = t.sender; if (piste) await t.sender.replaceTrack(piste); await l.pc.setLocalDescription(await l.pc.createOffer()); ns.signal(id, { k: 'o', s: l.s, d: l.pc.localDescription.sdp }); } catch { if (L.get(id) === l) ferme(id); } }
  async function recu(id, m) {
    if (mort || typeof m !== 'object' || !m || !voisin(id)) return; const l = L.get(id);
    try {
      if (m.k === 'o' && id < moi && typeof m.d === 'string') { const n = lien(id, String(m.s)); await n.pc.setRemoteDescription({ type: 'offer', sdp: m.d }); const t = n.pc.getTransceivers()[0]; if (t) { t.direction = 'sendrecv'; n.tx = t.sender; if (piste) await t.sender.replaceTrack(piste); } await n.pc.setLocalDescription(await n.pc.createAnswer()); ns.signal(id, { k: 'a', s: n.s, d: n.pc.localDescription.sdp }); await pret(n); }
      else if (m.k === 'a' && l && l.s === m.s && !l.bon) { await l.pc.setRemoteDescription({ type: 'answer', sdp: String(m.d) }); await pret(l); }
      else if (m.k === 'c' && l && l.s === m.s && m.c) l.bon ? await l.pc.addIceCandidate(m.c).catch(() => { }) : l.file.push(m.c);
      else if (m.k === 're' && moi < id && (!l || Date.now() - l.t0 > 1500)) { ferme(id); maj(); }
    } catch { if (L.get(id)?.s === m.s) ferme(id); }
  }
  ns.onSignal(recu);
  // deux personnes se relient dès que l'une des deux a ouvert son micro ; l'autre peut juste écouter
  function maj() { if (mort) return; const P = ns.peers(); for (const id of [...L.keys()]) if (!P.some(p => p.peer === id) || !(etat || v(voisin(id)))) ferme(id); for (const p of P) if (p.peer !== moi && moi < p.peer && (etat || v(p)) && !L.has(p.peer)) appelle(p.peer); }
  async function ouvre() {
    if (demande) return; demande = true; change();
    try { const f = await navigator.mediaDevices.getUserMedia({ audio: AUDIO }); if (mort) { f.getTracks().forEach(t => t.stop()); return; } flux = f; piste = f.getAudioTracks()[0]; piste.onended = () => { if (mort) return; coupe(); dit('Le micro s\'est arrêté. Touche le micro pour le rouvrir.'); }; for (const l of L.values()) l.tx?.replaceTrack(piste).catch(() => { }); try { ctx ??= new (window.AudioContext || window.webkitAudioContext)(); ana = ctx.createAnalyser(); ana.fftSize = 512; tampon = new Uint8Array(512); ctx.createMediaStreamSource(f).connect(ana); } catch { ana = null; } etat = 1; ecrit(); maj(); }
    catch (e) { dit(POURQUOI[e?.name] || 'Le micro ne répond pas. Réessaie.'); } finally { demande = false; change(); }
  }
  const coupe = () => { flux?.getTracks().forEach(t => t.stop()); flux = piste = ana = null; for (const l of L.values()) l.tx?.replaceTrack(null).catch(() => { }); etat = 0; ecrit(); change(); };
  const niveau = id => { if (id === moi) { if (etat !== 1 || !ana) return 0; ana.getByteTimeDomainData(tampon); let m = 0; for (const b of tampon) m = Math.max(m, Math.abs(b - 128)); return m / 128; } const l = L.get(id); if (!l || l.son.muted || v(voisin(id)) !== 1) return 0; const r = l.pc.getReceivers?.()[0], s = r?.getSynchronizationSources?.()[0]; return s?.audioLevel || 0; };
  return {
    bascule() { if (!piste) return ouvre(); etat = etat === 1 ? 2 : 1; piste.enabled = etat === 1; ecrit(); change(); }, maj, get etat() { return etat; }, get attente() { return demande; },
    de: id => id === moi ? etat : v(voisin(id)), relie: id => id === moi || L.get(id)?.pc.connectionState === 'connected', sourd: id => sourds.has(id), rendSourd(id) { sourds.has(id) ? sourds.delete(id) : sourds.add(id); const l = L.get(id); if (l) regle(l); change(); },
    parle: id => niveau(id) > (id === moi ? .07 : .025), regle() { for (const l of L.values()) regle(l); }, liens: L,
    stop() { mort = true; removeEventListener('pointerdown', reveil); for (const id of [...L.keys()]) ferme(id); flux?.getTracks().forEach(t => t.stop()); ctx?.close?.().catch(() => { }); flux = piste = null; etat = 0; } };
}
