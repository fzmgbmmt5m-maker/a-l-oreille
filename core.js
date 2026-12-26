/* À l'oreille : le moteur, sans aucun affichage (testable avec Node).
   Une partition (« score ») : { key:{t,mode}|null, bar, pick, bpm,
     n:  [{t,d,m}]  la mélodie, temps en battements,
     acc:[{t,d,m,v}] l'accompagnement,
     ph: [i]        l'indice de la première note de chaque phrase } */
(function (root, make) {
  const C = make();
  if (typeof module !== 'undefined') module.exports = C; else root.Core = C;
})(this, function () {
  'use strict';
  const BLACK = [1, 3, 6, 8, 10];
  const pc = m => ((m % 12) + 12) % 12;
  const isBlack = m => BLACK.includes(pc(m));
  const SCALE = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10] };
  const LETTER = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const r3 = x => Math.round(x * 1000) / 1000;
  const median = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

  /* ---------- mélodies de la bibliothèque ---------- */
  function parseTune(x) {
    const n = [], ph = []; let t = 0;
    x.m.split('|').forEach(part => {
      ph.push(n.length);
      part.trim().split(/\s+/).forEach(tok => {
        const g = /^([A-G])(#?)(\d)(?::([\d.]+))?$/.exec(tok);
        if (!g) throw new Error(x.id + ' : note illisible ' + tok);
        const d = g[4] ? +g[4] : 1;
        n.push({ t: r3(t), d, m: 12 * (+g[3] + 1) + LETTER[g[1]] + (g[2] ? 1 : 0) });
        t += d;
      });
    });
    const k = /^([A-G])(m?)$/.exec(x.key);
    const s = { key: { t: LETTER[k[1]], mode: k[2] ? 'min' : 'maj' }, bar: x.bar, pick: x.pick, bpm: x.bpm, n, ph, end: r3(t) };
    s.chords = parseChords(x.c, s);
    s.acc = strum(s.chords, x.pat);
    return s;
  }
  function parseChords(str, s) {
    const out = [];
    str.trim().split(/\s+/).forEach((tok, i) => {
      const a = s.pick + i * s.bar, parts = tok.split('+'), d = parts.length === 1 ? [s.bar] : s.bar === 3 ? [2, 1] : [s.bar / 2, s.bar / 2];
      let t = a;
      parts.forEach((p, j) => {
        const g = /^([A-G]#?)(m|7|M7)?$/.exec(p);
        if (!g) throw new Error('accord illisible ' + p);
        const root = pc(LETTER[g[1][0]] + (g[1][1] ? 1 : 0)), q = g[2] || '';
        out.push({ t, d: d[j], root, q, pcs: chordPcs(root, q) });
        t += d[j];
      });
    });
    return out;
  }
  const chordPcs = (r, q) => (q === 'm' ? [0, 3, 7] : q === '7' ? [0, 4, 7, 10] : q === 'M7' ? [4, 7, 11] : [0, 4, 7]).map(x => pc(r + x));

  /* main gauche : basse sur le premier temps, accord sur les suivants */
  function strum(chords, pat) {
    const acc = [];
    chords.forEach((c, i) => {
      const bass = 40 + pc(c.root - 40), fifth = bass + 7 > 52 ? bass - 5 : bass + 7;
      const tri = c.pcs.map(p => 52 + pc(p - 52)), last = i === chords.length - 1;
      const B = (o, d, m) => acc.push({ t: r3(c.t + o), d, m, v: .5 }), T = (o, d) => tri.forEach(m => acc.push({ t: r3(c.t + o), d, m, v: .3 }));
      if (last) { B(0, c.d + 1, bass); T(0, c.d + 1); }
      else if (pat === 'gym') { B(0, c.d, bass); T(1, c.d - 1); }
      else if (c.d === 4) { B(0, 1, bass); T(1, 1); B(2, 1, fifth); T(3, 1); }
      else if (c.d === 3) { B(0, 1, bass); T(1, 1); T(2, 1); }
      else if (c.d === 2) { B(0, 1, bass); T(1, 1); }
      else { B(0, c.d, bass); T(0, c.d); }
    });
    return acc;
  }

  /* ---------- tonalité (profils de Krumhansl) ---------- */
  const PMAJ = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], PMIN = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17];
  function corr(a, b) {
    const ma = a.reduce((s, v) => s + v, 0) / 12, mb = b.reduce((s, v) => s + v, 0) / 12; let n = 0, da = 0, db = 0;
    for (let i = 0; i < 12; i++) { n += (a[i] - ma) * (b[i] - mb); da += (a[i] - ma) ** 2; db += (b[i] - mb) ** 2; }
    return da && db ? n / Math.sqrt(da * db) : 0;
  }
  function findKey(n) {
    if (!n || n.length < 5) return null;
    const h = new Array(12).fill(0); n.forEach(o => { h[pc(o.m)] += Math.min(2, o.d || 1) + .3; });
    let best = null; const sum = h.reduce((a, b) => a + b, 0), end = pc(n[n.length - 1].m);
    for (let t = 0; t < 12; t++) for (const [mode, P] of [['maj', PMAJ], ['min', PMIN]]) {
      /* une note étrangère à la gamme compte contre, et un air finit presque toujours sur sa note « maison » */
      let out = 0; for (let p = 0; p < 12; p++) { const d = pc(p - t); if (!SCALE[mode].includes(d) && !(mode === 'min' && d === 11)) out += h[p]; else if (mode === 'min' && d === 11) out += h[p] * .3; }
      const c = corr(h, P.map((_, i) => P[(i - t + 12) % 12])) - 1.6 * out / sum + (end === t ? .3 : end === pc(t + 7) || end === pc(t + (mode === 'maj' ? 4 : 3)) ? .05 : 0);
      if (!best || c > best.c) best = { t, mode, c };
    }
    return { t: best.t, mode: best.mode };
  }

  /* accords devinés, pour une mélodie fredonnée */
  function harmonize(s) {
    const k = s.key; if (!k || !s.n.length) return [];
    const opts = k.mode === 'maj' ? [[0, '', .3], [5, '', .2], [7, '7', .2], [9, 'm', .04], [2, 'm', -.05]] : [[0, 'm', .3], [5, 'm', .15], [7, '7', .22], [8, '', .05], [3, '', 0], [10, '', -.05]];
    const end = s.end, step = s.bar === 3 ? 3 : 2, out = []; let prev = null;
    for (let a = s.pick; a < end - .01; a += step) {
      const e = Math.min(end, a + step), w = new Array(12).fill(0);
      s.n.forEach(o => { const ov = Math.min(e, o.t + o.d) - Math.max(a, o.t); if (ov > 0) w[pc(o.m)] += ov; });
      const sum = w.reduce((x, y) => x + y, 0), last = a + step >= end - .01;
      if (!sum) { if (prev) out.push({ ...prev, t: a, d: step }); continue; }
      let best = null;
      for (const [r, q, pr] of opts) {
        const root = pc(k.t + r), pcs = chordPcs(root, q); let sc = 0;
        for (let p = 0; p < 12; p++) if (w[p]) { const ix = pcs.indexOf(p); sc += ix < 0 ? -.6 * w[p] : ix === 3 ? .6 * w[p] : w[p]; }
        sc = sc / sum + pr + (prev && prev.root === root ? .08 : 0) + (last && r === 0 ? .4 : 0) + (!prev && r === 0 ? .3 : 0);
        if (!best || sc > best.sc) best = { sc, root, q, pcs };
      }
      prev = { root: best.root, q: best.q, pcs: best.pcs }; out.push({ ...prev, t: a, d: step });
    }
    return out;
  }

  /* ---------- découpage en phrases ---------- */
  function autoPhrases(n, bar, pick) {
    const N = n.length; if (N < 6) return N ? [0] : [];
    const ioi = n.map((o, i) => i ? o.t - n[i - 1].t : 0), med = Math.max(.1, median(ioi.slice(1)));
    const B = n.map((o, i) => {
      if (!i) return 0;
      const rest = Math.max(0, o.t - (n[i - 1].t + n[i - 1].d)), pos = ((o.t - pick) % bar + bar) % bar;
      return 1.6 * Math.min(4, ioi[i] / med) + 1.6 * Math.min(2, rest) + (pos < .05 || pos > bar - .05 ? .9 : 0) - 1.6;
    });
    const best = new Array(N + 1).fill(-1e9), from = new Array(N + 1).fill(0); best[0] = 0;
    for (let e = 1; e <= N; e++) for (let len = 2; len <= 12 && len <= e; len++) {
      const a = e - len, v = best[a] + (a ? B[a] : 0) - .5 * ((len - 7) / 2) ** 2;
      if (v > best[e]) { best[e] = v; from[e] = a; }
    }
    const out = []; for (let e = N; e > 0; e = from[e]) out.unshift(from[e]);
    return out;
  }

  /* phrases identiques regroupées : on n'apprend qu'une fois ce qui se répète */
  function lessons(s) {
    const list = s.ph.map((a, i) => ({ i, a, b: i + 1 < s.ph.length ? s.ph[i + 1] : s.n.length })), seen = new Map(), uniq = [];
    list.forEach(p => {
      const t0 = s.n[p.a].t, sig = s.n.slice(p.a, p.b).map((o, j, A) => o.m + '@' + (Math.round((o.t - t0) * 4) / 4) + (j === A.length - 1 ? '' : '')).join(' ');
      if (seen.has(sig)) { p.u = seen.get(sig); uniq[p.u].at.push(p.i); }
      else { p.u = uniq.length; seen.set(sig, p.u); uniq.push({ u: p.u, a: p.a, b: p.b, at: [p.i] }); }
    });
    return { list, uniq };
  }

  /* ---------- doigté de la main droite ----------
     programmation dynamique : on évite les écarts inconfortables et le pouce sur les noires */
  const deg = m => [0, .5, 1, 1.5, 2, 3, 3.5, 4, 4.5, 5, 5.5, 6][pc(m)] + 7 * Math.floor(m / 12);
  const SPAN = { 12: [1, 5], 13: [2, 7], 14: [4, 9], 15: [6, 12], 23: [1, 3], 24: [2, 5], 25: [4, 8], 34: [1, 2], 35: [2, 5], 45: [1, 3] };
  function step(f1, m1, f2, m2) {
    const D = m2 - m1;
    if (!D) return f1 === f2 ? 0 : 3;
    if (f1 === f2) return 5 + Math.abs(D) * .3;
    const up = D > 0, lo = up ? f1 : f2, hi = up ? f2 : f1, d = Math.abs(D);
    if (hi > lo) { const [a, b] = SPAN[lo * 10 + hi]; const mv = Math.abs((deg(m2) - f2) - (deg(m1) - f1)) * .45; return mv + (d < a ? (a - d) * 1.2 : d > b ? (d - b) * 2 : 0); }
    return hi === 1 && lo <= 4 && d <= 4 ? 2.4 + Math.max(0, d - 2) + (lo === 2 ? .8 : lo === 4 ? .5 : 0) : 9 + d;
  }
  function fingers(n, ph) {
    if (!n.length) return [];
    const own = (f, m) => (isBlack(m) ? (f === 1 ? 2.5 : f === 5 ? 1 : 0) : 0) + (f === 5 ? .12 : f === 4 ? .06 : 0);
    let cost = [0, 1, 2, 3, 4].map(i => own(i + 1, n[0].m)); const back = [];
    for (let i = 1; i < n.length; i++) {
      const gap = n[i].t - (n[i - 1].t + n[i - 1].d), k = gap >= 1 ? .3 : 1, nx = [], bk = [];
      /* la main peut toujours se lever et se reposer ailleurs, surtout entre deux phrases */
      const lift = ph && ph.includes(i) ? 1.4 : n[i].t - n[i - 1].t >= 1 ? 4 : 5.5;
      for (let f = 1; f <= 5; f++) {
        let b = 1e9, w = 0;
        for (let g = 1; g <= 5; g++) { const c = cost[g - 1] + k * Math.min(n[i].m === n[i - 1].m ? 99 : lift, step(g, n[i - 1].m, f, n[i].m)); if (c < b) { b = c; w = g; } }
        nx.push(b + own(f, n[i].m)); bk.push(w);
      }
      cost = nx; back.push(bk);
    }
    let f = cost.indexOf(Math.min(...cost)) + 1; const out = [f];
    for (let i = back.length - 1; i >= 0; i--) { f = back[i][f - 1]; out.unshift(f); }
    return out;
  }

  /* ---------- transposer ---------- */
  function easyShift(s) {
    if (!s.key || !s.n.some(o => isBlack(o.m))) return 0;
    const d = pc((s.key.mode === 'maj' ? 0 : 9) - s.key.t); return d > 6 ? d - 12 : d;
  }
  function transpose(s, k) {
    if (!k) return s;
    const mv = a => a.map(o => ({ ...o, m: o.m + k }));
    return { ...s, key: s.key && { ...s.key, t: pc(s.key.t + k) }, n: mv(s.n), acc: mv(s.acc || []), chords: (s.chords || []).map(c => ({ ...c, root: pc(c.root + k), pcs: c.pcs.map(p => pc(p + k)) })) };
  }

  /* ---------- fichiers MIDI ---------- */
  function parseMidi(buf) {
    const d = new DataView(buf); let p = 0;
    const str = (o, n) => { let s = ''; for (let i = 0; i < n; i++) s += String.fromCharCode(d.getUint8(o + i)); return s; };
    if (d.byteLength < 14 || str(0, 4) !== 'MThd') throw new Error('pas un MIDI');
    const hl = d.getUint32(4), nt = d.getUint16(10), div = d.getUint16(12); p = 8 + hl;
    if (div & 0x8000) throw new Error('SMPTE');
    const notes = [], ts = [], names = {}; let ks = null, tempo = null;
    for (let tr = 0; tr < nt && p + 8 <= d.byteLength; tr++) {
      const id = str(p, 4), len = d.getUint32(p + 4); p += 8; const end = Math.min(p + len, d.byteLength);
      if (id !== 'MTrk') { p = end; tr--; continue; }
      let tick = 0, rs = 0; const open = {};
      const vlq = () => { let v = 0, b; do { b = d.getUint8(p++); v = (v << 7) | (b & 0x7f); } while (b & 0x80 && p < end); return v; };
      while (p < end) {
        tick += vlq(); let st = d.getUint8(p);
        if (st < 0x80) { if (!rs) break; st = rs; } else { p++; if (st < 0xF0) rs = st; }
        if (st === 0xFF) {
          const ty = d.getUint8(p++), l = vlq();
          if (ty === 0x58 && l >= 2) ts.push({ t: tick, bar: d.getUint8(p) * 4 / 2 ** d.getUint8(p + 1) });
          if (ty === 0x59 && l >= 2 && !ks) ks = [d.getInt8(p), d.getUint8(p + 1)];
          if (ty === 0x51 && l === 3 && !tempo) tempo = (d.getUint8(p) << 16) | (d.getUint8(p + 1) << 8) | d.getUint8(p + 2);
          if (ty === 0x03 && l && !names[tr]) names[tr] = str(p, l);
          p += l; continue;
        }
        if (st === 0xF0 || st === 0xF7) { const l = vlq(); p += l; continue; }
        const ty = st & 0xF0, ch = st & 0x0F;
        if (ty === 0xC0 || ty === 0xD0) { p++; continue; }
        const a = d.getUint8(p), b = d.getUint8(p + 1); p += 2; const key = ch * 128 + a;
        if (ty === 0x90 && b > 0) { (open[key] = open[key] || []).push(notes.length); notes.push({ m: a, t: tick, e: -1, ch, tr, v: b }); }
        else if (ty === 0x80 || ty === 0x90) { const q = open[key]; if (q && q.length) notes[q.shift()].e = tick; }
      }
      p = end;
    }
    return { div, ts, ks, names, tempo, notes: notes.filter(o => o.ch !== 9).map(o => ({ m: o.m, t: o.t, e: o.e > o.t ? o.e : o.t + div / 2, g: o.tr + '-' + o.ch, tr: o.tr, v: o.v })) };
  }
  /* la mélodie : la piste chantée si elle est nommée, sinon la plus aiguë ; puis la note du dessus */
  function melodyOf(P) {
    const by = {}; P.notes.forEach(o => (by[o.g] = by[o.g] || []).push(o));
    const min = Math.max(8, P.notes.length * .06), avg = g => g.reduce((a, o) => a + o.m, 0) / g.length;
    const gs = Object.values(by).filter(g => g.length >= min).sort((a, b) => avg(b) - avg(a));
    const sung = gs.find(g => /voi[cx]|vocal|chant|melod|mélod|lead|right|droite|\brh\b/i.test(P.names[g[0].tr] || ''));
    const src = (sung || gs[0] || P.notes).slice().sort((a, b) => a.t - b.t || b.m - a.m), tol = P.div / 16, out = [];
    for (let i = 0; i < src.length;) {
      let top = src[i], j = i; while (j < src.length && src[j].t - src[i].t <= tol) { if (src[j].m > top.m) top = src[j]; j++; }
      const pv = out[out.length - 1];
      if (!(pv && top.t < pv.e - tol && top.m < pv.m)) out.push(top);
      i = j;
    }
    if (!out.length) return out;
    const med = median(out.map(o => o.m));
    return out.filter(o => o.m >= med - 14);
  }
  function midiSong(buf, fname) {
    const P = parseMidi(buf), div = P.div, mel = melodyOf(P); if (mel.length < 3) return null;
    const ts = P.ts.sort((a, b) => a.t - b.t), first = mel[0].t;
    let sig = { t: 0, bar: 4 }; ts.forEach(x => { if (x.t <= first) sig = x; });
    const bar = sig.bar > 0 && sig.bar <= 6 ? sig.bar : 4, off = sig.t + Math.floor((first - sig.t) / (bar * div)) * bar * div;
    const g = x => Math.round((x - off) / div * 12) / 12, inMel = new Set(mel);
    const n = mel.map((o, i) => { const e = i + 1 < mel.length ? Math.min(o.e, mel[i + 1].t) : o.e; return { t: r3(g(o.t)), d: r3(Math.max(1 / 12, g(e) - g(o.t))), m: o.m }; });
    const med = median(n.map(o => o.m)), sh = med < 57 || med > 80 ? 12 * Math.round((67 - med) / 12) : 0;
    n.forEach(o => { o.m += sh; });
    const acc = P.notes.filter(o => !inMel.has(o) && o.t >= off).map(o => ({ t: r3(g(o.t)), d: r3(Math.max(1 / 12, g(o.e) - g(o.t))), m: o.m, v: .4 })).sort((a, b) => a.t - b.t).slice(0, 5000);
    let key; if (P.ks && !(P.ks[0] === 0 && P.ks[1] === 0)) { const maj = pc(P.ks[0] * 7); key = P.ks[1] ? { t: pc(maj + 9), mode: 'min' } : { t: maj, mode: 'maj' }; } else key = findKey(n);
    let title = Object.values(P.names).map(s => s.trim()).find(s => s && !/^(piano|track|staff|port|untitled|titre|sans titre|right|left|main|instrument|grand|violin|voi|melod|treble|bass)/i.test(s)) || '';
    const file = String(fname || '').replace(/\.(mid|midi)$/i, '').replace(/[_-]+/g, ' ').trim(); if (file) title = file;
    const last = n[n.length - 1];
    const s = { key, bar, pick: 0, bpm: P.tempo ? Math.max(40, Math.min(200, Math.round(6e7 / P.tempo))) : 100, n, acc, end: r3(last.t + last.d) };
    s.ph = autoPhrases(n, bar, 0);
    if (!acc.length) { s.chords = harmonize(s); s.acc = strum(s.chords); }
    return { title: title.slice(0, 80) || 'Ma chanson', score: s };
  }

  /* notes fredonnées [{m,t,d} en secondes] -> partition */
  function humScore(ns) {
    if (!ns.length) return null;
    const iv = ns.slice(1).map((o, i) => o.t - ns[i].t), unit = iv.length ? Math.max(.25, Math.min(1.2, median(iv))) : .6;
    const q = x => Math.round(x / unit * 4) / 4, t0 = ns[0].t; let prev = -1;
    const n = ns.map(o => { let t = q(o.t - t0); if (t <= prev) t = prev + .25; prev = t; return { t, d: 0, m: o.m }; });
    n.forEach((o, i) => { const mx = i + 1 < n.length ? n[i + 1].t - o.t : 4; o.d = Math.max(.25, Math.min(mx, q(ns[i].d) || .25)); });
    const med = median(n.map(o => o.m)), sh = med < 57 || med > 80 ? 12 * Math.round((67 - med) / 12) : 0; n.forEach(o => { o.m += sh; });
    return finish({ bar: 4, pick: 0, bpm: Math.round(60 / unit), n });
  }
  /* recalcule tout ce qui dépend des notes (après une correction, un ajout…) */
  function finish(s) {
    const last = s.n[s.n.length - 1];
    s.end = last ? r3(last.t + last.d) : 0; s.key = findKey(s.n); s.ph = autoPhrases(s.n, s.bar, s.pick);
    s.chords = harmonize(s); s.acc = strum(s.chords); return s;
  }

  /* ---------- hauteur d'un son (YIN) ---------- */
  function yin(b, sr, minF, maxF, thr) {
    const W = b.length >> 1, tmin = Math.max(2, Math.floor(sr / (maxF || 1500))), tmax = Math.min(W - 1, Math.floor(sr / (minF || 70)));
    const cm = new Float32Array(tmax + 1); let run = 0; cm[0] = 1; thr = thr || .15;
    for (let t = 1; t <= tmax; t++) { let s = 0; for (let i = 0; i < W; i++) { const x = b[i] - b[i + t]; s += x * x; } run += s; cm[t] = run ? s * t / run : 1; }
    let T = -1;
    for (let t = tmin; t <= tmax; t++) if (cm[t] < thr) { while (t + 1 <= tmax && cm[t + 1] < cm[t]) t++; T = t; break; }
    if (T < 0) return null;
    let x = T; if (T < tmax) { const a = cm[T - 1], c = cm[T + 1], den = a + c - 2 * cm[T]; if (den) x = T + (a - c) / (2 * den); }
    return { f: sr / x, c: 1 - cm[T] };
  }
  const f2m = f => 69 + 12 * Math.log2(f / 440);
  const rms = (b, a, z) => { let s = 0; a = a || 0; z = z || b.length; for (let i = a; i < z; i++) s += b[i] * b[i]; return Math.sqrt(s / (z - a)); };

  /* énergie d'une fréquence (Goertzel, fenêtre de Hann) */
  function band(b, sr, f) {
    if (f > sr * .47) return 0;
    const w = 2 * Math.PI * f / sr, c = 2 * Math.cos(w), N = b.length; let s1 = 0, s2 = 0;
    for (let i = 0; i < N; i++) { const s = b[i] * (.5 - .5 * Math.cos(2 * Math.PI * i / (N - 1))) + c * s1 - s2; s2 = s1; s1 = s; }
    return Math.sqrt(Math.max(0, s1 * s1 + s2 * s2 - c * s1 * s2)) / N;
  }

  /* ---------- l'oreille ----------
     On lui pousse le son du micro ; elle appelle on({type,...}) :
       note   : une note est jouée ou chantée { m, cents, conf, onset }
       target : la note attendue vient de sonner, même au milieu d'autres sons { m } */
  class Ear {
    constructor(sr, on) {
      this.k = Math.max(1, Math.round(sr / 16000)); this.sr = sr / this.k; this.on = on || (() => {});
      this.N = 1024; this.H = 256; this.ring = new Float32Array(2048); this.fill = 0; this.acc = 0; this.ac = 0; this.t = 0;
      this.hist = []; this.floor = .002; this.peak = .02; this.level = 0; this.onset = -9; this.armed = false;
      this.last = null; this.cnt = 0; this.held = null; this.note = null; this.cents = 0; this.tune = 0; this.want = []; this.wh = {}; this.sure = null; this.used = -9; this.usedM = null;
    }
    expect(list) { this.want = list || []; const h = {}; this.want.forEach(m => { h[m] = this.wh[m] || []; }); this.wh = h; }
    /* la note a été comptée : une même frappe ne peut pas servir deux fois */
    take(m) { this.used = Math.max(this.onset, this.t - .12); this.usedM = m; this.armed = false; }
    /* la frappe en cours peut-elle valider m ? (même note : il faut une vraie nouvelle frappe) */
    free(m) { return this.onset > this.used + (this.usedM != null && pc(this.usedM) === pc(m) ? .2 : 0); }
    push(x) {
      const R = this.ring;
      for (let i = 0; i < x.length; i++) {
        this.acc += x[i]; if (++this.ac < this.k) continue;
        if (this.fill === 2048) { R.copyWithin(0, this.H); this.fill -= this.H; }
        R[this.fill++] = this.acc / this.k; this.acc = 0; this.ac = 0;
        if (this.fill === 2048) { this.t += this.H / this.sr; this.step(); }
      }
    }
    step() {
      const R = this.ring, t = this.t, r = rms(R, 2048 - 512), H = this.hist; this.level = r;
      this.floor = r < this.floor ? r * .3 + this.floor * .7 : Math.min(.02, this.floor * 1.004 + 1e-6);
      this.peak = Math.max(r, this.peak * .9985, .01);
      H.push(r); if (H.length > 9) H.shift();
      const thr = Math.max(.0022, this.floor * 2.5, this.peak * .02);
      if (H.length > 6) {
        const before = Math.min(...H.slice(1, 7));
        if (r > thr && r > 1.3 * before && r - before > .06 * this.peak && t - this.onset > .13) { this.onset = t; this.armed = true; this.cnt = 0; this.last = null; }
      }
      const since = t - this.onset;
      /* note attendue : son énergie monte d'un coup et dépasse nettement ses voisines */
      for (const m of this.want) {
        const f = 440 * 2 ** ((m + this.tune / 100 - 69) / 12), g = (q => band(R, this.sr, q))(f), h = this.wh[m]; h.push(g); if (h.length > 14) h.shift();
        if (h.length < 12 || since > .45 || since < .05 || !this.free(m)) continue;
        const old = Math.max(1e-5, Math.min(...h.slice(0, 5))), side = Math.max(band(R, this.sr, f * .9439), band(R, this.sr, f * 1.0595)), up = band(R, this.sr, 2 * f);
        if (g > 3 * old && g > 1.5 * side && g > .0011 && g + up > .12 * this.level && !(this.sure && this.sure.t > this.onset && pc(this.sure.m) !== pc(m))) this.on({ type: 'target', m, t });
      }
      let m = null, fm = null, conf = 0;
      if (r > thr) { const p = yin(R.subarray(1024), this.sr); if (p) { fm = f2m(p.f) - this.tune / 100; m = Math.round(fm); conf = p.c; } }
      if (m === this.last) this.cnt++; else { this.last = m; this.cnt = 1; }
      if (m == null) { if (this.cnt > 6) { this.held = null; this.note = null; } return; }
      if (since < .06 || this.cnt < 3) return;
      this.note = m; this.cents = Math.round((fm - m) * 100);
      if (conf > .9) this.sure = { m, t };
      const fresh = this.armed && since < .5 && this.free(m);
      if (fresh || (this.held !== m && this.cnt >= 5 && conf > .88 && !(this.held != null && pc(this.held) === pc(m)))) {
        this.held = m; this.armed = false; this.on({ type: 'note', m, cents: this.cents, conf, onset: fresh, t });
      }
    }
  }

  /* ---------- suivre une partition note par note ----------
     ok(i, m) quand la note i est jouée, bad(m, i) quand c'est une autre */
  class Follower {
    constructor(ear, notes, cb) { this.ear = ear; this.n = notes; this.cb = cb; this.i = 0; this.cents = []; this.aim(); }
    aim() { const o = this.n[this.i]; if (this.ear) this.ear.expect(o ? [o.m] : []); }
    seek(i) { this.i = i; this.aim(); }
    ok(m) { const i = this.i; if (this.ear) this.ear.take(m); this.i++; this.aim(); this.cb.ok(i, m); }
    /* touche de l'écran ou clavier MIDI */
    key(m) { const o = this.n[this.i]; if (!o) return; if (pc(m) === pc(o.m)) this.ok(m); else this.cb.bad(m, this.i); }
    hear(ev) {
      const o = this.n[this.i]; if (!o) return;
      if (ev.type === 'target') { this.ok(o.m); return; }
      if (pc(ev.m) === pc(o.m)) {
        if (!ev.onset && this.ear.usedM != null && pc(this.ear.usedM) === pc(ev.m)) return;
        /* on s'accorde tout seul sur son piano */
        this.cents.push(ev.cents + this.ear.tune); if (this.cents.length > 16) this.cents.shift();
        if (this.cents.length >= 6) this.ear.tune = Math.max(-45, Math.min(45, median(this.cents)));
        this.ok(ev.m); return;
      }
      const prev = this.n[this.i - 1];
      if (ev.onset && ev.conf > .9 && !(prev && pc(prev.m) === pc(ev.m))) this.cb.bad(ev.m, this.i);
    }
  }

  /* analyse après coup d'un enregistrement (plus précise que le direct) */
  async function analyze(x, sr, prog) {
    const N = 1024, H = 256, nf = Math.max(0, Math.floor((x.length - N) / H) + 1), mid = new Array(nf), en = new Array(nf);
    for (let k = 0; k < nf; k++) {
      const b = x.subarray(k * H, k * H + N); en[k] = rms(b); mid[k] = null;
      if (en[k] > .002) { const p = yin(b, sr, 70, 1300); if (p) mid[k] = f2m(p.f); }
      if (k % 120 === 0) { prog && prog(k / nf); await new Promise(r => setTimeout(r, 0)); }
    }
    return toNotes(mid, en, H / sr);
  }
  function toNotes(mid, en, hop) {
    const n = mid.length; if (!n) return [];
    const peak = [...en].sort((a, b) => a - b)[Math.floor(n * .95)] || 0, thr = Math.max(.003, peak * .08);
    /* on chante rarement pile sur le La 440 : on recale d'abord sur l'accord de la chanteuse */
    const fr = mid.filter((v, i) => v != null && en[i] > thr).map(v => 2 * Math.PI * (v - Math.floor(v)));
    const tune = fr.length ? Math.atan2(fr.reduce((s, a) => s + Math.sin(a), 0), fr.reduce((s, a) => s + Math.cos(a), 0)) / (2 * Math.PI) : 0;
    const r = mid.map((v, i) => { let lm = 0; for (let j = Math.max(0, i - 8); j <= Math.min(n - 1, i + 8); j++) lm = Math.max(lm, en[j]); return v == null || en[i] < thr || en[i] < .3 * lm ? null : Math.round(v - tune); });
    const f = r.map((v, i) => { const w = []; for (let j = i - 3; j <= i + 3; j++) if (r[j] != null) w.push(r[j]); if (v == null || w.length < 4) return null; w.sort((a, b) => a - b); return w[w.length >> 1]; });
    const on = new Array(n).fill(false); let lastOn = -9;
    for (let i = 3; i < n; i++) { const mn = Math.min(en[i - 1], en[i - 2], en[i - 3]); if (en[i] > 1.35 * mn && en[i] - mn > .12 * peak) { if (i - lastOn > 4) on[i] = true; lastOn = i; } }
    const runs = []; let s = -1;
    for (let i = 0; i <= n; i++) { const v = i < n ? f[i] : null; if (s >= 0 && (v !== f[s] || (on[i] && v != null))) { runs.push({ s, e: i - 1, m: f[s], o: on[s] }); s = -1; } if (s < 0 && v != null) s = i; }
    const min = Math.max(3, Math.round(.08 / hop)), out = [];
    for (const x of runs.filter(x => x.e - x.s + 1 >= min)) {
      const p = out[out.length - 1];
      if (p && p.m === x.m && !x.o && x.s - p.e - 1 <= min) { let gap = false; for (let j = p.e + 1; j < x.s; j++) if (r[j] == null) { gap = true; break; } if (!gap) { p.e = x.e; continue; } }
      out.push({ ...x });
    }
    return out.map(x => ({ m: x.m, t: r3(x.s * hop), d: r3((x.e - x.s + 1) * hop) }));
  }

  return { BLACK, SCALE, pc, isBlack, parseTune, chordPcs, strum, findKey, harmonize, autoPhrases, lessons, fingers, easyShift, transpose, parseMidi, midiSong, humScore, finish, yin, f2m, Ear, Follower, analyze, median };
});
