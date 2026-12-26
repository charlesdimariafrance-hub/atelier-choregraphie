/* MES DANSES : « Nouvelle danse », exemples et projets qui s'ajoutent sans rien remplacer,
   tempo (BPM) et mesure remplis tout seuls quand on glisse une musique. Absent du lecteur. */
(function () {
  if (window.__lecteur || !window.Choreo || !Choreo.Seq) return;
  const Seq = Choreo.Seq, id = x => document.getElementById(x);
  const L = o => o[['es', 'en'].includes(lang) ? lang : 'fr'];
  const TX = {
    neuve: { fr: 'Nouvelle danse', es: 'Baile nuevo', en: 'New dance' },
    ecoute: { fr: 'J’écoute la musique…', es: 'Escuchando la música…', en: 'Listening to the music…' },
    mis: { fr: 'Tempo trouvé : {b} BPM, mesure {m}. Corrige si besoin.', es: 'Tempo encontrado: {b} BPM, compás {m}. Corrige si hace falta.', en: 'Tempo found: {b} BPM, {m} time. Correct it if needed.' },
    garde: { fr: 'Tempo trouvé : {b} BPM, mesure {m}. Je ne l’ai pas changé, car cette danse a déjà des trajets.', es: 'Tempo encontrado: {b} BPM, compás {m}. No lo cambié, porque este baile ya tiene recorridos.', en: 'Tempo found: {b} BPM, {m} time. I left it unchanged, because this dance already has paths.' },
    rate: { fr: 'Tempo non trouvé : utilise le bouton Tempo.', es: 'No encontré el tempo: usa el botón Tempo.', en: 'Tempo not found: use the Tempo button.' }
  };

  /* huit couples en cercle, nez au centre : le départ de la bourrée du Berry */
  const COUL = ['#1470cc', '#f7a11a', '#1f8a5f', '#8a3ffc', '#d1495b', '#00838f', '#b07d2b', '#18233a'];
  function cercle(couples = 8) {
    const nodes = [], pas = 360 / (couples * 2), r2 = v => Math.round(v * 100) / 100;
    for (let c = 0; c < couples; c++) for (const [kind, s] of [['H', .5], ['D', -.5]]) {
      const a = (c * 2 + s) * pas, w = a * Math.PI / 180, x = r2(50 - 34 * Math.sin(w)), y = r2(50 + 34 * Math.cos(w)), rot = r2((a + 360) % 360);
      nodes.push({ id: kind.toLowerCase() + (c + 1), label: kind + (c + 1), kind, num: c + 1, color: COUL[c % 8], parent: null, cx: x, cy: y, radius: 0, speed: 0, phase: 0,
        shape: 'cercle', facing: 'fixe', rot, keys: [{ t: 0, x, y, f: { facing: 'fixe', rot } }] });
    }
    return nodes;
  }
  const neuve = (name = L(TX.neuve)) => ({ formatVersion: 'orbites-1', name, bpm: 120, meter: '2/4', loop: 8, nodes: cercle(), marks: [],
    axes: [{ id: 'centre', k: 'p', x: 50, y: 50, a: 0, ids: cercle().map(n => n.id), look: 'libre', geste: 'place' }] });   // tous liés à l'axe du milieu
  const ajoute = f => Seq.loadData(f, false);          // une figure seule s'ajoute toujours aux autres

  const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small dark'; b.id = 'sqNew'; b.setAttribute('translate', 'no');
  const nom = () => { b.textContent = '＋ ' + L(TX.neuve); b.title = L(TX.neuve); }; nom();
  id('sqSuite').before(b); b.onclick = () => ajoute(neuve());
  new MutationObserver(nom).observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'data-langue'] });

  const ex = id('sExample');
  if (ex) ex.addEventListener('change', e => {
    if (!Exemples[ex.value]) return;
    e.stopImmediatePropagation(); const f = Exemples[ex.value](); ex.value = ''; ajoute({ formatVersion: 'orbites-1', ...f });
  }, true);

  /* ---------- écouter la musique : tempo et mesure ---------- */
  /* enregistrements déjà mesurés sur le MP3 : durée en secondes, BPM, mesure */
  const CONNUS = [[219.53, 111.8, '2/4'], [186.41, 194.3, '3/4'], [141.09, 63.4, '2/4'], [171.67, 221.7, '3/4']];
  function flux(x, sr) {                               // force des attaques, 100 fois par seconde
    const N = 512, hop = Math.round(sr / 100), n = Math.max(0, Math.floor((x.length - N) / hop)), out = new Float32Array(n), re = new Float32Array(N), im = new Float32Array(N), prev = new Float32Array(N / 2);
    const win = Float32Array.from({ length: N }, (_, i) => .5 - .5 * Math.cos(2 * Math.PI * i / N));
    for (let k = 0; k < n; k++) {
      for (let i = 0; i < N; i++) { re[i] = x[k * hop + i] * win[i]; im[i] = 0; }
      for (let i = 1, j = 0; i < N; i++) { let bit = N >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { const t = re[i]; re[i] = re[j]; re[j] = t; } }
      for (let len = 2; len <= N; len <<= 1) { const ang = -2 * Math.PI / len, h = len >> 1; for (let q = 0; q < h; q++) { const c = Math.cos(ang * q), s = Math.sin(ang * q); for (let i = q; i < N; i += len) { const j = i + h, a = re[j] * c - im[j] * s, d = re[j] * s + im[j] * c; re[j] = re[i] - a; im[j] = im[i] - d; re[i] += a; im[i] += d; } } }
      let s = 0; for (let i = 1; i < N / 2; i++) { const m = Math.log1p(20 * Math.hypot(re[i], im[i])); if (m > prev[i]) s += m - prev[i]; prev[i] = m; }
      out[k] = k ? s : 0;
    }
    const W = 50, loc = new Float32Array(n); let sum = 0;     // on retire la moyenne d'une seconde
    for (let i = 0; i < n + W; i++) { if (i < n) sum += out[i]; if (i - 2 * W >= 0) sum -= out[i - 2 * W]; if (i - W >= 0) loc[i - W] = sum / (2 * W); }
    return out.map((v, i) => Math.max(0, v - loc[i]));
  }
  function analyse(x, sr) {
    const o = flux(x, sr), n = o.length, M = 1300; if (n < 1000) return null;
    const m = o.reduce((a, v) => a + v, 0) / n, ac = new Float32Array(M + 1);
    for (let l = 0; l <= M; l++) { let s = 0; for (let i = 0; i + l < n; i++) s += (o[i] - m) * (o[i + l] - m); ac[l] = s / (n - l); }
    if (!(ac[0] > 0)) return null;
    const at = l => { const i = Math.floor(l); return i >= M ? 0 : (ac[i] + (ac[i + 1] - ac[i]) * (l - i)) / ac[0]; };
    let best = null;
    for (let bpm = 55; bpm <= 200; bpm += .5) {
      const p = 6000 / bpm, s = (at(p) + at(2 * p) * .7 + at(4 * p) * .5 + at(3 * p) * .3) * Math.exp(-.5 * (Math.log2(bpm / 112) / .75) ** 2);
      if (!best || s > best.s) best = { s, p };
    }
    let p = best.p;                                     // plus précis : on regarde huit temps plus loin
    for (const k of [4, 8]) { let g = null; for (let q = p * .985; q <= p * 1.015; q += p * .0005) { const v = at(q * k); if (!g || v > g.v) g = { v, q }; } if (g.v > .03) p = g.q; }
    const trois = at(3 * p) + at(6 * p), deux = at(2 * p) + at(4 * p);
    return { bpm: Math.round(60000 / p) / 10, meter: trois > deux * 1.12 ? '3/4' : '2/4' };
  }
  async function ecoute(file) {
    const AC = window.AudioContext || window.webkitAudioContext, ac = new AC();
    let buf; try { buf = await ac.decodeAudioData(await file.arrayBuffer()); } finally { ac.close(); }
    const connu = CONNUS.find(c => Math.abs(c[0] - buf.duration) < .25);
    if (connu) return { bpm: connu[1], meter: connu[2], duree: buf.duration };
    const sr = 11025, sec = Math.min(120, buf.duration), off = new OfflineAudioContext(1, Math.ceil(sec * sr), sr), s = off.createBufferSource();
    s.buffer = buf; s.connect(off.destination); s.start();
    const r = analyse((await off.startRendering()).getChannelData(0), sr); return r && { ...r, duree: buf.duration };
  }
  const dire = (k, v = {}) => { const el = id('gdMsg'), t = L(TX[k]).replace(/\{(\w)\}/g, (_, c) => String(v[c]).replace('.', lang === 'en' ? '.' : ',')); if (el) el.textContent = t; };
  document.addEventListener('musique-ajoutee', async e => {
    const cible = Seq.project.list[Seq.project.cur], cle = cible.id; dire('ecoute');
    let r = null; try { r = await ecoute(e.detail); } catch (_) {}
    if (!r) return dire('rate');
    const ici = Seq.project.list[Seq.project.cur]; if (!ici || ici.id !== cle) return;
    const v = { b: r.bpm, m: r.meter };
    if (fig.nodes.some(n => n.keys && n.keys.length > 1)) return dire('garde', v);
    Horloge.rebase(); const f = JSON.parse(JSON.stringify(fig)); f.bpm = r.bpm; f.meter = r.meter; f.loop = Math.max(1, Math.ceil(Temps.secToMeas(r.duree, f)));
    if (f.name === L(TX.neuve)) f.name = e.detail.name.replace(/\.[^.]+$/, '');
    setFigure(f); Hist.commit(); Seq.render(); dire('mis', v);
  });
  Choreo.Danses = { cercle, neuve, ajoute, analyse };
})();
