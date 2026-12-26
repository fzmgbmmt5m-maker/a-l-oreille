{
/* ================= outils ================= */
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const { pc, isBlack } = Core;
const NM = { fr: ['Do', 'Do♯', 'Ré', 'Ré♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'], en: ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'] };
const KEYN = { maj: ['Do', 'Ré♭', 'Ré', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'], min: ['Do', 'Do♯', 'Ré', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'Si♭', 'Si'] };
const FING = ['', 'le pouce', "l'index", 'le majeur', "l'annulaire", 'le petit doigt'];
const IN_CLAUDE = !!window.claude, IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const standalone = () => { try { return matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; } catch (e) { return false; } };
const ls = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const prefs = Object.assign({ nota: 'fr', size: '88', speed: 0, acc: true, mel: true, fing: true, mic: null, tune: 0 }, ls.get('alo-prefs', {}));
const savePrefs = () => ls.set('alo-prefs', prefs);
if (!prefs.sz) { prefs.size = '88'; prefs.sz = 1; savePrefs(); }   /* son piano a 88 touches ; le choix fait ensuite dans Réglages est gardé */
const nn = m => NM[prefs.nota][pc(m)];
const keyName = k => k ? `${KEYN[k.mode][k.t]} ${k.mode === 'maj' ? 'majeur' : 'mineur'}` : '';
const pick = a => a[Math.floor(Math.random() * a.length)];
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
let toastT = 0;
function toast(t) { const e = $('#toast'); e.textContent = t; e.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { e.hidden = true; }, 3200); }
const IC = {
  back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', x: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.6"/><circle cx="8" cy="17" r="2.6"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>', stop: '<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10" fill="currentColor"/></svg>'
};

/* ================= son : un vrai piano, échantillonné ================= */
let AC = null;
const Piano = {
  buf: {}, out: null, live: new Set(),
  ctx() {
    if (!AC) {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      const c = AC.createDynamicsCompressor(); c.threshold.value = -14; c.ratio.value = 4; this.out = AC.createGain(); this.out.gain.value = 1.5; this.out.connect(c); c.connect(AC.destination);
      this.load();
    }
    if (AC.state !== 'running') AC.resume().catch(() => { });
    session(); return AC;
  },
  load() {
    const G = [.096, .125, .107, .063, .109, .089, .037, .07, .035, .034];
    G.forEach((r, i) => { const m = 36 + 6 * i; fetch(`assets/p${m}.mp3`).then(x => x.ok ? x.arrayBuffer() : Promise.reject()).then(b => new Promise((ok, no) => { const p = AC.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); })).then(b => { this.buf[m] = { b, g: (.09 / r) ** .75 }; }).catch(() => { }); });
  },
  play(m, o) {
    o = o || {}; const c = this.ctx(), t = Math.max(c.currentTime, o.at || 0), d = o.d || 1.2, v = o.v == null ? 1 : o.v;
    let s = null; for (const k in this.buf) if (s == null || Math.abs(k - m) < Math.abs(s - m)) s = +k;
    const g = c.createGain(); g.connect(this.out); let n;
    if (s != null) { n = c.createBufferSource(); n.buffer = this.buf[s].b; n.playbackRate.value = 2 ** ((m - s) / 12); g.gain.setValueAtTime(v * this.buf[s].g, t); }
    else { n = c.createOscillator(); n.type = 'triangle'; n.frequency.value = 440 * 2 ** ((m - 69) / 12); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.2 * v, t + .01); g.gain.exponentialRampToValueAtTime(.02 * v, t + d + .2); }
    g.gain.setTargetAtTime(.0001, t + d, .09); n.connect(g); n.start(t); n.stop(t + d + .7);
    const h = { n, g, t }; this.live.add(h); n.onended = () => { this.live.delete(h); g.disconnect(); };
  },
  hush() { if (!AC) return; const t = AC.currentTime; this.live.forEach(h => { try { h.g.gain.cancelScheduledValues(t); h.g.gain.setTargetAtTime(.0001, t, .04); h.n.stop(t + .25); } catch (e) { } }); },
  tick(at, hi) { const c = this.ctx(), o = c.createOscillator(), g = c.createGain(); o.frequency.value = hi ? 1650 : 1100; g.gain.setValueAtTime(.18, at); g.gain.exponentialRampToValueAtTime(.0001, at + .05); o.connect(g); g.connect(this.out); o.start(at); o.stop(at + .07); }
};
/* iPhone : entendre le piano même quand le bouton silencieux est mis */
function session() { try { if (navigator.audioSession) navigator.audioSession.type = Mic.on ? 'play-and-record' : 'playback'; } catch (e) { } }

/* lit une liste d'événements {t,d,m,v} (en battements), calée sur l'horloge audio */
class Player {
  constructor(ev, bpm, o) { this.ev = [...ev].sort((a, b) => a.t - b.t); this.b = 60 / bpm; this.o = o || {}; this.i = 0; this.pos = o.from || 0; this.run = false; }
  now() { return this.run ? this.pos + (AC.currentTime - this.t0) / this.b : this.pos; }
  play() { if (this.run) return; const c = Piano.ctx(); this.t0 = c.currentTime + .06; this.run = true; this.i = this.ev.findIndex(e => e.t >= this.pos - .001); if (this.i < 0) this.i = this.ev.length; this.iv = setInterval(() => this.pump(), 40); this.pump(); }
  pump() {
    const h = AC.currentTime + .16;
    while (this.i < this.ev.length) { const e = this.ev[this.i], at = this.t0 + (e.t - this.pos) * this.b; if (at > h) break; this.i++; if (e.tick) Piano.tick(at, e.hi); else if (!this.o.mute || !this.o.mute(e)) Piano.play(e.m, { at, d: Math.max(.12, e.d * this.b), v: e.v }); }
    if (this.o.to != null && this.now() >= this.o.to) { this.stop(); this.o.end && this.o.end(); }
  }
  pause() { if (!this.run) return; this.pos = this.now(); this.stop(); }
  stop() { if (this.run) this.pos = this.now(); this.run = false; clearInterval(this.iv); Piano.hush(); }
}
const melEv = (n, v) => n.map(o => ({ t: o.t, d: o.d * .96, m: o.m, v, mel: 1 }));

/* ================= micro ================= */
const Mic = {
  on: false, err: '', subs: new Set(), ear: null, tape: null, deaf: 0,
  can() { return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); },
  async start() {
    if (this.on) return true;
    if (!this.can()) { this.err = 'none'; return false; }
    try {
      const c = Piano.ctx(), st = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      if (c.state !== 'running') await c.resume().catch(() => { });
      const src = c.createMediaStreamSource(st); let node; const got = x => this.feed(x);
      try {
        if (!this.mod) { const u = URL.createObjectURL(new Blob(["class T extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(512);this.n=0}process(i){const x=i[0][0];if(x)for(let k=0;k<x.length;k++){this.b[this.n++]=x[k];if(this.n===512){this.port.postMessage(this.b.slice());this.n=0}}return true}}registerProcessor('tap',T)"], { type: 'text/javascript' })); await c.audioWorklet.addModule(u); this.mod = true; }
        node = new AudioWorkletNode(c, 'tap'); node.port.onmessage = e => got(e.data);
      } catch (e) { node = c.createScriptProcessor(1024, 1, 1); node.onaudioprocess = e => got(new Float32Array(e.inputBuffer.getChannelData(0))); }
      const mute = c.createGain(); mute.gain.value = 0; src.connect(node); node.connect(mute); mute.connect(c.destination);
      Object.assign(this, { st, src, node, mute, sr: c.sampleRate, on: true, err: '', ear: new Core.Ear(c.sampleRate, ev => this.emit(ev)) });
      this.ear.tune = prefs.tune || 0;
      st.getTracks().forEach(k => { k.onended = () => this.stop(); });
      this.no = false; session(); return true;
    } catch (e) { this.err = (e && e.name) || 'err'; this.no = true; return false; }
  },
  feed(x) { if (!this.on) return; if (this.tape) this.tape.push(x); this.ear.push(x); },
  emit(ev) { if (performance.now() < this.deaf) { this.ear.take(ev.m); return; } this.subs.forEach(f => f(ev)); },
  hold(ms) { this.deaf = Math.max(this.deaf, performance.now() + ms); },
  sub(f) { this.subs.add(f); return () => this.subs.delete(f); },
  stop() {
    if (!this.on) return; prefs.tune = Math.round(this.ear.tune); savePrefs(); this.on = false;
    try { this.st.getTracks().forEach(t => t.stop()); this.src.disconnect(); this.node.disconnect(); this.mute.disconnect(); } catch (e) { }
    session();
  },
  why() {
    if (this.err === 'NotFoundError') return "Je ne trouve pas de micro sur cet appareil.";
    if (IN_CLAUDE) return "Ici, je n'ai pas accès au micro. Ouvre ce lien dans Safari ou Chrome plutôt que dans l'appli Claude, et autorise le micro.";
    return this.err === 'none' ? "Ce navigateur ne donne pas accès au micro." : "Le micro est bloqué. Autorise-le dans les réglages du navigateur, puis recharge la page.";
  }
};
/* l'écran reste allumé pendant qu'elle a les mains sur le piano */
const Wake = { l: null, on() { try { navigator.wakeLock && navigator.wakeLock.request('screen').then(w => { this.l = w; }).catch(() => { }); } catch (e) { } }, off() { try { this.l && this.l.release(); } catch (e) { } this.l = null; } };
/* piano numérique branché en USB ou Bluetooth, si le navigateur le permet */
const Midi = { subs: new Set(), names: [], async start() { if (!navigator.requestMIDIAccess) return false; try { const a = await navigator.requestMIDIAccess(); const wire = () => { this.names = []; a.inputs.forEach(i => { this.names.push(i.name); i.onmidimessage = e => { const [s, m, v] = e.data; if ((s & 0xF0) === 0x90 && v > 0) this.subs.forEach(f => f(m)); }; }); }; wire(); a.onstatechange = wire; return true; } catch (e) { return false; } }, sub(f) { this.subs.add(f); return () => this.subs.delete(f); } };

