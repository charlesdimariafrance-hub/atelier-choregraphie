/* AUTOUR DU PLAN : les boutons à gauche et à droite du diagramme, le cadre de sélection,
   les axes et les murs. Absent du lecteur.
   fig.axes = [{ id, k: 'p' (point) | 'm' (mur), x, y, a (angle du mur, degrés), ids (danseurs liés),
                 look: 'libre'|'face'|'dos'|'gauche'|'droit', geste: 'place'|'miroir'|'seul' }]
   Guider un danseur lié fait bouger tous les autres (voir rec.suite dans l'éditeur). */
(function () {
  if (window.__lecteur || !window.Choreo || !Choreo.Mouv) return;
  const id = x => document.getElementById(x), D = Math.PI / 180, r2 = v => Math.round(v * 100) / 100, cl = v => Math.max(0, Math.min(100, v));
  const deg = v => ((v % 360) + 360) % 360, isP = n => n && (n.kind === 'H' || n.kind === 'D'), pions = () => fig.nodes.filter(isP);
  const TX = {
    titre: ['Sélection et axe', 'Selección y eje', 'Selection and axis'], sel: ['Sélectionner', 'Seleccionar', 'Select'], axe: ['Placer un axe', 'Poner un eje', 'Place an axis'], mur: ['Placer un mur', 'Poner una pared', 'Place a wall'],
    lier: ['Lier les danseurs choisis', 'Unir los bailarines elegidos', 'Link the chosen dancers'], regard: ['Regard', 'Mirada', 'Facing'], geste: ['Les autres', 'Los demás', 'The others'],
    rien: ['Désélectionner', 'Deseleccionar', 'Deselect'], seulD: ['Seul le danseur que tu tiens bouge.', 'Solo se mueve el bailarín que sostienes.', 'Only the dancer you hold moves.'],
    libre: ['libre', 'libre', 'free'], face: ['tête vers l’axe', 'cara hacia el eje', 'face to the axis'], dos: ['dos vers l’axe', 'espalda hacia el eje', 'back to the axis'], gauche: ['flanc gauche vers l’axe', 'lado izquierdo hacia el eje', 'left side to the axis'], droit: ['flanc droit vers l’axe', 'lado derecho hacia el eje', 'right side to the axis'],
    place: ['même geste, chacun de sa place', 'mismo gesto, cada uno desde su lugar', 'same move, each from their place'], miroir: ['en miroir', 'en espejo', 'mirrored'], seul: ['ne bougent pas', 'no se mueven', 'do not move'],
    nA: ['Axe', 'Eje', 'Axis'], nM: ['Mur', 'Pared', 'Wall'], suppr: ['Enlever', 'Quitar', 'Remove'], tour: ['Tourner le mur', 'Girar la pared', 'Turn the wall'],
    m1: ['Tire un cadre autour des danseurs.', 'Arrastra un marco alrededor de los bailarines.', 'Drag a box around the dancers.'], m2: ['Clique sur le plan pour poser l’axe.', 'Haz clic en el plano para poner el eje.', 'Click the plan to place the axis.'], m3: ['Clique sur le plan pour poser le mur.', 'Haz clic en el plano para poner la pared.', 'Click the plan to place the wall.'],
    m4: ['Maintenant, tire un cadre autour des danseurs à lier.', 'Ahora arrastra un marco alrededor de los bailarines que quieres unir.', 'Now drag a box around the dancers to link.'], lies: ['{n} danseurs liés. Guide l’un d’eux.', '{n} bailarines unidos. Guía a uno de ellos.', '{n} dancers linked. Lead one of them.'], choisis: ['{n} danseurs choisis.', '{n} bailarines elegidos.', '{n} dancers chosen.'], zero: ['Choisis d’abord des danseurs.', 'Elige primero a los bailarines.', 'Choose dancers first.']
  };
  const t = (k, n) => TX[k][{ fr: 0, es: 1, en: 2 }[lang] || 0].replace('{n}', n);
  const axes = () => fig.axes || (fig.axes = []);
  let actif = null, mode = null, apres = null;             // mode : null | 'sel' | 'p' | 'm' ; apres : axe à lier après la sélection
  const courant = () => axes().find(a => a.id === actif) || null;
  const axeDe = nid => axes().find(a => a.ids.includes(nid)) || null;

  /* ---------- géométrie ---------- */
  const pied = (a, p) => { if (a.k === 'p') return { x: a.x, y: a.y }; const ux = Math.cos(a.a * D), uy = Math.sin(a.a * D), s = (p.x - a.x) * ux + (p.y - a.y) * uy; return { x: a.x + ux * s, y: a.y + uy * s }; };
  const cote = (a, p) => Math.sign((p.x - a.x) * -Math.sin(a.a * D) + (p.y - a.y) * Math.cos(a.a * D)) || 1;
  const cap = (p, q) => deg(Math.atan2(q.x - p.x, -(q.y - p.y)) / D);      // direction p → q, même mesure que le nez
  function regard(a, p, h) {
    if (!a || a.look === 'libre') return h;
    const q = pied(a, p); if (Math.hypot(q.x - p.x, q.y - p.y) < .05) return h;
    return deg(cap(p, q) + { face: 0, dos: 180, gauche: 90, droit: -90 }[a.look]);
  }
  const posA = (n, tt) => { const I = Rendu.instById && Rendu.instById.get(n.id), q = I ? Modele.placeAll(fig, [I], tt).get(n.id) : Modele.computeAll(fig, tt).get(n.id); return { x: q.x, y: q.y, h: Number.isFinite(q.rot) ? q.rot : n.rot || 0 }; };
  /* le geste du danseur i, vu depuis la place du danseur j */
  function lien(a, i, j) {
    if (!a) return p => ({ x: j.x + p.x - i.x, y: j.y + p.y - i.y, h: deg(j.h + p.h - i.h) });
    if (a.k === 'm') {
      const m = cote(a, i) !== cote(a, j) && a.geste === 'miroir', c = Math.cos(2 * a.a * D), s = Math.sin(2 * a.a * D);
      return p => { const dx = p.x - i.x, dy = p.y - i.y, d = p.h - i.h; return m ? { x: j.x + dx * c + dy * s, y: j.y + dx * s - dy * c, h: deg(j.h - d) } : { x: j.x + dx, y: j.y + dy, h: deg(j.h + d) }; };
    }
    const ti = Math.atan2(i.y - a.y, i.x - a.x), tj = Math.atan2(j.y - a.y, j.x - a.x), ri = Math.hypot(i.x - a.x, i.y - a.y), rj = Math.hypot(j.x - a.x, j.y - a.y), z = ri > .5 ? rj / ri : 1;
    return p => { const dx = p.x - a.x, dy = p.y - a.y, r = Math.hypot(dx, dy) * z, w = Math.atan2(dy, dx), m = a.geste === 'miroir', v = m ? ti + tj - w : w + tj - ti;
      return { x: a.x + r * Math.cos(v), y: a.y + r * Math.sin(v), h: deg(j.h + (m ? -1 : 1) * (p.h - i.h)) }; };
  }
  /* appelé par « Guider » : qui suit, et comment. Cavaliers avec cavaliers, dames avec dames ;
     « Bouger le couple » allumé : le couple guidé sert de modèle aux autres couples. */
  function suite(n, tt, couple) {
    /* sans sélection, seul le danseur tenu bouge (et son partenaire si « Bouger le couple » est allumé) */
    const a = axeDe(n.id), Q = Choreo.Mouv.QS; if (!Q.has(n.id)) return null;
    const L = (a ? a.ids.map(byId) : pions()).filter(m => isP(m) && m.id !== n.id && (couple && m.num === n.num || !(a && a.geste === 'seul') && Q.has(m.id))), i = posA(n, tt), out = new Map(), pt = couple && L.find(m => m.num === n.num);
    const seulDuRole = !a || !L.some(m => m.kind === n.kind);
    let rigide = null;
    if (pt) { const q = posA(pt, tt); rigide = p => { const d = (p.h - i.h) * D, ox = q.x - i.x, oy = q.y - i.y; return { x: p.x + ox * Math.cos(d) - oy * Math.sin(d), y: p.y + ox * Math.sin(d) + oy * Math.cos(d), h: deg(q.h + p.h - i.h) }; }; out.set(pt.id, rigide); }
    for (const m of L) {
      if (m === pt) continue;
      if (m.kind === n.kind || seulDuRole && !pt) out.set(m.id, lien(a, i, posA(m, tt)));
      else if (rigide) { const f = lien(a, posA(pt, tt), posA(m, tt)); out.set(m.id, p => f(rigide(p))); }
    }
    return { ids: out, image: (mid, p) => { const q = out.get(mid)(p); q.x = cl(q.x); q.y = cl(q.y); q.h = regard(a, q, q.h); return q; } };
  }
  /* pour les commandes toutes prêtes : l'axe commun à tous les danseurs choisis */
  const pour = list => { const a = list.length && axeDe(list[0]); return a && list.every(x => a.ids.includes(x)) ? a : null; };
  /* après une commande : le regard suit l'axe pendant tout le mouvement */
  function regarder(a, list, t0, t1) {
    if (!a || a.look === 'libre') return;
    const pas = 1 / 8, N = Math.max(1, Math.ceil((t1 - t0) / pas - 1e-6));
    const S = Array.from({ length: t1 > t0 ? N + 1 : 1 }, (_, k) => Math.min(t1, t0 + k * pas)).map(tt => [tt, Modele.computeAll(fig, tt)]);
    const F = new Map(list.map(x => [x, S.map(([tt, P]) => { const p = P.get(x); return { t: Math.round(tt * 1e4) / 1e4, x: r2(p.x), y: r2(p.y), f: { facing: 'fixe', rot: Math.round(regard(a, p, 0) * 10) / 10 } }; })]));
    for (const [x, K] of F) { const n = byId(x); if (!n.keys) { const p = K[0]; n.keys = [{ t: 0, x: p.x, y: p.y }]; n.radius = 0; n.speed = 0; n.parent = null; }
      n.keys = n.keys.filter(k => k.t < t0 - 1e-4 || k.t > t1 + 1e-4).concat(K).sort((u, v) => u.t - v.t); }
  }
  Choreo.Axe = { suite, pour, regarder, regard: (n, p, h) => regard(axeDe(n.id), p, h) };

  /* ---------- les boutons autour du plan ---------- */
  const css = document.createElement('style');
  css.textContent = `
main{max-width:1760px}
#sExample{max-width:100%;min-width:0}
body.simple .rail .kbd{display:none}
body.simple header{padding:8px 20px 10px}
body.simple header p{display:none}
body.simple header h1{font-size:26px;margin:2px 0}
body.simple .drawbar,body.simple .toggles{display:inline-flex;margin:0 16px 8px 0;vertical-align:middle}
#plateau{display:grid;gap:12px;grid-template-columns:minmax(0,1fr);align-items:start}
#plateau>.boardwrap{width:100%;order:0}
.rail{min-width:0;display:flex;flex-direction:column;gap:8px}
.rail>*{margin:0!important}
.rail #guideCard>.hint{display:none}
.rail .btn.small,.rail .btn{white-space:normal;text-align:left}
#axCard{border:1px solid var(--ink);border-radius:4px;padding:8px 10px;background:#fff;font-size:12px}
#axCard h3{margin:0 0 6px}
#axCard .row{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;align-items:center}
#axCard label{display:flex;flex-direction:column;gap:3px;margin-top:6px;color:var(--muted)}
#axCard select{width:100%;font-size:12px}
#axCard .on{background:var(--red);border-color:var(--red);color:#fff}
#axMsg{color:var(--red);font-weight:600;margin-top:6px;min-height:1em}
#gAxes .ax{cursor:move}
#gAxes .prise{fill:transparent;stroke:transparent}
#board.cadre{cursor:crosshair}
#axCadre{fill:rgba(168,38,47,.08);stroke:#A8262F;stroke-width:.35;stroke-dasharray:1 .7;pointer-events:none}
@media (min-width:921px){main{grid-template-columns:minmax(0,1fr) 280px}}
@media (min-width:1160px){
  #plateau{grid-template-columns:204px minmax(0,1fr) 226px}
  #plateau>.boardwrap{max-width:min(100%,max(420px,calc(100vh - 170px)))}
  .rail{max-height:max(460px,calc(100vh - 150px));overflow:auto;scrollbar-width:thin}
  #railG{order:-1}
  .rail #mvCard .mlbl{width:100%}
  .rail #mvCard select{max-width:100%}
  body.simple .card>.note{display:none}
}`;
  document.head.appendChild(css);
  const ax = document.createElement('div'); ax.id = 'axCard'; ax.setAttribute('translate', 'no');
  const bw = document.querySelector('.boardwrap'), pl = document.createElement('div'), G = document.createElement('div'), Dr = document.createElement('div');
  pl.id = 'plateau'; G.id = 'railG'; Dr.id = 'railD'; G.className = Dr.className = 'rail';
  bw.before(pl); pl.append(G, bw, Dr);
  const annul = document.createElement('div'); annul.className = 'row'; annul.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap'; annul.append(id('bUndo'), id('bRedo'));
  G.append(annul, ax, ...['guideCard', 'pionRow', 'keyBar'].map(id).filter(Boolean)); Dr.append(id('mvCard'));

  function peindre() {
    const a = courant(), n = { p: 0, m: 0 };
    ax.innerHTML = `<h3></h3><div class="row"><button type="button" class="btn small" id="axSel"></button><button type="button" class="btn small" id="axRien"></button><button type="button" class="btn small" id="axP"></button><button type="button" class="btn small" id="axM"></button></div>
      <div class="row" id="axListe"></div><div id="axReg"${a ? '' : ' hidden'}><button type="button" class="btn small dark" id="axLier" style="margin-top:6px"></button>
      <label><span id="axL1"></span><select id="axLook"></select></label><label><span id="axL2"></span><select id="axGeste"></select></label>
      <div class="row"><button type="button" class="btn small" id="axT1">⟲</button><button type="button" class="btn small" id="axT2">⟳</button><button type="button" class="btn small" id="axDel"></button></div></div><div id="axMsg" aria-live="polite"></div>`;
    ax.querySelector('h3').textContent = t('titre');
    for (const [b, k, ic, m] of [['axSel', 'sel', '▭ ', 'sel'], ['axP', 'axe', '⊕ ', 'p'], ['axM', 'mur', '▮ ', 'm']]) { const e = id(b); e.textContent = ic + t(k); e.classList.toggle('on', mode === m); e.onclick = () => regler(mode === m ? null : m); }
    for (const o of axes()) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn small' + (o.id === actif ? ' dark' : ''); b.textContent = t(o.k === 'p' ? 'nA' : 'nM') + ' ' + (++n[o.k]) + ' · ' + o.ids.length;
      b.onclick = () => { actif = o.id === actif ? null : o.id; peindre(); }; id('axListe').append(b); }
    id('axRien').textContent = '✕ ' + t('rien'); id('axRien').onclick = () => { regler(null); Choreo.Mouv.setQS([]); dire(t('seulD')); };
    if (!a) return;
    id('axLier').textContent = '🔗 ' + t('lier'); id('axL1').textContent = t('regard'); id('axL2').textContent = t('geste'); id('axDel').textContent = '✕ ' + t('suppr');
    const opt = (s, ks, v) => ks.forEach(k => { const o = document.createElement('option'); o.value = k; o.textContent = t(k); o.selected = k === v; s.append(o); });
    opt(id('axLook'), ['libre', 'face', 'dos', 'gauche', 'droit'], a.look); opt(id('axGeste'), ['place', 'miroir', 'seul'], a.geste);
    id('axLier').onclick = () => { const Q = [...Choreo.Mouv.QS]; Q.length ? lier(a, Q) : dire(t('zero')); };
    id('axLook').onchange = e => { a.look = e.target.value; const tt = Math.min(Math.round(Horloge.t() * 16) / 16, fig.loop); regarder(a, a.ids.filter(byId), tt, tt); garder(); };
    id('axGeste').onchange = e => { a.geste = e.target.value; garder(); };
    id('axDel').onclick = () => { fig.axes = axes().filter(o => o !== a); actif = null; Choreo.Mouv.setQS([]); garder(); dire(t('seulD')); };
    for (const [b, s] of [['axT1', -15], ['axT2', 15]]) { id(b).hidden = a.k === 'p'; id(b).title = t('tour'); id(b).onclick = () => { a.a = deg(a.a + s); garder(); }; }
  }
  function dire(x) { const m = id('axMsg'); if (m) m.textContent = x; }
  function garder() { const k = selId; setFigure(JSON.parse(JSON.stringify(fig))); if (k && byId(k)) select(k); Hist.commit(); Rendu.dirty = true; peindre(); }
  function lier(a, ids) { axes().forEach(o => { o.ids = o.ids.filter(x => !ids.includes(x)); }); a.ids = ids.slice(); actif = a.id; garder(); dire(t('lies', ids.length)); }
  function regler(m) { mode = m; if (m !== 'sel') apres = null; id('board').classList.toggle('cadre', Boolean(m)); peindre(); dire(m ? t({ sel: 'm1', p: 'm2', m: 'm3' }[m]) : ''); }

  /* ---------- souris, stylet, doigt : avant « Guider » ---------- */
  const gA = document.createElementNS(SVGNS, 'g'); gA.id = 'gAxes';
  let geste = null;
  const stopE = e => { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); };
  window.addEventListener('pointerdown', e => {
    if (e.button > 0 || !board.contains(e.target)) return;
    const p = svgPoint(e), prise = !mode && e.target.closest('[data-axe]');
    if (mode === 'p' || mode === 'm') {
      stopE(e); const a = { id: 'a' + Date.now().toString(36), k: mode, x: r2(cl(p.x)), y: r2(cl(p.y)), a: 0, ids: [], look: 'libre', geste: mode === 'm' ? 'miroir' : 'place' };
      axes().push(a); actif = a.id; const Q = [...Choreo.Mouv.QS];
      if (Q.length) { regler(null); lier(a, Q); } else { garder(); regler('sel'); apres = a.id; dire(t('m4')); }
      geste = { rien: true }; return;
    }
    if (mode === 'sel') { stopE(e); geste = { x: p.x, y: p.y, plus: e.shiftKey, r: mk('rect', { id: 'axCadre' }, id('gView')) }; }
    else if (prise) { stopE(e); const a = axes().find(o => o.id === prise.dataset.axe); if (!a) return; geste = { a, dx: a.x - p.x, dy: a.y - p.y }; if (actif !== a.id) { actif = a.id; peindre(); } }
  }, true);
  window.addEventListener('pointermove', e => {
    if (!geste) return; stopE(e); const p = svgPoint(e);
    if (geste.r) { geste.x2 = p.x; geste.y2 = p.y; for (const [k, v] of [['x', Math.min(geste.x, p.x)], ['y', Math.min(geste.y, p.y)], ['width', Math.abs(p.x - geste.x)], ['height', Math.abs(p.y - geste.y)]]) geste.r.setAttribute(k, v); }
    else if (geste.a) { geste.a.x = r2(cl(p.x + geste.dx)); geste.a.y = r2(cl(p.y + geste.dy)); geste.bouge = true; Rendu.dirty = true; }
  }, true);
  function fin(e) {
    if (!geste) return; stopE(e); const g = geste; geste = null;
    if (g.a) { if (g.bouge) garder(); return; }
    if (!g.r) return; g.r.remove(); if (g.x2 === undefined) return;
    const P = Modele.computeAll(fig, Horloge.t()), x0 = Math.min(g.x, g.x2), x1 = Math.max(g.x, g.x2), y0 = Math.min(g.y, g.y2), y1 = Math.max(g.y, g.y2);
    const ids = pions().filter(n => { const q = P.get(n.id); return q.x >= x0 && q.x <= x1 && q.y >= y0 && q.y <= y1; }).map(n => n.id);
    const tous = g.plus ? [...new Set([...Choreo.Mouv.QS, ...ids])] : ids; Choreo.Mouv.setQS(tous);
    const a = axes().find(o => o.id === apres); if (!tous.length) return;
    regler(null); if (a) lier(a, tous); else dire(t('choisis', tous.length));
  }
  window.addEventListener('pointerup', fin, true); window.addEventListener('pointercancel', fin, true);
  window.addEventListener('keydown', e => { if (e.key === 'Escape' && mode) { stopE(e); regler(null); } }, true);

  /* ---------- dessin ---------- */
  const _frame = Rendu.frame;
  Rendu.frame = function (tt) {
    _frame.apply(this, arguments);
    if (!gA.isConnected) id('gNodes').before(gA);
    gA.textContent = ''; if (!axes().length) return;
    const P = Modele.computeAll(fig, tt);
    for (const a of axes()) {
      const on = a.id === actif, c = on ? '#A8262F' : '#5A6880', ux = Math.cos(a.a * D) * 150, uy = Math.sin(a.a * D) * 150;
      if (on) for (const x of a.ids) { const p = P.get(x); if (p) { const q = pied(a, p); mk('line', { x1: p.x, y1: p.y, x2: q.x, y2: q.y, stroke: c, 'stroke-width': .18, 'stroke-dasharray': '.8 .8', opacity: .6 }, gA); } }
      const g = mk('g', { class: 'ax', 'data-axe': a.id }, gA);
      if (a.k === 'm') { mk('line', { x1: a.x - ux, y1: a.y - uy, x2: a.x + ux, y2: a.y + uy, stroke: c, 'stroke-width': .9 }, g); mk('line', { class: 'prise', x1: a.x - ux, y1: a.y - uy, x2: a.x + ux, y2: a.y + uy, 'stroke-width': 4 }, g); }
      else { mk('circle', { cx: a.x, cy: a.y, r: 1.5, fill: '#fff', stroke: c, 'stroke-width': .5 }, g); mk('path', { d: `M${a.x - 3} ${a.y}H${a.x + 3}M${a.x} ${a.y - 3}V${a.y + 3}`, stroke: c, 'stroke-width': .4 }, g); mk('circle', { class: 'prise', cx: a.x, cy: a.y, r: 3.4 }, g); }
    }
  };
  const _sf = setFigure; setFigure = function () { _sf.apply(this, arguments); if (!courant()) actif = axes().length ? axes()[0].id : null; if (!geste) peindre(); };
  new MutationObserver(peindre).observe(document.documentElement, { attributes: true, attributeFilter: ['lang', 'data-langue'] });
  peindre(); Rendu.dirty = true;
})();