/* ================= Mi ================= */
const mi = (m, extra) => `<svg class="mi" data-m="${m || 'idle'}" viewBox="0 0 220 226" aria-hidden="true" ${extra || ''} stroke-linejoin="round" stroke-linecap="round">
<g class="tail" fill="none"><path d="M150 202c44 4 62-30 40-62" stroke="#24121b" stroke-width="25"/><path d="M150 202c44 4 62-30 40-62" stroke="#4b3040" stroke-width="15"/><path d="M195 150c0-4-2-7-5-10" stroke="#f9b9c4" stroke-width="15"/></g>
<g stroke="#24121b" stroke-width="5"><path d="M62 216c-12-44 12-82 48-82s60 38 48 82z" fill="#4b3040"/><ellipse cx="110" cy="190" rx="25" ry="26" fill="#fff3ee" stroke="none"/>
<path d="M66 217c-3-14 5-24 19-24s21 10 19 24z" fill="#fff3ee"/><path d="M116 217c-2-14 5-24 19-24s22 10 19 24z" fill="#fff3ee"/><path d="M80 217v-8M91 217v-8M130 217v-8M141 217v-8" stroke-width="3.4"/>
<path d="M128 156l26 26-9 9-9-6-3 11-16-32z" fill="#e2566f"/><path d="M70 136q40 30 80 0l3 17q-43 31-86 0z" fill="#e2566f"/>
<path d="M29 88C24-14 196-14 191 88" fill="none" stroke-width="19"/><path d="M29 88C24-14 196-14 191 88" fill="none" stroke="#f28b9c" stroke-width="9"/>
<path d="M46 66L38 12q0-7 7-4l44 27z" fill="#4b3040"/><path d="M54 48l-5-26 21 15z" fill="#f28b9c" stroke="none"/><path d="M174 66l8-54q0-7-7-4l-44 27z" fill="#4b3040"/><path d="M166 48l5-26-21 15z" fill="#f28b9c" stroke="none"/>
<path d="M110 28c-46 0-78 27-78 63s32 57 78 57 78-21 78-57-32-63-78-63z" fill="#4b3040"/>
<rect x="13" y="66" width="28" height="52" rx="13" fill="#f28b9c"/><rect x="179" y="66" width="28" height="52" rx="13" fill="#f28b9c"/></g>
<path d="M97 32q13-5 26 0l-13 22z" fill="#6b485c"/>
<g class="eo"><g stroke="#24121b" stroke-width="4.5"><ellipse cx="76" cy="90" rx="17" ry="20" fill="#fff"/><ellipse cx="144" cy="90" rx="17" ry="20" fill="#fff"/></g><ellipse cx="78" cy="92" rx="11.5" ry="15" fill="#0b7a6f"/><ellipse cx="142" cy="92" rx="11.5" ry="15" fill="#0b7a6f"/><ellipse cx="78" cy="93" rx="6" ry="10" fill="#24121b"/><ellipse cx="142" cy="93" rx="6" ry="10" fill="#24121b"/><circle cx="82" cy="84" r="5" fill="#fff"/><circle cx="146" cy="84" r="5" fill="#fff"/><circle cx="74" cy="100" r="2.4" fill="#fff"/><circle cx="138" cy="100" r="2.4" fill="#fff"/></g>
<g class="eh" fill="none" stroke="#fff3ee" stroke-width="6.5"><path d="M60 95q16-23 32 0"/><path d="M128 95q16-23 32 0"/></g>
<g class="es" fill="#ffe3e8" stroke="#24121b" stroke-width="4"><path d="M76 70l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z"/><path d="M144 70l6 13 14 2-10 10 2 14-12-7-12 7 2-14-10-10 14-2z"/></g>
<path class="tear" d="M160 108q8 13 0 19-8-6 0-19z" fill="#a9dcf5" stroke="#24121b" stroke-width="3"/>
<ellipse cx="55" cy="116" rx="12" ry="6.5" fill="#f28b9c"/><ellipse cx="165" cy="116" rx="12" ry="6.5" fill="#f28b9c"/>
<ellipse cx="110" cy="122" rx="25" ry="16" fill="#fff3ee"/><path d="M102 112h16l-8 9z" fill="#e2566f" stroke="#24121b" stroke-width="3"/><path d="M97 126q7 7 13 0 6 7 13 0" fill="none" stroke="#24121b" stroke-width="3.6"/><path class="open" d="M103 129h14q-1 11-7 11t-7-11z" fill="#c22f55" stroke="#24121b" stroke-width="3"/>
</svg>`;
let talk = 0;
function say(root, text, mood) {
  const b = $('.bub', root), c = $('.mi', root); if (!b) return; clearInterval(talk);
  b.innerHTML = '<span class="g"></span><span class="y"></span>'; const g = b.firstChild, y = b.lastChild; g.textContent = text; b.setAttribute('aria-label', text); if (c && mood) c.dataset.m = mood;
  const end = () => { clearInterval(talk); y.textContent = text; c && c.classList.remove('talk'); }; b.onclick = end;
  if (still) return end(); let i = 0; c && c.classList.add('talk'); talk = setInterval(() => { i += 2; y.textContent = text.slice(0, i); if (i >= text.length) end(); }, 28);
}
const guide = () => `<div class="guide">${mi('idle')}<div class="bub side"></div></div>`;

/* ================= clavier à toucher ================= */
function keyboard(host, lo, hi, o) {
  o = o || {}; let n = 0, h = ''; for (let m = lo; m <= hi; m++) if (!isBlack(m)) n++; let w = 0;
  for (let m = lo; m <= hi; m++) h += isBlack(m) ? `<button type="button" class="b" data-m="${m}" aria-label="${nn(m)}" style="left:${(w - .31) / n * 100}%;width:${62 / n}%"></button>` : (w++, `<button type="button" class="w" data-m="${m}" aria-label="${nn(m)}">${o.fing && o.fing[m] ? `<i>${o.fing[m]}</i>` : ''}${o.names === false ? '' : o.names === 'do' ? (pc(m) ? '' : nn(m)) : nn(m)}</button>`);
  host.classList.add('kbd'); host.innerHTML = h;
  host.onpointerdown = e => { const k = e.target.closest('[data-m]'); if (!k) return; e.preventDefault(); const m = +k.dataset.m; Piano.play(m, { d: 1.4 }); k.classList.add('dn'); setTimeout(() => k.classList.remove('dn'), 180); o.tap && o.tap(m, k); };
  host.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { const k = e.target.closest('[data-m]'); if (k) { e.preventDefault(); Piano.play(+k.dataset.m); o.tap && o.tap(+k.dataset.m, k); } } };
  return { mark(m, c, on) { const k = $(`[data-m="${m}"]`, host); if (k) k.classList.toggle(c, on !== false); }, clear(c) { $$('.' + c, host).forEach(k => k.classList.remove(c)); } };
}
const RANGE = { 49: [36, 84], 61: [36, 96], 76: [28, 103], 88: [21, 108] };
function strip(m) {
  const [lo, hi] = RANGE[prefs.size] || RANGE[88]; let w = 0, a = '', b = '', at = null;
  for (let k = lo; k <= hi; k++) { const on = k === m; if (isBlack(k)) { b += `<rect x="${w * 10 - 3}" y="0" width="6" height="26" fill="${on ? '#c22f55' : '#24121b'}"/>`; if (on) at = w * 10; } else { a += `<rect x="${w * 10}" y="0" width="10" height="42" fill="${on ? '#f28b9c' : '#fff'}" stroke="#24121b" stroke-width="1.4"/>`; if (on) at = w * 10 + 5; w++; } }
  return `<svg class="strip" viewBox="-2 -20 ${w * 10 + 4} 64" role="img" aria-label="Position sur un piano de ${prefs.size} touches"><g>${a}${b}</g>${at == null ? '' : `<path d="M${at - 8} -19h16l-8 15z" fill="var(--deep)"/>`}</svg>`;
}

/* ================= chansons : partition, progression, sauvegarde ================= */
let songs = []; const cache = new Map();
const LIB = SONGS.map(x => ({ ...x, s: Core.parseTune(x) })), LIBMAP = Object.fromEntries(LIB.map(x => [x.id, x]));
const packN = n => n.map(o => [o.t, o.d, o.m]), openN = (a, v) => (a || []).map(o => ({ t: o[0], d: o[1], m: o[2], v }));
const pack = s => ({ key: s.key, bar: s.bar, pick: s.pick, bpm: s.bpm, end: s.end, n: packN(s.n), acc: packN(s.acc || []), ph: s.ph });
function scoreOf(g) {
  const id = g.id + '|' + (g.tr || 0) + '|' + (g.rev || 0); if (cache.has(id)) return cache.get(id);
  let s; if (g.lib) s = LIBMAP[g.lib].s; else { const c = g.sc; s = { ...c, n: openN(c.n), acc: openN(c.acc, .38) }; }
  s = Core.transpose(s, g.tr || 0); s = { ...s, L: Core.lessons(s), f: null }; s.f = Core.fingers(s.n, s.ph); cache.set(id, s); return s;
}
/* anciennes versions de l'appli : on garde les chansons et l'avancement */
function norm(g) {
  if (g.v === 2) { if (g.lib && !LIBMAP[g.lib]) return null; g.done = Array.isArray(g.done) ? g.done : []; return g.lib || (g.sc && g.sc.n && g.sc.n.length) ? g : null; }
  const lines = (g.lines || []).filter(l => l && Array.isArray(l.notes) && l.notes.length);
  let old = 0; lines.forEach(l => { old += Math.max(1, Math.ceil(l.notes.length / 4)); }); if (lines.length > 1) old++;
  const frac = old ? Math.min(1, (+g.learn || 0) / old) : 0, o = { v: 2, id: g.id, title: String(g.title || 'Sans titre'), artist: String(g.artist || ''), created: g.created, updated: g.updated, done: [], fin: false };
  if (g.lib) { if (!LIBMAP[g.lib]) return null; o.lib = g.lib; }
  else {
    if (!lines.length) return null; let t = 0; const n = [];
    lines.forEach(l => l.notes.forEach((m, i) => { const d = (l.durs && +l.durs[i]) || 1; n.push({ t: Math.round(t * 1000) / 1000, d, m }); t += d; }));
    const mm = g.mmeta || {}, s = Core.finish({ bar: mm.bar || 4, pick: (mm.ph && mm.ph[0]) || 0, bpm: 96, n }); if (mm.key) s.key = { t: mm.key.t, mode: mm.key.mode };
    o.src = g.src === 'midi' ? 'midi' : 'air'; o.sc = pack(s);
  }
  const u = scoreOf(o).L.uniq.length; for (let i = 0; i < Math.floor(frac * u + .001); i++) o.done.push(i); o.fin = frac >= 1; return o;
}
const Store = {
  kind: 'local', db: null, uid: null, T: {}, Q: {},
  async init() {
    if (IN_CLAUDE) try {
      const lim = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('délai')), 9000))]);
      const db = await lim(window.claude.use('db')), us = await lim(window.claude.use('user')); if (!db || !us) throw 0;
      const id = await lim(us.id()); if (!id) throw 0; const snap = await lim(db.collection('data/users/' + id).get());
      Object.assign(this, { db, uid: id, kind: 'db' }); return snap.docs.map(d => { const v = JSON.parse(JSON.stringify(d.data())); return { ...v, id: v.id || d.id }; });
    } catch (e) { this.kind = 'local'; }
    return ls.get('alo-songs', []);
  },
  save(g) {
    g.updated = Date.now(); if (this.kind === 'local') { ls.set('alo-songs', songs); return; }
    clearTimeout(this.T[g.id]); this.T[g.id] = setTimeout(() => { const d = JSON.parse(JSON.stringify(g)); this.Q[g.id] = (this.Q[g.id] || Promise.resolve()).then(() => this.db.doc(`data/users/${this.uid}/${g.id}`).set(d)).catch(() => toast("La sauvegarde n'a pas marché. Vérifie ta connexion.")); }, 500);
  },
  del(id) { if (this.kind === 'local') { ls.set('alo-songs', songs); return; } clearTimeout(this.T[id]); this.Q[id] = (this.Q[id] || Promise.resolve()).then(() => this.db.doc(`data/users/${this.uid}/${id}`).delete()).catch(() => { }); }
};
const total = g => scoreOf(g).L.uniq.length + (scoreOf(g).ph.length > 1 ? 1 : 0);
const got = g => g.done.length + (g.fin && scoreOf(g).ph.length > 1 ? 1 : 0);
const nextStep = g => { const u = scoreOf(g).L.uniq; const i = u.findIndex(x => !g.done.includes(x.u)); return i >= 0 ? i : scoreOf(g).ph.length > 1 ? 'all' : 0; };
const lastSong = () => songs.filter(g => got(g) < total(g)).sort((a, b) => (b.updated || 0) - (a.updated || 0))[0];
const titleOf = g => g.lib ? LIBMAP[g.lib].title : g.title, byOf = g => g.lib ? LIBMAP[g.lib].by : g.artist;
function contour(n) {
  const a = n.slice(0, 26), t0 = a[0].t, T = a[a.length - 1].t + a[a.length - 1].d - t0, lo = Math.min(...a.map(o => o.m)), hi = Math.max(...a.map(o => o.m)), k = 34 / Math.max(5, hi - lo);
  return `<svg class="ct" viewBox="0 0 104 44" aria-hidden="true">${a.map(o => `<rect x="${((o.t - t0) / T * 102 + 1).toFixed(1)}" y="${(37 - (o.m - lo) * k).toFixed(1)}" width="${Math.max(2, o.d / T * 102 - 1.4).toFixed(1)}" height="5" rx="2" fill="var(--deep)"/>`).join('')}</svg>`;
}

/* ================= écrans ================= */
const app = $('#app'); let leave = null, here = { n: 'home' };
function show(name, arg, dir) {
  if (leave) { try { leave(); } catch (e) { } leave = null; } clearInterval(talk); Piano.hush();
  const old = $$('.scr', app), el = document.createElement('section'); el.className = 'scr' + (dir ? (dir > 0 ? ' fr' : ' fl') : ''); here = { n: name, a: arg };
  app.appendChild(el); leave = SCREENS[name](el, arg) || null; old.forEach(o => setTimeout(() => o.remove(), dir && !still ? 270 : 0)); old.forEach(o => { o.style.pointerEvents = 'none'; o.setAttribute('inert', ''); });
  ls.set('alo-here', { n: name, a: arg, t: Date.now() });
}
const topbar = (t, r) => `<header class="top"><button class="ic" data-back aria-label="Retour">${IC.back}</button><h2>${esc(t)}</h2>${r || ''}</header>`;
const onBack = (el, f) => { $('[data-back]', el).onclick = f; };
const byId = id => songs.find(g => g.id === id);

const SCREENS = {
  /* ---------- accueil ---------- */
  home(el) {
    el.classList.add('home'); const cur = lastSong();
    el.innerHTML = `<div class="poster"><div class="in hd"><div><h1>À l'oreille</h1><div class="bub"></div></div>${IN_CLAUDE ? '<claude-share></claude-share>' : ''}</div><div class="stagecat">${mi('hello')}</div><div id="hk"></div></div>
    <div class="home2 in">${cur ? `<button class="btn pri wide" id="go">${IC.play}<span>Continuer « ${esc(titleOf(cur))} »</span></button>` : ''}
    <div class="manga"><button class="p1" id="lib"><svg viewBox="0 0 114 60" preserveAspectRatio="xMinYMin meet" aria-hidden="true"><g fill="#c22f55" stroke="#24121b" stroke-width="2.6"><rect x="10" y="-10" width="20" height="40" rx="6"/><rect x="36" y="14" width="20" height="26" rx="6"/><rect x="62" y="-10" width="20" height="34" rx="6"/></g></svg><b>Prêtes à jouer</b><span>${LIB.length} mélodies</span></button>
    <button class="p2" id="mine"><svg viewBox="88 0 110 60" preserveAspectRatio="xMaxYMin meet" aria-hidden="true"><g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M130 19v8M141 13v20M152 7v32M163 15v16M174 10v26M185 19v8"/></g></svg><b>Mes chansons</b><span>À importer ou à fredonner</span></button></div>
    <div class="links"><button id="bas">Les bases du piano</button><button id="set">Réglages</button></div>
    ${!IN_CLAUDE && !standalone() ? `<p class="note sm"><b>Installe-moi d'abord.</b> ${IOS ? "Ensuite, ouvre-moi toujours depuis mon icône : c'est là que tes chansons seront gardées." : "Menu du navigateur, puis « Installer l'application ». Je marcherai même sans internet."}${install ? ' <button class="btn s" id="inst" style="margin-top:8px">Installer</button>' : ''}</p>` : ''}</div>`;
    say(el, IOS && !IN_CLAUDE && !standalone() ? 'Installe-moi d’abord ! Dans Safari, touche Partager (parfois derrière les trois points), puis « Sur l’écran d’accueil ».' : cur ? pick(['Re ! On reprend là où tu en étais ?', 'Tes doigts se souviennent ? On continue !']) : songs.length ? 'On joue quoi aujourd’hui ?' : 'Touche mes touches, elles jouent ! Et ensuite, on choisit une chanson.', 'hello');
    keyboard($('#hk', el), 60, 60 + (innerWidth > 700 ? 23 : 16), { names: false, tap: () => { $('.mi', el).dataset.m = 'happy'; } });
    if (cur) $('#go', el).onclick = () => { Piano.ctx(); show('learn', { id: cur.id, step: nextStep(cur) }, 1); };
    const ib = $('#inst', el); if (ib) ib.onclick = async () => { try { install.prompt(); await install.userChoice; } catch (e) { } install = null; show('home'); };
    $('#lib', el).onclick = () => show('lib', null, 1); $('#mine', el).onclick = () => show('mine', null, 1); $('#bas', el).onclick = () => show('bases', 0, 1); $('#set', el).onclick = () => settings();
  },
  /* ---------- présentation ---------- */
  intro(el, i) {
    i = i || 0; const S = [
      { m: 'hello', t: "Coucou ! Moi, c'est Mi, comme la note. Je vais t'apprendre tes chansons, une petite phrase à la fois." },
      { m: 'idle', t: "Pour chaque phrase, trois temps. Tu verras, tu n'auras presque jamais à toucher l'écran.", h: `<ol class="how"><li><b>1</b><span><strong>Écoute.</strong> Je te joue la phrase, les touches s'allument.</span></li><li><b>2</b><span><strong>À toi.</strong> Chaque note t'attend jusqu'à ce que tu la joues sur ton piano.</span></li><li><b>3</b><span><strong>En rythme.</strong> Tu joues la mélodie, je fais la main gauche.</span></li></ol>` },
      { m: 'happy', t: "Tu n'as jamais touché un piano ? Les bases prennent cinq minutes. Sinon, on fonce !", h: `<button class="btn wide" id="ib">Voir les bases d'abord</button>` }], s = S[i], last = i === S.length - 1;
    el.innerHTML = `<div class="burst"><div class="in sl"><div class="bub mid" style="justify-self:center;max-width:460px"></div><div style="display:grid;justify-items:center">${mi(s.m, `style="height:${s.h ? 'clamp(130px,20vh,190px)' : 'clamp(220px,40vh,340px)'}"`)}</div>${s.h || ''}</div></div><div class="in" style="padding-top:12px"><div class="dots">${S.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div></div>
    <div class="in nav" style="border:0"><button class="btn" id="b" ${i ? '' : 'style="visibility:hidden"'}>Retour</button><button class="btn pri" id="n">${last ? 'Choisir une chanson' : 'Suivant'}</button></div>`;
    say(el, s.t, s.m); $('#b', el).onclick = () => show('intro', i - 1, -1);
    const seen = () => ls.set('alo-seen', 1); $('#n', el).onclick = () => { if (last) { seen(); show('home', null, 1); } else show('intro', i + 1, 1); }; const ib = $('#ib', el); if (ib) ib.onclick = () => { seen(); show('bases', 0, 1); };
  },
  /* ---------- mélodies prêtes ---------- */
  lib(el) {
    const dec = new Date().getMonth() === 11, G = [['Facile', x => !x.noel && x.lvl === 1], ['Moyen', x => !x.noel && x.lvl === 2], ['Costaud', x => !x.noel && x.lvl === 3]]; G.splice(dec ? 0 : 3, 0, ['Pour Noël', x => x.noel]);
    el.innerHTML = topbar('Prêtes à jouer') + `<div class="in body" style="gap:0">${G.map(([t, f]) => `<h3 class="lv">${t}</h3><div class="list">${LIB.filter(f).map(x => { const g = songs.find(q => q.lib === x.id), k = g ? got(g) : 0, T = g ? total(g) : 0; return `<button class="item" data-id="${x.id}">${contour(x.s.n)}<span><b>${esc(x.title)}</b><em>${esc(x.by)}</em></span><span class="st">${k ? (k >= T ? 'Apprise' : `${k}/${T}`) : ''}</span></button>`; }).join('')}</div>`).join('')}</div>`;
    onBack(el, () => show('home', null, -1));
    $$('.item', el).forEach(b => { b.onclick = () => { let g = songs.find(q => q.lib === b.dataset.id); show('song', g ? g.id : 'lib:' + b.dataset.id, 1); }; });
  },
  /* ---------- mes chansons ---------- */
  mine(el) {
    const L = songs.filter(g => !g.lib).sort((a, b) => (b.updated || 0) - (a.updated || 0));
    el.innerHTML = topbar('Mes chansons') + `<div class="in body">${guide()}<div style="display:grid;gap:10px"><label class="btn pri wide">Importer un fichier MIDI<input type="file" class="vh" id="mf"></label><button class="btn wide" id="hum">Fredonner ou jouer un air</button></div>
    ${L.length ? `<div class="list">${L.map(g => { const k = got(g), T = total(g); return `<button class="item" data-id="${esc(g.id)}">${contour(scoreOf(g).n)}<span><b>${esc(g.title)}</b><em>${esc(g.artist || (g.src === 'midi' ? 'Fichier MIDI' : 'Trouvée à l’oreille'))}</em></span><span class="st">${k >= T ? 'Apprise' : `${k}/${T}`}</span></button>`; }).join('')}</div>` : ''}
    <details class="note sm"><summary style="font-weight:700;cursor:pointer;min-height:32px">Où trouver un fichier MIDI ?</summary><p style="margin-top:6px">Sur musescore.com, ouvre la partition de ta chanson, puis Télécharger et MIDI. Pour la plupart des chansons connues, le site demande un compte Pro. Choisis une version « easy piano » : la mélodie sera plus nette. Je garde la main droite pour toi et je joue tout le reste.</p></details></div>`;
    say(el, L.length ? 'Tes chansons à toi. On en ajoute une ?' : 'Donne-moi le fichier MIDI de ta chanson, ou fredonne-la : je trouve les notes.', 'idle'); onBack(el, () => show('home', null, -1));
    $$('.item', el).forEach(b => { b.onclick = () => show('song', b.dataset.id, 1); }); $('#hum', el).onclick = () => show('hum', null, 1);
    $('#mf', el).onchange = async e => {
      const f = e.target.files[0]; e.target.value = ''; if (!f) return; let r = null; try { r = Core.midiSong(await f.arrayBuffer(), f.name); } catch (x) { }
      if (!r) { say(el, "Aïe, je n'arrive pas à lire ce fichier. Il doit se terminer par .mid ou .midi.", 'sad'); return; }
      const g = { v: 2, id: uid(), title: r.title, artist: '', src: 'midi', sc: pack(r.score), done: [], created: Date.now() }; songs.push(g); Store.save(g); show('song', g.id, 1);
    };
  },
  /* ---------- la chanson, dessinée ---------- */
  song(el, id) {
    let g = byId(id), lib = null; if (!g) { lib = String(id).startsWith('lib:') && LIBMAP[id.slice(4)]; if (!lib) { show('home'); return; } g = { v: 2, id, lib: lib.id, done: [] }; } else if (g.lib) lib = LIBMAP[g.lib];
    const keep = () => { if (!byId(g.id)) { g.id = uid(); g.created = Date.now(); songs.push(g); } Store.save(g); };
    const s = scoreOf(g), U = s.L.uniq, nx = nextStep(g), k = got(g), T = total(g), sh = Core.easyShift(lib ? lib.s : { key: s.key, n: Core.transpose(s, -(g.tr || 0)).n });
    const easy0 = g.tr ? g.tr : 0, canEasy = g.tr || sh; let P = null;
    el.innerHTML = topbar(lib ? 'Prêtes à jouer' : 'Mes chansons', lib ? '' : `<button class="ic" id="ed" aria-label="Renommer ou supprimer">${IC.gear}</button>`) + `<div class="in" style="padding-bottom:14px"><h1 class="big">${esc(titleOf(g))}</h1><p class="mut">${esc([byOf(g), s.key && 'en ' + keyName(s.key)].filter(Boolean).join(', '))}</p></div>
    <div class="roll" id="roll"></div><div class="in body" style="padding-top:14px">
    <div class="key"><span><i style="background:#2fb8a7"></i>Apprise</span><span><i style="background:#f28b9c"></i>La prochaine</span><span><i style="background:#7a5167"></i>À venir</span></div>
    <p>${lib ? esc(lib.tip) + ' ' : ''}${U.length < s.ph.length ? `Elle a ${s.ph.length} phrases, mais beaucoup se répètent : tu n'en apprends que ${U.length}.` : `Elle a ${plural(U.length, 'phrase')} à apprendre.`} Touche une phrase pour commencer par celle-là.</p>
    <div class="row"><button class="btn s" id="pl">${IC.play}Écouter</button>${canEasy ? `<button class="btn s" id="ez" aria-pressed="${!!g.tr}">${g.tr ? 'Remettre dans le ton d’origine' : 'Moins de touches noires'}</button>` : ''}</div></div>
    <div class="cta"><div class="in"><button class="btn pri wide" id="go">${k >= T ? 'La rejouer en entier' : nx === 'all' ? 'Tout enchaîner' : k ? `Continuer : phrase ${nx + 1} sur ${U.length}` : 'Commencer'}</button></div></div>`;
    /* dessin de la mélodie, phrase par phrase */
    const W = el.clientWidth || innerWidth, H = Math.max(160, Math.min(320, innerHeight * .33)), lo = Math.min(...s.n.map(o => o.m)) - 1, hi = Math.max(...s.n.map(o => o.m)) + 1, px = Math.max((W - 32) / s.end, Math.min(26, 18 * Math.max(1, .5 / Core.median(s.n.map(o => o.d))))), X = t => 16 + t * px, rh = (H - 44) / (hi - lo), Y = m => H - 16 - (m - lo) * rh;
    const R = $('#roll', el); R.innerHTML = `<svg width="${Math.ceil(s.end * px + 32)}" height="${H}">${s.L.list.map(p => { const a = s.n[p.a].t, z = p.b < s.n.length ? s.n[p.b].t : s.end, st = g.done.includes(p.u) ? '#2fb8a7' : p.u === nx ? '#f28b9c' : '#7a5167'; return `<g class="ph" data-u="${p.u}" role="button" tabindex="0" aria-label="Phrase ${p.u + 1}"><rect x="${X(a) - 3}" y="0" width="${Math.max(6, (z - a) * px - 2)}" height="${H}" fill="${p.i % 2 ? '#28141f' : '#1d0e17'}"/><text x="${X(a) + 3}" y="17" fill="${st === '#7a5167' ? '#b99aa8' : st}" font-size="14" font-weight="700" font-family="Figtree,sans-serif">${p.u + 1}</text>${s.n.slice(p.a, p.b).map((o, j) => `<rect data-i="${p.a + j}" x="${X(o.t)}" y="${Y(o.m) - Math.max(6, rh) / 2}" width="${Math.max(4, o.d * px - 2)}" height="${Math.max(6, Math.min(14, rh))}" rx="3.5" fill="${st}"/>`).join('')}</g>`; }).join('')}<line id="cur" y1="0" y2="${H}" stroke="#fff" stroke-width="3" x1="-9" x2="-9"/></svg>`;
    const goto = u => { const f = s.L.uniq[u]; if (f) R.scrollLeft = X(s.n[f.a].t) - 40; }; if (nx !== 'all') goto(nx);
    const start = u => { keep(); Piano.ctx(); show('learn', { id: g.id, step: u }, 1); };
    $$('.ph', R).forEach(p => { p.onclick = () => start(+p.dataset.u); p.onkeydown = e => { if (e.key === 'Enter') start(+p.dataset.u); }; });
    $('#go', el).onclick = () => start(nx); let raf = 0;
    const pl = $('#pl', el), halt = () => { cancelAnimationFrame(raf); if (P) { P.stop(); P = null; } pl.innerHTML = IC.play + 'Écouter'; $('#cur', R).setAttribute('x1', -9); $('#cur', R).setAttribute('x2', -9); };
    pl.onclick = () => { if (P) return halt(); P = new Player([...melEv(s.n, .95), ...s.acc], s.bpm, { from: 0, to: s.end + 1, end: halt }); Piano.ctx(); const wait = Object.keys(Piano.buf).length ? 0 : 500; pl.innerHTML = IC.stop + 'Arrêter'; setTimeout(() => { if (!P) return; P.play(); const f = () => { if (!P) return; const x = X(P.now()); $('#cur', R).setAttribute('x1', x); $('#cur', R).setAttribute('x2', x); if (x > R.scrollLeft + W * .7) R.scrollLeft = x - W * .25; raf = requestAnimationFrame(f); }; f(); }, wait); };
    const ez = $('#ez', el); if (ez) ez.onclick = () => { g.tr = g.tr ? 0 : sh; keep(); show('song', g.id); };
    const ed = $('#ed', el); if (ed) ed.onclick = () => editSong(g);
    onBack(el, () => show(lib ? 'lib' : 'mine', null, -1)); return halt;
  },
  /* ---------- apprendre ---------- */
  learn(el, a) { return learn(el, a); },
  /* ---------- fredonner ---------- */
  hum(el, a) { return hum(el, a); },
  /* ---------- les bases ---------- */
  bases(el, i) { return bases(el, i || 0); }
};

/* ================= apprendre : écoute, à toi, en rythme ================= */
const PH = ['Écoute', 'À toi', 'En rythme'], SPEED = [.6, .8, 1], SPN = ['Lente', 'Moyenne', 'Normale'];
function learn(el, arg) {
  const g = byId(arg.id); if (!g) { show('home'); return; }
  const s = scoreOf(g), U = s.L.uniq, all = arg.step === 'all', u = all ? null : U[arg.step] || U[0], whole = all || s.ph.length === 1;
  el.classList.add('learn'); el.style.background = 'var(--night)';
  el.innerHTML = `<header class="top"><button class="ic" data-back aria-label="Quitter">${IC.x}</button><div class="pp">${PH.map(p => `<span>${p}</span>`).join('')}</div><button class="ic" id="opt" aria-label="Options">${IC.gear}</button></header>
  <div class="stage"><canvas></canvas><div class="cap" role="status"><b></b><small></small></div></div>
  <div class="bot"><button class="btn" id="prev">Retour</button><button class="btn pri" id="next">Suivant</button></div>`;
  const cv = $('canvas', el), cx = cv.getContext('2d'), capB = $('.cap b', el), capS = $('.cap small', el);
  const cap = (b, t) => { capB.textContent = b || ''; capS.textContent = t || ''; };
  /* notes jouées : la phrase seule pour écouter et apprendre ; avec la précédente pour le rythme */
  const own = all ? [0, s.n.length] : [u.a, u.b]; let from = own[0];
  if (!all) { const p = s.L.list.find(x => x.a === u.a), q = p && s.L.list[p.i - 1]; if (q && g.done.includes(q.u) && u.b - q.a < 26) from = q.a; }
  let phase = all ? 1 : 0, N = [], P = null, F = null, t = 0, raf = 0, last = 0, fx = [], heard = [], wrong = null, errs = 0, pass = 0, cam = null, L = null, un = [], timers = [], paused = false, gone = false, over = false, vt = 0;
  const later = (f, ms) => { const k = setTimeout(() => { if (!gone) f(); }, ms); timers.push(k); };
  const slice = (a, b) => s.n.slice(a, b).map((o, i) => ({ ...o, f: s.f[a + i], nw: a + i >= own[0], hit: false, err: false }));
  const useMic = () => prefs.mic && Mic.on;

  /* ---- écoute du piano ---- */
  un.push(Mic.sub(ev => {
    if (over || paused) return;
    if (phase === 1 && F) F.hear(ev);
    else if (phase === 2) { const n = N.find(o => !o.hit && pc(o.m) === pc(ev.m) && Math.abs(o.t - t) < .7); if (n) { n.hit = true; burst(n.m); Mic.ear.take(n.m); aimRhythm(); } }
  }));
  const played = m => { if (over) return; if (phase === 1 && F) F.key(m); else if (phase === 2) { const n = N.find(o => !o.hit && pc(o.m) === pc(m) && Math.abs(o.t - t) < .7); if (n) { n.hit = true; burst(n.m); } } heard.push({ m, t0: performance.now() }); };
  un.push(Midi.sub(played));
  function aimRhythm() { if (!Mic.on) return; const o = N.filter(x => !x.hit && x.t > t - .5 && x.t < t + .7).slice(0, 2).map(x => x.m); Mic.ear.expect([...new Set(o)]); }
  const burst = m => { const c = still ? 0 : 12; fx.push({ m, t0: performance.now(), p: Array.from({ length: c }, () => [Math.random() * 2 - 1, -Math.random() * 1.5 - .3, 3 + Math.random() * 4]) }); };

  /* ---- les trois temps ---- */
  function enter(p) {
    phase = p; pass = 0; errs = 0; wrong = null; F = null; paused = false; if (P) { P.stop(); P = null; } timers.forEach(clearTimeout); timers = [];
    $$('.pp span', el).forEach((x, i) => { x.className = i === p ? 'on' : i < p && !(all && !i) ? 'ok' : ''; });
    if (p === 0) listen(); else if (p === 1) yours(); else rhythm();
  }
  function listen() {
    N = slice(...own); const T0 = N[0].t, end = N[N.length - 1].t + N[N.length - 1].d; t = T0 - 1.6; cam = null;
    cap('Écoute', `Pose ${FING[N[0].f]} sur ${nn(N[0].m)}`); Mic.hold(1e6);
    const ev = [...melEv(N, 1), ...(prefs.acc ? s.acc.filter(o => o.t >= T0 - .01 && o.t < end - .01).map(o => ({ ...o, v: o.v * .6 })) : [])];
    P = new Player(ev, s.bpm * SPEED[prefs.speed], { from: T0 - 1.6, to: end + .5, end: () => { P = null; enter(1); } }); const w = Object.keys(Piano.buf).length > 5 ? 0 : 700; Piano.ctx(); later(() => P && P.play(), w);
  }
  function yours() {
    N = slice(...own); t = N[0].t - .9; Mic.deaf = 0; Mic.hold(350); $('#next', el).textContent = 'Suivant';
    F = new Core.Follower(Mic.on ? Mic.ear : null, N, {
      ok(i, m) {
        const n = N[i]; n.hit = true; burst(n.m); wrong = null; if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { }
        if (i + 1 < N.length) prompt(); else done();
      },
      bad(m, i) { const n = N[i]; if (!n.err) { n.err = true; errs++; } wrong = { m, t0: performance.now() }; const d = near(n.m, m); cap(`${nn(m)}… presque`, `${nn(n.m)} est ${Math.abs(d) <= 2 ? 'juste ' : 'plus '}à ${d > 0 ? 'droite' : 'gauche'}`); if (navigator.vibrate) try { navigator.vibrate([20, 40, 20]); } catch (e) { } }
    }); prompt();
  }
  const near = (a, b) => { let d = (pc(a) - pc(b) + 12) % 12; return d > 6 ? d - 12 : d; };
  function prompt() { const n = N[F.i]; if (!n) return; cap(`Joue ${nn(n.m)}`, useMic() || Midi.names.length ? (prefs.fing ? 'avec ' + FING[n.f] : '') : (prefs.fing ? `avec ${FING[n.f]}, puis touche l'écran` : "puis touche l'écran")); }
  function done() {
    pass++; const good = errs === 0, soft = errs <= Math.max(1, N.length / 6); F = null;
    if (good || (soft && pass > 1) || pass > 2) { cap(good ? 'Sans faute !' : 'Tu y es !', 'Maintenant, en rythme'); later(() => all ? enter(2) : enter(2), 1300); }
    else { cap('Bien !', errs === 1 ? 'Une seule hésitation. On la refait.' : 'On la refait une fois.'); later(() => { errs = 0; yours(); }, 1500); }
  }
  function rhythm() {
    N = slice(all ? 0 : from, own[1]); const T0 = N[0].t, end = N[N.length - 1].t + N[N.length - 1].d, cnt = s.bar < 3 ? 4 : s.bar; t = T0 - cnt - .3; cam = null; Mic.deaf = 0; Mic.hold(400);
    const ev = [...melEv(N, .42), ...s.acc.filter(o => o.t >= T0 - .01 && o.t < end - .01)]; for (let i = 0; i < cnt; i++) ev.push({ t: T0 - cnt + i, tick: 1, hi: !i });
    cap('Prête ?', from < own[0] ? 'Avec la phrase d’avant' : 'Je fais la main gauche');
    P = new Player(ev, s.bpm * SPEED[prefs.speed], { from: T0 - cnt - .3, to: end + .6, mute: e => e.mel ? !prefs.mel : !prefs.acc, end: () => { P = null; finish(); } }); P.T0 = T0; P.cnt = cnt; const w = Object.keys(Piano.buf).length > 5 ? 0 : 700; later(() => P && P.play(), w);
  }

  /* ---- phrase terminée ---- */
  function finish() {
    over = true; Mic.hold(1e6); if (all) g.fin = true; else if (!g.done.includes(u.u)) g.done.push(u.u); if (s.ph.length === 1) g.fin = true; Store.save(g);
    const nx = nextStep(g), k = got(g), T = total(g), end = k >= T; cancelAnimationFrame(raf); raf = 0;
    const d = document.createElement('div'); d.className = 'fin';
    d.innerHTML = `<div class="msg"><h2>${end ? 'Bravo !' : `${g.done.length} sur ${U.length}`}</h2><div class="bub mid"></div></div>${mi('wow')}<div class="acts"><button class="btn" id="re">Refaire</button><button class="btn pri" id="nx">${end ? '' : '<u></u>'}<span style="position:relative">${end ? 'Terminer' : nx === 'all' ? 'Tout enchaîner' : 'Phrase suivante'}</span></button></div>`;
    el.appendChild(d); say(d, end ? `Tu sais jouer « ${titleOf(g)} » ! Je suis trop fière de toi.` : nx === 'all' ? 'Tu connais toutes les phrases ! Il ne reste plus qu’à les enchaîner.' : pick(['Celle-là, elle est dans tes doigts !', 'Super ! La suite arrive toute seule, garde tes mains sur le piano.', 'Tu avances vite ! On enchaîne ?']), 'wow');
    const go = () => { if (gone) return; if (end) show('song', g.id, 1); else show('learn', { id: g.id, step: nx }, 1); }; $('#nx', d).onclick = go; $('#re', d).onclick = () => show('learn', arg); if (!end) later(go, 7000); $('#nx', d).focus({ preventScroll: true });
  }

  /* ---- dessin ---- */
  const wi = m => { const k = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6][pc(m)]; return Math.floor(m / 12) * 7 + k; };   /* rang de la touche blanche (ou de celle à droite d'une noire) */
  function size() {
    const d = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; cv.width = W * d; cv.height = H * d; cx.setTransform(d, 0, 0, d, 0, 0);
    const max = Math.max(9, Math.floor(W / 33)), src = all || phase === 2 ? s.n.slice(all ? 0 : from, own[1]) : s.n.slice(...own), lo = wi(Math.min(...src.map(o => o.m))) - 1, hi = wi(Math.max(...src.map(o => o.m))) + 1, need = hi - lo + 1, show = Math.min(max, Math.max(need, Math.min(max, Math.round(W / 46)), 8));
    const ww = W / show, kh = Math.max(120, Math.min(H * .32, ww * 4.7, 210)); L = { W, H: H - kh, kh, ww, show, lo: lo - (show - need > 0 ? Math.floor((show - need) / 2) : 0), hi, pan: need > show, ppb: 0 };
    const md = Core.median(src.map(o => o.d)); L.ppb = Math.max(L.H / 9, Math.min(L.H / 3, 62 / md));
  }
  const X = m => (wi(m) - cam - (isBlack(m) ? .31 : 0)) * L.ww, Wd = m => isBlack(m) ? L.ww * .62 : L.ww;
  const rr = (x, y, w, h, r) => { cx.beginPath(); if (cx.roundRect) cx.roundRect(x, y, w, h, r); else cx.rect(x, y, w, h); };
  function draw(now) {
    const { W, H, kh, ww, ppb } = L, lit = {}, exp = phase === 1 && F ? N[F.i] : null;
    cx.fillStyle = '#1d0e17'; cx.fillRect(0, 0, W, H + kh);
    for (let i = 0; i <= L.show + 1; i++) { const k = Math.floor(cam) + i, x = (k - cam) * ww, p = ((k % 7) + 7) % 7; if (p === 0 || p === 3) { cx.fillStyle = p ? '#2d1723' : '#472636'; cx.fillRect(x, 0, 2, H); } }
    if (phase === 2) for (let b = Math.ceil((t - s.pick) / s.bar) * s.bar + s.pick; b < t + H / ppb; b += s.bar) { cx.fillStyle = '#3a1f2e'; cx.fillRect(0, H - (b - t) * ppb, W, 2); }
    N.forEach(n => {
      const y1 = H - (n.t - t) * ppb, h = Math.max(12, n.d * ppb - 4), y0 = y1 - h; if (y1 < 0 || y0 > H) return; const act = n === exp || (phase !== 1 && t >= n.t && t < n.t + n.d); if (act) lit[n.m] = n.hit ? 'ok' : 'on';
      const bl = isBlack(n.m), x = X(n.m) + (bl ? 0 : 3), w = Wd(n.m) - (bl ? 0 : 6), z = Math.min(y1, H);
      cx.fillStyle = n.hit ? '#2fb8a7' : !n.nw ? '#8d5b72' : bl ? '#d9607a' : '#f28b9c'; rr(x, y0, w, z - y0, Math.min(10, w / 3)); cx.fill(); if (n === exp) { cx.strokeStyle = '#fff'; cx.lineWidth = 3.5; cx.stroke(); }
      const room = z - Math.max(0, y0); cx.textAlign = 'center'; cx.fillStyle = '#24121b';
      if (room > 21) { cx.font = `800 ${Math.min(17, w * .43 + 2)}px Figtree,sans-serif`; cx.textBaseline = 'alphabetic'; cx.fillText(nn(n.m), x + w / 2, z - 7); }
      if (prefs.fing && n.f && room > 44 && w > 19) { cx.beginPath(); cx.arc(x + w / 2, z - 33, 9.5, 0, 7); cx.fill(); cx.fillStyle = '#fff'; cx.font = '800 13px Figtree,sans-serif'; cx.textBaseline = 'middle'; cx.fillText(n.f, x + w / 2, z - 32.5); }
    });
    if (capB.textContent) { const q = cx.createLinearGradient(0, 0, 0, 104); q.addColorStop(0, '#1d0e17'); q.addColorStop(.72, '#1d0e17ee'); q.addColorStop(1, '#1d0e1700'); cx.fillStyle = q; cx.fillRect(0, 0, W, 104); }
    heard = heard.filter(h => now - h.t0 < 260); heard.forEach(h => { if (!lit[h.m]) lit[h.m] = 'pr'; }); fx = fx.filter(f => now - f.t0 < 620); fx.forEach(f => { if (now - f.t0 < 340) lit[f.m] = 'ok'; });
    let bad = null; if (wrong && exp) { let m = wrong.m; const lo = 12 * Math.floor((exp.m - 6) / 12); while (m < exp.m - 7) m += 12; while (m > exp.m + 7) m -= 12; bad = m; if (now - wrong.t0 < 1500) lit[m] = 'no'; else bad = null; }
    /* clavier */
    const C = { on: ['#f28b9c', '#e2566f'], ok: ['#5fd0c1', '#2fb8a7'], no: ['#c7b6d9', '#8a74a6'], pr: ['#f2d3d8', '#7a2d47'] }; cx.fillStyle = '#0f060b'; cx.fillRect(0, H, W, kh); cx.fillStyle = '#c22f55'; cx.fillRect(0, H, W, 4);
    const a = Math.floor(cam), blk = [];
    for (let i = 0; i <= L.show + 1; i++) {
      const k = a + i, m = Math.floor(k / 7) * 12 + [0, 2, 4, 5, 7, 9, 11][((k % 7) + 7) % 7], x = (k - cam) * ww, c = lit[m]; cx.fillStyle = c ? C[c][0] : '#fff6f3'; rr(x + 1, H + 4, ww - 2, kh - 10, [0, 0, 8, 8]); cx.fill(); if (!c) { cx.fillStyle = '#ecd9d6'; rr(x + 1, H + kh - 16, ww - 2, 10, [0, 0, 8, 8]); cx.fill(); }
      cx.fillStyle = c ? '#24121b' : '#8a6f7b'; cx.font = `${c ? 800 : 700} ${Math.min(16, ww * .38)}px Figtree,sans-serif`; cx.textAlign = 'center'; cx.textBaseline = 'alphabetic'; cx.fillText(nn(m), x + ww / 2, H + kh - 21); if (m === 60) { cx.beginPath(); cx.arc(x + ww / 2, H + kh - 45, 4, 0, 7); cx.fillStyle = '#c22f55'; cx.fill(); }
      if (isBlack(m - 1)) blk.push(m - 1); if (isBlack(m + 1) && i === L.show + 1) blk.push(m + 1);
    }
    blk.forEach(m => { const x = X(m), c = lit[m]; cx.fillStyle = '#0f060b'; rr(x, H + 4, ww * .62, kh * .58, [0, 0, 6, 6]); cx.fill(); cx.fillStyle = c ? C[c][1] : '#3a2230'; rr(x + 2.5, H + 4, ww * .62 - 5, kh * .58 - 7, [0, 0, 4, 4]); cx.fill(); });
    if (exp && prefs.fing && exp.f) { const x = X(exp.m) + Wd(exp.m) / 2, y = H + (isBlack(exp.m) ? kh * .4 : kh * .62) - 8; cx.beginPath(); cx.arc(x, y, 14, 0, 7); cx.fillStyle = '#24121b'; cx.fill(); cx.fillStyle = '#fff'; cx.font = '800 17px Figtree,sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(exp.f, x, y + .5); }
    /* flèche de la touche jouée vers la bonne */
    if (bad != null) { const x1 = Math.max(12, Math.min(W - 12, X(bad) + Wd(bad) / 2)), x2 = X(exp.m) + Wd(exp.m) / 2, y = H - 8, k = Math.sign(x2 - x1) || 1, up = y - Math.min(70, 26 + Math.abs(x2 - x1) * .4); cx.lineCap = 'round'; for (const [c, w] of [['#1d0e17', 12], ['#fff', 5.5]]) { cx.strokeStyle = c; cx.lineWidth = w; cx.beginPath(); cx.moveTo(x1, y); cx.quadraticCurveTo((x1 + x2) / 2, up, x2, y); cx.moveTo(x2 - k * 13, y - 6); cx.lineTo(x2, y); cx.lineTo(x2 + k * 1, y - 15); cx.stroke(); } }
    fx.forEach(f => { const q = (now - f.t0) / 620, x = X(f.m) + Wd(f.m) / 2; cx.globalAlpha = 1 - q; cx.strokeStyle = '#8fe8dc'; cx.lineWidth = 5 * (1 - q); cx.beginPath(); cx.arc(x, H - 4, 12 + q * 46, Math.PI, 0); cx.stroke(); cx.fillStyle = '#d9f5f1'; f.p.forEach(p => { cx.beginPath(); cx.arc(x + p[0] * 70 * q, H + p[1] * 90 * q + 90 * q * q, p[2] * (1 - q * .6), 0, 7); cx.fill(); }); cx.globalAlpha = 1; });
    if (paused) { cx.fillStyle = '#1d0e17b0'; cx.fillRect(0, 0, W, H); }
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (!L) size(); if (!L) { raf = requestAnimationFrame(frame); return; }
    if (phase === 1) { const n = F ? N[F.i] : N[N.length - 1], to = F && n ? n.t : n.t + n.d; t += (to - t) * Math.min(1, dt * 9); }
    else if (P) { t = P.now(); if (phase === 2 && P.run) { const b = Math.floor(t - (P.T0 - P.cnt) + .02); if (t < P.T0 - .02) { if (b >= 0) cap(String(b + 1), ''); } else if (capB.textContent.length < 2 || capB.textContent === String(P.cnt)) cap('', ''); if (now - vt > 90) { vt = now; aimRhythm(); } } }
    /* la caméra suit les notes quand la mélodie est plus large que l'écran */
    let to = L.lo; if (L.pan) { const v = N.filter(o => o.t > t - .6 && o.t < t + 5); if (v.length) { const a = wi(Math.min(...v.map(o => o.m))), z = wi(Math.max(...v.map(o => o.m))); to = Math.max(L.lo, Math.min(L.hi + 1 - L.show, (a + z + 1) / 2 - L.show / 2)); } } cam = cam == null ? to : cam + (to - cam) * Math.min(1, dt * 4);
    draw(now); cv.dataset.p = phase; cv.dataset.i = F ? F.i : -1; raf = requestAnimationFrame(frame);
  }
  const ro = new ResizeObserver(() => { L = null; }); ro.observe(cv);

  cv.addEventListener('pointerdown', e => {
    if (!L || over) return; const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (y > L.H) { const k = cam + x / L.ww; let m = null; const w = Math.floor(k), wm = Math.floor(w / 7) * 12 + [0, 2, 4, 5, 7, 9, 11][((w % 7) + 7) % 7], fr = k - w; m = wm; if (y < L.H + L.kh * .6) { if (fr < .31 && isBlack(wm - 1)) m = wm - 1; if (fr > .69 && isBlack(wm + 1)) m = wm + 1; } Mic.hold(700); Piano.play(m, { d: 1.2 }); played(m); return; }
    if (phase === 1) { const n = F && N[F.i]; if (!n) return; if (useMic()) { Mic.hold(1100); Piano.play(n.m, { d: .8 }); } else F.key(n.m); return; }
    if (P) { if (P.run) { P.pause(); paused = true; cap('Pause', 'Touche l’écran pour reprendre'); } else { paused = false; cap('', ''); P.play(); } }
  });
  $('#next', el).onclick = () => { if (phase < 2) enter(phase + 1); else { if (P) { P.stop(); P = null; } finish(); } };
  $('#prev', el).onclick = () => { if (phase > (all ? 1 : 0)) enter(phase - 1); else show('song', g.id, -1); };
  onBack(el, () => show('song', g.id, -1)); $('#opt', el).onclick = () => { const was = P && P.run; if (was) { P.pause(); paused = true; } options(() => { L = null; if (P) { const pos = P.now(); if (phase === 0) enter(0); else if (phase === 2) enter(2); } else if (phase === 1 && F) { F.ear = Mic.on ? Mic.ear : null; F.aim(); prompt(); } paused = false; }); };

  const back = async () => { if (document.hidden || gone) return; Wake.on(); if (prefs.mic && !Mic.on && !Mic.no && await Mic.start() && F) { F.ear = Mic.ear; F.aim(); } };
  document.addEventListener('visibilitychange', back); un.push(() => document.removeEventListener('visibilitychange', back)); Wake.on();
  raf = requestAnimationFrame(frame);
  (async () => {
    if (prefs.mic == null) { const r = await askMic(el); if (gone) return; prefs.mic = r; savePrefs(); }
    if (prefs.mic && !Mic.on && !Mic.no) { const ok = await Mic.start(); if (gone) { Mic.stop(); return; } if (!ok) toast(Mic.why()); }
    if (!gone) enter(all ? 1 : 0);
  })();
  return () => { gone = true; cancelAnimationFrame(raf); ro.disconnect(); timers.forEach(clearTimeout); if (P) P.stop(); un.forEach(f => f()); Mic.deaf = 0; if (Mic.on) { Mic.ear.expect([]); } setTimeout(() => { if (here.n !== 'learn') { Mic.stop(); Wake.off(); } }, 60); };
}
/* première fois : proposer d'écouter le piano */
function askMic(el) {
  return new Promise(ok => {
    if (!Mic.can()) { ok(false); return; } const d = document.createElement('div'); d.className = 'fin';
    d.innerHTML = `<div class="msg"><h2>Je t'écoute ?</h2><div class="bub mid"></div></div>${mi('happy')}<div class="acts" style="grid-template-columns:minmax(0,1fr)"><button class="btn pri" id="y">Oui, écoute mon piano</button><button class="btn" id="n">Sans micro</button></div>`; el.appendChild(d);
    say(d, "Pose le téléphone près des haut-parleurs du piano, sans casque branché. J'avance toute seule quand tu joues la bonne note. Rien n'est enregistré.", 'happy'); const end = v => { d.remove(); ok(v); }; $('#y', d).onclick = () => { Piano.ctx(); end(true); }; $('#n', d).onclick = () => { Piano.ctx(); end(false); };
  });
}

/* ================= fredonner ================= */
function hum(el, a) {
  const g = a && a.id ? byId(a.id) : null; let s = g ? { ...scoreOf({ ...g, tr: 0 }) } : null, sel = -1, undo = [], P = null, rec = false, un = null, raf = 0, live = [], gone = false, edit = false;
  const save0 = () => undo.push(JSON.stringify(s ? packN(s.n) : [])), redo = n => { s = n.length ? Core.finish({ bar: 4, pick: 0, bpm: s ? s.bpm : 96, n }) : null; };
  function ui() {
    if (P) { P.stop(); P = null; }
    el.innerHTML = topbar(g ? g.title : 'Un nouvel air') + `<div class="in body">${guide()}${s ? `<div class="roll" id="rl" style="border-radius:16px"></div>` : `<canvas class="live" id="lv" ${rec ? '' : 'hidden'}></canvas>`}
    ${s && !rec ? `<div class="tools"><button class="btn s" id="pl">Écouter</button><button class="btn s" id="ed" aria-pressed="${edit}">${edit ? 'Terminé' : 'Corriger'}</button><button class="btn s" id="ud" ${undo.length ? '' : 'disabled'}>Annuler</button><button class="btn s" id="mo">+ Suite</button></div>
    ${edit ? `<div class="tools" style="grid-template-columns:repeat(3,minmax(0,1fr))"><button class="btn s" id="dn">Plus grave</button><button class="btn s" id="up">Plus aigu</button><button class="btn s" id="rm">Supprimer</button></div><div id="ek"></div>` : `<div class="opt" style="display:grid;grid-template-columns:minmax(0,1fr);border:0"><label for="ti" style="font-weight:700">Titre de la chanson</label><input type="text" id="ti" maxlength="80" value="${esc(g ? g.title : draft)}" placeholder="Ma chanson"></div><button class="btn pri wide" id="ok">Apprendre cette chanson</button>`}` : `<button class="rec ${rec ? 'go' : ''}" id="rc">${rec ? 'Stop' : 'Je t’écoute'}</button>${rec ? '' : '<label class="btn s" style="justify-self:center">Choisir un enregistrement<input type="file" class="vh" id="fi"></label>'}`}</div>`;
    onBack(el, () => show(g ? 'song' : 'mine', g ? g.id : null, -1));
    if (s) drawRoll(); else say(el, rec ? 'Je t’écoute… Une note après l’autre, sans te presser.' : 'Fredonne sur « la la la », ou joue ton air au piano. Lentement, une note après l’autre.', rec ? 'happy' : 'idle');
    if (s && !rec) say(el, edit ? (sel >= 0 ? `Tu as choisi ${nn(s.n[sel].m)}. Change-la, ou touche le clavier pour ajouter une note après.` : 'Touche la note qui sonne faux.') : `J'ai trouvé ${plural(s.n.length, 'note')}. Écoute : c'est bien ton air ?`, 'happy');
    const on = (q, f) => { const b = $(q, el); if (b) b.onclick = f; };
    on('#rc', () => rec ? stop() : start()); on('#mo', () => { more = s.n; s = null; ui(); start(); });
    on('#pl', () => { if (P) { P.stop(); P = null; $('#pl', el).textContent = 'Écouter'; return; } $('#pl', el).textContent = 'Arrêter'; P = new Player([...melEv(s.n, 1), ...s.acc.map(o => ({ ...o, v: .22 }))], s.bpm, { from: 0, to: s.end + .5, end: () => { P = null; const b = $('#pl', el); if (b) b.textContent = 'Écouter'; } }); P.play(); });
    on('#ed', () => { edit = !edit; sel = -1; ui(); }); on('#ud', () => { redo(openN(JSON.parse(undo.pop()))); sel = -1; ui(); });
    const shift = d => { if (sel < 0) return toast('Touche d’abord une note.'); save0(); const n = s.n.map(o => ({ ...o })); n[sel].m += d; Piano.play(n[sel].m); redo(n); ui(); };
    on('#up', () => shift(1)); on('#dn', () => shift(-1)); on('#rm', () => { if (sel < 0) return toast('Touche d’abord une note.'); save0(); const n = s.n.filter((_, i) => i !== sel); sel = -1; redo(n); ui(); });
    if ($('#ek', el)) keyboard($('#ek', el), 55, 76, { tap: m => { save0(); const n = s.n.map(o => ({ ...o })), i = sel >= 0 ? sel : n.length - 1, p = n[i], t = p.t + Math.max(p.d, .5); for (let k = i + 1; k < n.length; k++) n[k].t += 1; n.splice(i + 1, 0, { t, d: 1, m }); sel = i + 1; redo(n); setTimeout(ui, 160); } });
    const ti = $('#ti', el); if (ti) ti.oninput = () => { draft = ti.value; };
    on('#ok', () => { const title = (ti.value || '').trim() || 'Ma chanson', x = g || { v: 2, id: uid(), src: 'air', artist: '', created: Date.now() }; x.title = title; x.sc = pack(s); x.done = []; x.fin = false; x.tr = 0; x.rev = (x.rev || 0) + 1; if (!g) songs.push(x); draft = ''; Store.save(x); show('song', x.id, 1); });
    const fi = $('#fi', el); if (fi) fi.onchange = async e => { const f = e.target.files[0]; if (!f) return; try { const c = Piano.ctx(), b = await f.arrayBuffer(), au = await new Promise((ok, no) => { const p = c.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }); await work(au.getChannelData(0), au.sampleRate); } catch (x) { say(el, 'Je n’arrive pas à lire ce fichier. Essaie un mémo vocal ou un mp3.', 'sad'); } };
  }
  let more = null, draft = ls.get('alo-draft', '');
  function drawRoll() {
    const R = $('#rl', el), H = 150, lo = Math.min(...s.n.map(o => o.m)) - 2, hi = Math.max(...s.n.map(o => o.m)) + 2, px = Math.max(34, (el.clientWidth - 60) / s.end), k = (H - 20) / (hi - lo);
    R.innerHTML = `<svg width="${s.end * px + 24}" height="${H}">${s.n.map((o, i) => { const y = H - 12 - (o.m - lo) * k; return `<g data-i="${i}" style="cursor:pointer"><rect x="${12 + o.t * px}" y="0" width="${Math.max(24, o.d * px)}" height="${H}" fill="transparent"/><rect x="${12 + o.t * px}" y="${y - 12}" width="${Math.max(24, o.d * px - 3)}" height="24" rx="7" fill="${i === sel ? '#fff' : '#f28b9c'}"/><text x="${12 + o.t * px + Math.max(24, o.d * px - 3) / 2}" y="${y + 5}" text-anchor="middle" font-size="13" font-weight="800" font-family="Figtree,sans-serif" fill="#24121b">${nn(o.m)}</text></g>`; }).join('')}</svg>`;
    $$('g', R).forEach(b => { b.onclick = () => { const i = +b.dataset.i; Piano.play(s.n[i].m); if (edit) { const x = R.scrollLeft; sel = i; ui(); $('#rl', el).scrollLeft = x; } }; }); if (sel >= 0) R.scrollLeft = s.n[sel].t * px - 120;
  }
  async function start() {
    if (!await Mic.start()) { say(el, Mic.why() + ' Tu peux aussi choisir un mémo vocal.', 'sad'); return; } if (gone) { Mic.stop(); return; }
    rec = true; live = []; ui(); Mic.deaf = 0; Mic.tape = []; Mic.ear.expect([]); const t0 = performance.now(), cv = $('#lv', el), c = cv.getContext('2d'), d = Math.min(2, devicePixelRatio || 1); cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; c.scale(d, d);
    un = Mic.sub(ev => { if (ev.type === 'note') { live.push({ m: ev.m, t: (performance.now() - t0) / 1000 }); } });
    const f = () => { if (!rec) return; const T = (performance.now() - t0) / 1000, W = cv.clientWidth, H = cv.clientHeight, b = $('#rc', el); if (b) b.style.setProperty('--l', Math.min(1, Mic.ear.level * 9)); c.fillStyle = '#1d0e17'; c.fillRect(0, 0, W, H); live.forEach((n, i) => { const x = W - 30 - (T - n.t) * 60, z = i + 1 < live.length ? W - 30 - (T - live[i + 1].t) * 60 : W - 30; if (z < 0) return; const y = H - 14 - ((n.m - 48) % 36 + 36) % 36 / 36 * (H - 34); c.fillStyle = '#f28b9c'; c.fillRect(x, y - 9, Math.max(5, Math.min(z - x - 3, 90)), 18); c.fillStyle = '#fff'; c.font = '800 14px Figtree,sans-serif'; c.fillText(nn(n.m), x, y - 13); }); raf = requestAnimationFrame(f); }; f();
  }
  async function stop() {
    rec = false; cancelAnimationFrame(raf); if (un) un(); un = null; const tape = Mic.tape || [], sr = Mic.sr; Mic.tape = null; Mic.stop(); let n = 0; tape.forEach(b => { n += b.length; }); const x = new Float32Array(n); n = 0; tape.forEach(b => { x.set(b, n); n += b.length; }); await work(x, sr);
  }
  async function work(x, sr) {
    say(el, 'Je cherche les notes…', 'idle'); const k = Math.max(1, Math.round(sr / 16000)), y = new Float32Array(Math.floor(Math.min(x.length, sr * 240) / k)); for (let i = 0; i < y.length; i++) { let v = 0; for (let j = 0; j < k; j++) v += x[i * k + j]; y[i] = v / k; }
    const ns = await Core.analyze(y, sr / k); if (gone) return; const h = Core.humScore(ns);
    if (!h || h.n.length < 2) { if (more) { redo(more); more = null; } ui(); say(el, 'Je n’ai pas entendu de notes nettes. Rapproche-toi du téléphone, et prends ton temps entre deux notes.', 'sad'); return; }
    if (more) { const z = more[more.length - 1], o = Math.ceil((z.t + z.d + .5) / 4) * 4; s = { bpm: h.bpm }; save0sure(more); redo([...more, ...h.n.map(q => ({ ...q, t: q.t + o }))]); more = null; } else s = h; ui();
  }
  const save0sure = n => undo.push(JSON.stringify(packN(n)));
  ui(); return () => { gone = true; ls.set('alo-draft', draft); rec = false; cancelAnimationFrame(raf); if (un) un(); Mic.tape = null; Mic.stop(); if (P) P.stop(); };
}

/* ================= les bases ================= */
function bases(el, i) {
  let clean = null; const S = [
    ['Trouve les Do', "Les touches noires vont par 2 et par 3. Le Do est toujours la blanche juste à gauche d'un groupe de 2. Touche les trois Do !", b => { b.innerHTML = '<div id="k"></div><p class="mut">Vers la droite, on monte : Do, Ré, Mi, Fa, Sol, La, Si, puis ça recommence. D’un Do au suivant, c’est une octave.</p>'; const f = new Set(), K = keyboard($('#k', b), 48, 72, { names: false, tap: (m, k) => { if (pc(m) === 0) { f.add(m); K.mark(m, 'ok'); say(el, f.size === 3 ? 'Les trois ! Maintenant, trouve-les sur ton piano.' : `Oui ! Encore ${3 - f.size}.`, f.size === 3 ? 'wow' : 'happy'); } else { K.mark(m, 'no'); setTimeout(() => K.mark(m, 'no', false), 500); say(el, `Celle-là, c'est ${nn(m)}. Cherche à gauche de deux noires.`, 'idle'); } } }); }],
    ['Le Do du milieu', "C'est ton point de départ : presque toutes les mélodies se jouent juste à sa droite. Combien de touches a ton piano ?", b => { const d = () => { b.innerHTML = `<div class="seg" id="z" style="justify-self:start">${[49, 61, 76, 88].map(n => `<button data-v="${n}" aria-pressed="${prefs.size == n}">${n}</button>`).join('')}</div>${strip(60)}<p>Sur ton piano, c'est le <strong>${prefs.size == 88 ? 'quatrième' : 'troisième'} Do</strong> en partant de la gauche. Dans l'appli, il porte un petit point rouge.</p>`; $$('#z button', b).forEach(x => { x.onclick = () => { prefs.size = x.dataset.v; savePrefs(); d(); }; }); }; d(); }],
    ['Deux noms par note', 'En France, on dit Do Ré Mi. Beaucoup de vidéos utilisent les lettres anglaises. Je t’affiche ce que tu préfères.', b => { const d = () => { b.innerHTML = `<div class="names">${[0, 2, 4, 5, 7, 9, 11].map(p => `<div><b>${NM.fr[p]}</b><span>${NM.en[p]}</span></div>`).join('')}</div><div class="seg" id="z" style="justify-self:start"><button data-v="fr" aria-pressed="${prefs.nota === 'fr'}">Do Ré Mi</button><button data-v="en" aria-pressed="${prefs.nota === 'en'}">C D E</button></div><div id="k"></div>`; keyboard($('#k', b), 60, 71); $$('#z button', b).forEach(x => { x.onclick = () => { prefs.nota = x.dataset.v; savePrefs(); d(); }; }); }; d(); }],
    ['Les touches noires', 'Une noire prend le nom de sa voisine, avec un petit signe en plus.', b => { b.innerHTML = '<div id="k"></div><p><strong>♯ (dièse)</strong> veut dire un cran plus haut, <strong>♭ (bémol)</strong> un cran plus bas. La noire entre Do et Ré s’appelle donc Do♯ ou Ré♭ : c’est la même touche.</p><p class="mut">Un cran, c’est un demi-ton : la touche juste à côté, blanche ou noire.</p>'; const K = keyboard($('#k', b), 60, 71); K.mark(61, 'hi'); }],
    ['Pose ta main droite', 'Le pouce sur le Do du milieu, puis un doigt par touche. Joue-les dans l’ordre, de 1 à 5 !', b => { b.innerHTML = '<div id="k"></div><ul style="margin:0;padding-left:20px;display:grid;gap:6px"><li>Doigts arrondis, comme si tu tenais une petite balle.</li><li>Poignet souple, à la hauteur des touches, épaules basses.</li><li>Dans les chansons, le petit chiffre te propose un doigt.</li></ul>'; const O = [60, 62, 64, 65, 67]; let j = 0; const K = keyboard($('#k', b), 60, 71, { fing: { 60: 1, 62: 2, 64: 3, 65: 4, 67: 5 } }); K.mark(60, 'hi'); const go = m => { if (pc(m) !== pc(O[j])) return; K.mark(O[j], 'hi', false); K.mark(O[j], 'ok'); j++; if (j < 5) K.mark(O[j], 'hi'); else { say(el, 'Bravo, tes cinq doigts sont en place !', 'wow'); j = 0; setTimeout(() => { K.clear('ok'); K.mark(60, 'hi'); }, 1600); } }; $('#k', b).addEventListener('pointerdown', e => { const k = e.target.closest('[data-m]'); if (k) go(+k.dataset.m); }); clean = Midi.sub(go); }],
    ['Trouver un air à l’oreille', 'Pour tes chansons à toi, voilà ma méthode. Et si tu bloques, fredonne-moi l’air : je trouve les notes.', b => { b.innerHTML = '<ol class="how"><li><b>1</b><span>Écoute en boucle un tout petit passage, 4 à 8 notes.</span></li><li><b>2</b><span>Fredonne-le jusqu’à le connaître par cœur.</span></li><li><b>3</b><span>Cherche la première note autour du Do du milieu.</span></li><li><b>4</b><span>Pour la suite : plus haut, plus bas ou pareil ? Petit pas ou grand saut ?</span></li></ol><p class="mut">Quinze minutes chaque jour valent mieux que deux heures le dimanche.</p>'; }]], x = S[i], last = i === S.length - 1;
  el.innerHTML = topbar('Les bases du piano') + `<div class="in sl">${guide()}<h1 class="big">${x[0]}</h1><div id="bd" style="display:grid;gap:16px"></div><div class="dots">${S.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div></div><div class="in nav"><button class="btn" id="b">Retour</button><button class="btn pri" id="n">${last ? 'À moi de jouer' : 'Suivant'}</button></div>`;
  x[2]($('#bd', el)); say(el, x[1], 'idle'); onBack(el, () => show('home', null, -1)); $('#b', el).onclick = () => i ? show('bases', i - 1, -1) : show('home', null, -1); $('#n', el).onclick = () => last ? show('lib', null, 1) : show('bases', i + 1, 1);
  return () => clean && clean();
}

/* ================= réglages ================= */
const dlg = $('#dlg'); let onClose = null; dlg.addEventListener('close', () => { const f = onClose; onClose = null; dlg.innerHTML = ''; f && f(); }); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
function sheet(title, body, f) { dlg.innerHTML = `<div class="dl"><div class="hd"><h2>${title}</h2><button class="ic" id="cl" aria-label="Fermer">${IC.x}</button></div>${body}</div>`; $('#cl', dlg).onclick = () => dlg.close(); onClose = f || null; dlg.showModal(); }
const sw = (id, t, d, on) => `<div class="opt"><span><b id="l-${id}">${t}</b>${d ? `<small>${d}</small>` : ''}</span><button class="sw" id="${id}" role="switch" aria-labelledby="l-${id}" aria-checked="${!!on}"></button></div>`;
const seg = (id, t, d, o, v) => `<div class="opt"><span><b>${t}</b>${d ? `<small>${d}</small>` : ''}</span><span class="seg" id="${id}">${o.map(([k, n]) => `<button data-v="${k}" aria-pressed="${String(k) === String(v)}">${n}</button>`).join('')}</span></div>`;
const wireSw = (id, f) => { const b = $('#' + id, dlg); if (b) b.onclick = async () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', v); if (await f(v) === false) b.setAttribute('aria-checked', !v); savePrefs(); }; };
const wireSeg = (id, f) => $$(`#${id} button`, dlg).forEach(b => { b.onclick = () => { $$(`#${id} button`, dlg).forEach(x => x.setAttribute('aria-pressed', x === b)); f(b.dataset.v); savePrefs(); }; });
const micRow = () => sw('omic', "Mi t'écoute", Mic.can() ? 'Au micro. Rien n’est enregistré.' : 'Pas de micro disponible ici.', prefs.mic);
const wireMic = live => wireSw('omic', async v => { if (v) { const ok = await Mic.start(); if (!ok) { toast(Mic.why()); prefs.mic = false; return false; } if (!live) Mic.stop(); prefs.mic = true; } else { prefs.mic = false; Mic.stop(); } });
function options(f) {
  sheet('Options', seg('osp', 'Vitesse', '', SPN.map((n, i) => [i, n]), prefs.speed) + micRow() + sw('oac', 'Main gauche', "Je joue l'accompagnement", prefs.acc) + sw('ome', 'Mélodie en fond', 'Tout doucement, pour te guider en rythme', prefs.mel) + sw('ofi', 'Doigts conseillés', 'Le petit chiffre sur les notes', prefs.fing), f);
  wireSeg('osp', v => { prefs.speed = +v; }); wireMic(true); wireSw('oac', v => { prefs.acc = v; }); wireSw('ome', v => { prefs.mel = v; }); wireSw('ofi', v => { prefs.fing = v; });
}
function settings() {
  sheet('Réglages', seg('ona', 'Nom des notes', '', [['fr', 'Do Ré Mi'], ['en', 'C D E']], prefs.nota) + `<div class="opt"><span><b>Ton piano</b></span><select id="osz" aria-label="Nombre de touches">${[49, 61, 76, 88].map(n => `<option value="${n}" ${prefs.size == n ? 'selected' : ''}>${n} touches</option>`).join('')}</select></div>` + micRow()
    + (navigator.requestMIDIAccess ? '<div class="opt"><span><b>Piano branché au téléphone</b><small id="mds">En USB ou Bluetooth, si ton piano a une sortie MIDI</small></span><button class="btn s" id="md">Chercher</button></div>' : '')
    + (IN_CLAUDE ? '' : '<div class="opt" style="grid-template-columns:minmax(0,1fr)"><span><b>Sauvegarde</b><small>Tes chansons sont gardées sur ce téléphone. Un fichier les met à l’abri.</small></span><span class="row"><button class="btn s" id="bk">Enregistrer</button><label class="btn s">Restaurer<input type="file" class="vh" id="rs"></label></span></div>')
    + '<div class="opt"><span><b>Présentation de Mi</b></span><button class="btn s" id="in0">Revoir</button></div><div class="opt" style="grid-template-columns:minmax(0,1fr)"><small>Son de piano : Salamander Grand Piano, Alexander Holm, licence CC BY 3.0. Mélodies du domaine public.</small></div>', () => { if (here.n === 'home') show('home'); });
  wireSeg('ona', v => { prefs.nota = v; }); $('#osz', dlg).onchange = e => { prefs.size = e.target.value; savePrefs(); }; wireMic(false); $('#in0', dlg).onclick = () => { onClose = null; dlg.close(); show('intro', 0, 1); };
  const md = $('#md', dlg); if (md) md.onclick = async () => { const ok = await Midi.start(); $('#mds', dlg).textContent = !ok ? 'Accès refusé par le navigateur.' : Midi.names.length ? 'Trouvé : ' + Midi.names.join(', ') : 'Rien trouvé. Branche ton piano et allume-le, je le verrai arriver.'; prefs.midi = ok; savePrefs(); };
  const bk = $('#bk', dlg); if (bk) { bk.onclick = async () => {
      const d = new Date(), p = x => String(x).padStart(2, '0'), f = new File([JSON.stringify({ app: 'a-l-oreille', v: 2, songs })], `a-l-oreille-${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}.json`, { type: 'application/json' });
      /* iPhone : menu de partage, puis « Enregistrer dans Fichiers » */
      if (IOS && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch (e) { if (e.name !== 'AbortError') toast("L'enregistrement n'a pas marché."); } return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.appendChild(a); a.click(); a.remove(); toast('Sauvegarde enregistrée dans tes fichiers.');
    };
    $('#rs', dlg).onchange = async e => { try { const d = JSON.parse(await e.target.files[0].text()); if (d.app !== 'a-l-oreille' || !Array.isArray(d.songs)) throw 0; let n = 0; d.songs.map(norm).forEach(x => { if (!x) return; const i = songs.findIndex(q => q.id === x.id); if (i >= 0) songs[i] = x; else songs.push(x); n++; }); cache.clear(); ls.set('alo-songs', songs); dlg.close(); toast(`${plural(n, 'chanson')} de retour.`); } catch (x) { toast('Ce fichier n’est pas une sauvegarde de l’appli.'); } }; }
}
function editSong(g) {
  sheet('Cette chanson', `<div class="opt" style="grid-template-columns:minmax(0,1fr);border:0"><label for="et"><b>Titre</b></label><input type="text" id="et" maxlength="80" value="${esc(g.title)}"><label for="ea"><b>Artiste</b></label><input type="text" id="ea" maxlength="80" value="${esc(g.artist || '')}"></div>${g.src === 'air' ? '<button class="btn wide" id="en">Corriger ou compléter les notes</button>' : ''}<button class="btn wide" id="del" style="margin-top:8px">Supprimer la chanson</button>`, () => { if (byId(g.id)) { Store.save(g); show('song', g.id); } });
  $('#et', dlg).oninput = e => { g.title = e.target.value.trim() || 'Ma chanson'; }; $('#ea', dlg).oninput = e => { g.artist = e.target.value; }; const en = $('#en', dlg); if (en) en.onclick = () => { onClose = null; dlg.close(); show('hum', { id: g.id }, 1); };
  $('#del', dlg).onclick = e => { const b = e.currentTarget; if (!b.dataset.c) { b.dataset.c = 1; b.textContent = 'Touche encore pour supprimer'; return; } songs = songs.filter(x => x !== g); Store.del(g.id); onClose = null; dlg.close(); show('mine', null, -1); toast('Chanson supprimée.'); };
}

/* ================= démarrage ================= */
let install = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); install = e; if (here.n === 'home') show('home'); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { Piano.hush(); } else if (AC && AC.state !== 'running') AC.resume().catch(() => { }); });
if ('serviceWorker' in navigator && !IN_CLAUDE && location.protocol === 'https:' || location.hostname === 'localhost') navigator.serviceWorker && navigator.serviceWorker.register('sw.js').catch(() => { });
try { !IN_CLAUDE && navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
const boot = async d => {
  const seen = ls.get('alo-seen', 0), h = (d && d.here) || ls.get('alo-here', null);
  if (seen) SCREENS.home && show('home'); songs = (await Store.init() || []).filter(g => g && g.id).map(g => { try { return norm(g); } catch (e) { return null; } }).filter(Boolean);
  if (prefs.midi) Midi.start();
  /* autoriser le micro recharge la page dans Claude : on revient où elle en était */
  if (h && Date.now() - (h.t || Date.now()) < 90000 && ['song', 'mine', 'lib'].includes(h.n === 'learn' ? 'song' : h.n) && (h.n !== 'song' || byId(h.a)) && (h.n !== 'learn' || byId(h.a && h.a.id))) { show(h.n === 'learn' ? 'song' : h.n, h.n === 'learn' ? h.a.id : h.a); return; }
  if (!seen && !songs.length) show('intro', 0); else show('home');
};
const hot = window.claude && window.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ here: { ...here, t: Date.now() } }));
if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
}
