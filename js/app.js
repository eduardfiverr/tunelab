/* TuneLab - application : etat, vues, actions. */
(function () {
  'use strict';
  const D = TLData, TL_ = TL, TLC = TLCoach, DR = TLDraw;
  const { ENG, PART, CAR, PEDAL } = TL_;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const eur = n => Math.round(n).toLocaleString('fr-FR') + ' €';
  const N0 = v => Math.round(v);
  const clone = o => JSON.parse(JSON.stringify(o));

  /* ------------------------------------------------------------ etat */
  const KEY = 'tunelab.v1';
  const fresh = () => ({ mode: 'train', train: { carId: 'golf7', cars: {}, hist: [], pedal: 100, stageSel: 1, done: {} }, career: { carId: 'golf7', cars: {}, hist: [], pedal: 100, money: 2500, owned: ['golf7', 'mx5'], stage: {}, done: {} } });
  let S; try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { S = fresh(); }
  if (!S.train || !S.career) S = fresh();
  let saveT = 0; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { } }, 250); };
  const P = () => S[S.mode], career = () => S.mode === 'career';
  const car = () => CAR[P().carId];
  function cs(id) {
    id = id || P().carId; const p = P();
    if (!p.cars[id]) { const c = CAR[id]; p.cars[id] = { engine: c.engine, parts: [], maps: TL_.stockMaps(ENG[c.engine]) }; }
    return p.cars[id];
  }
  let cache = {};
  const touch = () => { cache = {}; };
  const cfg = () => cache.cfg || (cache.cfg = TL_.makeCfg(car(), cs().engine, cs().parts));
  function stockRes(pedal) {
    const k = P().carId + ':' + pedal; if (!cache.stock) cache.stock = {};
    if (!cache.stock[k]) { const c = car(), e = ENG[c.engine]; cache.stock[k] = TL_.simulate(TL_.makeCfg(c, c.engine, []), TL_.stockMaps(e), pedal); }
    return cache.stock[k];
  }
  const unlocked = () => (career() ? (P().stage[P().carId] || 1) : 9);
  const curStage = () => (career() ? Math.min(5, P().stage[P().carId] || 1) : (P().stageSel || 1));
  const stEng = () => ENG[cs().engine];
  const stageCtx = () => { const n = curStage(); return { stage: n, target: TLC.gainTarget(stEng(), n) }; };
  const carPrice = c => Math.round(ENG[c.engine].P * 55 / 100) * 100;

  /* ------------------------------------------------------------ run / replay */
  const run = { cur: null, last: null, hist: null, anim: null, scrub: null, live: { rpm: 0, b: 1, egt: 300, smoke: 0, hp: 0, nm: 0 }, fresh: false };
  const scene = DR.makeScene($('#scene'));

  function seriesOf(r) { return r; }
  function startPull() {
    if (run.anim) { stopAnim(true); return; }
    const c = cfg(), k = cs(), pedal = P().pedal;
    const res = TL_.simulate(c, k.maps, pedal), stock = stockRes(pedal), sc = stageCtx();
    res.grade = TLC.grade(c, res, stock, sc); res.coach = TLC.coach(c, k.maps, res, stock, sc); res.stage = sc.stage; res.carId = P().carId;
    if (run.cur) run.last = run.cur;
    run.cur = null; run.pending = res; run.hist = null; $('#lg-hist').hidden = true;
    scene.reset(); play(res, false);
  }
  function play(res, replay) {
    run.anim = { res, t0: performance.now(), replay: !!replay, i: 0 };
    if (!replay) run.cur = null; run.shown = res; run.scrub = null;
    $('#run').classList.add('stop'); $('#run-label').textContent = 'Arreter'; $('#sheet').hidden = true;
    if (replay) go('dyno');
  }
  function stopAnim(skip) {
    const a = run.anim; if (!a) return; run.anim = null;
    $('#run').classList.remove('stop'); $('#run-label').textContent = "Lancer l'essai";
    run.live = { rpm: 0, b: 1, egt: 300, smoke: 0 };
    if (!a.replay) { run.cur = a.res; finishPull(a.res); }
    drawAll(); renderSheet();
  }
  function finishPull(res) {
    const c = cfg(), p = P(), car_ = car(), eng = ENG[cs().engine];
    const step = 4, sr = { rpm: [], hp: [], nm: [], b: [], egt: [], smoke: [] };
    for (let i = 0; i < res.n; i += step) { Object.keys(sr).forEach(q => sr[q].push(+res[q][i].toFixed(q === 'b' ? 2 : 1))); }
    p.hist.unshift({ id: Date.now(), carId: p.carId, label: car_.brand + ' ' + car_.model, engine: eng.name, parts: cs().parts.length, pedal: res.pedal, hp: res.sum.hp, hpRpm: res.sum.hpRpm, nm: res.sum.nm, nmRpm: res.sum.nmRpm, grade: { score: res.grade.score, letter: res.grade.letter }, level: res.sum.level, stage: res.stage, mode: S.mode, series: sr });
    if (p.hist.length > 40) p.hist.length = 40;
    stageCheck(res);
    save();
  }
  function stageCheck(res) {
    const p = P(), n = curStage(), eng = stEng(), target = TLC.gainTarget(eng, n);
    if (res.pedal !== 100) return;
    const gain = res.sum.hp / stockRes(100).sum.hp - 1;
    if (gain >= target * 0.97 && res.sum.level < 2) {
      const key = p.carId + ':' + n;
      if (career()) {
        if (!p.done[key]) { const pay = Math.round(D.STAGES[n - 1].pay * (0.8 + 0.4 * res.grade.score / 20) / 50) * 50; p.done[key] = res.grade.score; p.money += pay; if (n < 5) p.stage[p.carId] = n + 1; toast('Stage ' + n + ' reussi ! +' + eur(pay)); renderHeader(); }
      } else if (!p.done[key]) { p.done[key] = res.grade.score; toast('Objectif du Stage ' + n + ' atteint'); }
    }
  }

  /* ------------------------------------------------------------ vues / navigation */
  function go(view, mapId) {
    document.body.dataset.view = view; $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.view === view));
    if (mapId) S.mapId = mapId;
    renderView(view); window.scrollTo({ top: 0 });
  }
  function renderView(v) {
    v = v || document.body.dataset.view;
    ({ dyno: renderDyno, maps: renderMaps, parts: renderParts, garage: renderGarage, stages: renderStages, hist: renderHist }[v] || (() => { }))();
  }
  function renderHeader() {
    $('#mode').value = S.mode; const m = $('#money'); m.hidden = !career(); m.textContent = eur(P().money || 0);
  }
  function renderAll() { touch(); renderHeader(); renderView(); }

  /* ------------------------------------------------------------ BANC */
  const LAMPS = [['egt', 'EGT', 'egt'], ['smoke', 'FUMEE', 'smoke_v'], ['pcp', 'PRESSION', 'pcp'], ['knock', 'CLIQUETIS', 'knock'], ['lean', 'RICHESSE', 'lambda'], ['turbo', 'TURBO', 'turbo_v'], ['clutch', 'EMBRAYAGE', 'clutch_v'], ['gear', 'BOITE', 'clutch_v']];
  function renderDyno() {
    const c = cfg(), cr = car(), k = cs(), eng = c.eng;
    $('#car-name').textContent = cr.brand + ' ' + cr.model;
    $('#eng-name').textContent = eng.name + ' · ' + (c.c.diesel ? 'diesel' : 'essence') + ' · ' + (c.turbo ? 'turbo' : 'atmo');
    const nb = k.parts.length; $('#parts-tag').textContent = nb ? nb + ' piece' + (nb > 1 ? 's' : '') + ' montee' + (nb > 1 ? 's' : '') : 'Pieces d\'origine';
    const n = curStage(), t = TLC.gainTarget(stEng(), n), done = P().done[P().carId + ':' + n];
    $('#jobbar').innerHTML = '<b>Stage ' + n + '</b><span>objectif : +' + N0(t * 100) + ' % de puissance</span>' + (done !== undefined ? '<span class="chip ok">reussi</span>' : '<span class="chip acc">en cours</span>');
    $$('#pedal button').forEach(b => b.classList.toggle('on', +b.dataset.pedal === P().pedal));
    $('#lg-last').hidden = !run.last;
    drawAll(); renderSheet();
  }
  function lampsHtml(res, i) {
    const c = cfg(), out = []; let fl = res && res.sum ? res.sum.flags : null;
    LAMPS.forEach(([key, lab, g]) => {
      if (c.c.diesel && (key === 'knock' || key === 'lean')) return; if (!c.c.diesel && (key === 'smoke' || key === 'pcp')) return; if (!c.turbo && key === 'turbo') return;
      const lv = fl ? fl[key] : 0; out.push('<button type="button" class="lamp' + (lv === 2 ? ' r' : lv === 1 ? ' w' : '') + '" data-g="' + g + '" aria-label="' + lab + ' : ce que ca veut dire">' + lab + '</button>');
    });
    return out.join('');
  }
  function curSeries() { return (run.anim ? run.shown : run.cur) || null; }
  function drawAll() {
    const res = curSeries(), pedal = P().pedal, st = stockRes(pedal);
    const lo = st.lo, hi = Math.max(st.hi, res ? res.hi : 0, run.last ? run.last.hi : 0);
    const upto = run.anim ? run.anim.i + 1 : undefined;
    let scrub = run.scrub; if (scrub != null && res) scrub = Math.min(scrub, res.rpm.length - 1);
    DR.drawGraph($('#graph'), { stock: st, cur: res, last: run.last, hist: run.hist, upto, scrub, lo, hi });
    $('#lamps').innerHTML = lampsHtml(res && !run.anim ? res : null);
    updateReadout(res, scrub);
    renderChain(res, scrub);
  }
  function updateReadout(res, scrub) {
    const st = stockRes(P().pedal), ref = res && !run.anim ? res : null;
    let hp, nm;
    if (run.anim && res) { const i = run.anim.i; hp = Math.max(...res.hp.slice(0, i + 1)); nm = Math.max(...res.nm.slice(0, i + 1)); }
    else if (res && res.sum) { hp = res.sum.hp; nm = res.sum.nm; } else { hp = st.sum.hp; nm = st.sum.nm; }
    $('#ro-hp').textContent = N0(hp); $('#ro-nm').textContent = N0(nm);
    let line;
    if (run.anim) line = 'Essai en cours : ' + N0(run.live.rpm) + ' tr/min';
    else if (res && res.sum) { const d = res.sum.hp / st.sum.hp - 1; line = 'Dernier essai : ' + (d >= 0 ? '+' : '') + N0(d * 100) + ' % de puissance par rapport a l\'origine (' + N0(st.sum.hp) + ' ch, ' + N0(st.sum.nm) + ' Nm).'; }
    else line = 'Origine : ' + N0(st.sum.hp) + ' ch, ' + N0(st.sum.nm) + ' Nm. Regle les cartes ou monte des pieces, puis lance un essai.';
    $('#ro-line').textContent = line;
  }
  function renderChain(res, scrub) {
    const c = cfg(); res = res && res.fWish ? res : stockRes(P().pedal); let i;
    if (run.anim && res === run.shown) i = run.anim.i; else if (scrub != null) i = scrub; else i = res.sum ? res.sum.iNm : 0;
    i = Math.max(0, Math.min(res.rpm.length - 1, i));
    const rows = [['Demande conducteur', res.fWish[i]], ['Limiteur de couple', res.fTq[i]], [c.c.diesel ? 'Limiteur de fumee' : 'Air disponible', res.fAir[i]], ['Injecteurs / pompe', res.fInj[i]]];
    const mx = Math.max(...rows.map(r => r[1])) * 1.05, win = res.lim[i];
    $('#chain-rows').innerHTML = rows.map((r, k) => '<div class="cr' + (k === win ? ' win' : '') + '"><span>' + r[0] + '</span><div class="bar-b"><i style="width:' + Math.min(100, r[1] / mx * 100) + '%"></i></div><b>' + r[1].toFixed(1) + '</b></div>').join('');
    $('#chain-at').textContent = 'a ' + N0(res.rpm[i]) + ' tr/min · ' + N0(res.nm[i]) + ' Nm · ' + N0(res.hp[i]) + ' ch';
    const flc = (v, a, r) => (v > r ? 'r' : v > a ? 'w' : ''), b = res.b[i];
    const items = [];
    if (c.turbo) items.push(['PRESSION TURBO bar', b.toFixed(2), Math.min(100, (b - 1) / 2.4 * 100), flc(b, c.prMax, c.prMax * 1.08)]);
    items.push(['EGT °C', N0(res.egt[i]), Math.min(100, (res.egt[i] - 300) / (c.egtR - 300 + 100) * 100), flc(res.egt[i], c.egtA, c.egtR)]);
    if (c.c.diesel) { items.push(['FUMEE %', N0(res.smoke[i]), Math.min(100, res.smoke[i]), flc(res.smoke[i], 35, 60)]); items.push(['PRESSION CYLINDRE bar', N0(res.pcp[i]), Math.min(100, res.pcp[i] / (c.pcpMax + 20) * 100), flc(res.pcp[i], c.pcpMax - 15, c.pcpMax)]); }
    else { items.push(['MARGE CLIQUETIS °', (res.kla[i] - res.timing[i]).toFixed(1), Math.max(0, Math.min(100, 50 + (res.kla[i] - res.timing[i]) * 6)), (res.sev[i] > 2.5 ? 'r' : res.sev[i] > 0.3 ? 'w' : '')]); items.push(['RICHESSE lambda', res.lam[i].toFixed(2), Math.min(100, (res.lam[i] - 0.7) / 0.5 * 100), res.lam[i] > 1.1 ? 'r' : res.lam[i] > 1.03 ? 'w' : '']); }
    $('#mini').innerHTML = items.map(m => '<div class="mini-item"><span>' + m[0] + '</span><b>' + m[1] + '</b><div class="meter"><i class="' + m[3] + '" style="width:' + Math.max(2, m[2]) + '%"></i></div></div>').join('');
    // bande des limiteurs
    const bins = 36, cnt = Array.from({ length: bins }, () => [0, 0, 0, 0]);
    res.rpm.forEach((r, q) => { const bi = Math.min(bins - 1, Math.floor((r - res.lo) / (res.hi - res.lo) * bins)); cnt[bi][res.lim[q]]++; });
    $('#strip').innerHTML = cnt.map(a => '<i class="lim' + a.indexOf(Math.max(...a)) + '" style="width:' + 100 / bins + '%"></i>').join('');
    $('#strip-leg').innerHTML = '<span class="lg"><i class="sw lim0"></i>Pedale</span><span class="lg"><i class="sw lim1"></i>Limiteur couple</span><span class="lg"><i class="sw lim2"></i>' + (c.c.diesel ? 'Fumee' : 'Air') + '</span><span class="lg"><i class="sw lim3"></i>Injecteurs</span>';
  }
  function renderSheet() {
    const el = $('#sheet'), res = run.cur; if (!res || run.anim || !res.sum || !res.grade) { el.hidden = true; return; }
    const st = stockRes(res.pedal).sum, s = res.sum, g = res.grade, c = cfg(), pc = (v, w) => (v / w - 1) * 100;
    const row = (lab, v, o, unit, dec) => '<tr><td>' + lab + '</td><td>' + (v === null ? '-' : v.toFixed(dec || 0) + ' ' + unit) + '</td><td class="' + (o === null ? '' : o >= 0 ? 'up' : 'dn') + '">' + (o === null ? '' : (o >= 0 ? '+' : '') + o.toFixed(0) + ' %') + '</td></tr>';
    const names = { egt: 'EGT', smoke: 'Fumee', pcp: 'Pression cylindre', knock: 'Cliquetis', turbo: 'Turbo', clutch: 'Embrayage', gear: 'Boite', lean: 'Melange pauvre' };
    const chips = Object.keys(s.flags).filter(k => s.flags[k]).map(k => '<span class="chip ' + (s.flags[k] === 2 ? 'bad' : 'warn') + '">' + names[k] + '</span>').join('') || '<span class="chip ok">Aucun voyant</span>';
    el.hidden = false;
    el.innerHTML = '<div class="panel-head"><h2>Rapport d\'essai <button type="button" class="q" data-g="grade" aria-label="Explication : note">?</button></h2><button type="button" class="ghost" id="replay">Rejouer</button></div>' +
      '<div class="grade"><div class="grade-l ' + g.letter + '">' + g.letter + '</div><div class="grade-s"><b>' + g.score.toFixed(1) + ' / 20</b><br>Performance ' + g.perf + '/10 · Securite ' + g.safety + '/6 · Agrement ' + g.drive + '/4</div></div>' +
      '<table class="stats">' + row('Puissance max a ' + N0(s.hpRpm) + ' tr/min', s.hp, pc(s.hp, st.hp), 'ch') + row('Couple max a ' + N0(s.nmRpm) + ' tr/min', s.nm, pc(s.nm, st.nm), 'Nm') +
      row('EGT max', s.egt, null, '°C') + (c.c.diesel ? row('Fumee max', s.smoke, null, '%') + row('Pression cylindre max', s.pcp, null, 'bar') : row('Cliquetis max', s.sev, null, '°', 1)) + (c.turbo ? row('Pression turbo max', s.pr, null, 'bar', 2) : '') + '</table>' +
      '<div class="flags">' + chips + '</div><div class="coach-h">Le coach</div><div class="coach">' + res.coach.map((m, k) => '<div class="cmsg c-' + m.lv + '"><b>' + esc(m.t) + '</b><p>' + esc(m.x) + '</p>' + (m.go ? '<button type="button" class="ghost" data-go="' + m.go.view + '" data-map="' + (m.go.map || '') + '">' + (m.go.view === 'maps' ? 'Ouvrir la carte' : 'Voir les pieces') + '</button>' : '') + '</div>').join('') + '</div>';
  }

  /* boucle d'animation */
  function frame(ts) {
    requestAnimationFrame(frame);
    if (document.body.dataset.view !== 'dyno') return;
    const a = run.anim;
    if (a) {
      const res = a.res, dur = a.replay ? 4500 : 5800, k = Math.min(1, (ts - a.t0) / dur), i = Math.min(res.rpm.length - 1, Math.floor(k * res.rpm.length));
      a.i = i; run.shown = res; run.live = { rpm: res.rpm[i], b: res.b[i], egt: res.egt[i], smoke: res.smoke ? res.smoke[i] : 0 };
      if (!a.replay) run.cur = null;
      drawAll();
      if (k >= 1) stopAnim();
    }
    scene.render(car(), run.live, ts);
    DR.drawGauges($('#gauges'), run.live, cfg());
  }

  /* ------------------------------------------------------------ CARTES */
  let sel = { r0: 0, c0: 0, r1: 0, c1: 0 }, dragging = false, mode3d = false, rot = { az: 0.6 }, undo = [], stockMapCache = {};
  const defs = () => TL_.mapDefs(cfg().eng, cfg().turbo);
  const curDef = () => { const d = defs(); return d.find(x => x.id === S.mapId) || d[0]; };
  function stockMapOf(id) { const e = cs().engine; if (!stockMapCache[e]) stockMapCache[e] = TL_.stockMaps(ENG[e]); return stockMapCache[e][id]; }
  const fmtV = (v, def) => v.toFixed(def.dec);
  function renderMaps() {
    const c = cfg(), k = cs(), ds = defs(), def = curDef(); S.mapId = def.id;
    renderPreset();
    $('#map-tabs').innerHTML = ds.map(d => '<button type="button" role="tab" data-map="' + d.id + '" class="' + (d.id === def.id ? 'on' : '') + '"><small>' + (d.id === def.id ? '➤ ' : '') + 'CARTE ' + (ds.indexOf(d) + 1) + '</small>' + d.name + '</button>').join('');
    const g = D.GLOSS[def.id] || [def.name, ''];
    $('#explain').innerHTML = '<b>' + esc(g[0]) + '.</b> ' + esc(g[1]);
    $('#ed-name').textContent = def.name; $('#ed-unit').textContent = def.unit;
    $$('#view-mode button').forEach(b => b.classList.toggle('on', (b.dataset.mode === '3d') === mode3d));
    const single = def.rows.length === 1 || def.cols.length === 1;
    $('#view-mode').style.display = single ? 'none' : ''; if (single) mode3d = false;
    $('#grid').hidden = mode3d; $('#surface').hidden = !mode3d;
    sel.r1 = Math.min(sel.r1, def.rows.length - 1); sel.r0 = Math.min(sel.r0, def.rows.length - 1); sel.c0 = Math.min(sel.c0, def.cols.length - 1); sel.c1 = Math.min(sel.c1, def.cols.length - 1);
    drawGrid(); $('#undo').disabled = !undo.length;
  }
  const norm = () => ({ r0: Math.min(sel.r0, sel.r1), r1: Math.max(sel.r0, sel.r1), c0: Math.min(sel.c0, sel.c1), c1: Math.max(sel.c0, sel.c1) });
  function usedSet(def) {
    const res = run.cur; if (!res || !res.rpm) return null; const s = new Set(), c = cfg(), ax = c.c.rpmAx;
    for (let i = 0; i < res.rpm.length; i += 2) {
      const key = def.id === 'wish' ? res.pedal : def.id === 'smoke' ? res.b[i] : def.id === 'tqlim' || def.id === 'rev' ? 0 : (def.id === 'timing' ? res.fuel[i] : res.dem ? res.dem[i] : res.fuel[i]);
      const r = def.rows.length === 1 ? 0 : TL_.nearest(def.rows, key), cc = def.id === 'rev' ? 0 : TL_.nearest(def.cols, res.rpm[i]); s.add(r + ',' + cc);
    }
    return s;
  }
  function drawGrid() {
    const def = curDef(), data = cs().maps[def.id]; if (!data) return;
    const st = stockMapOf(def.id), u = usedSet(def), n = norm(); let mn = 1e9, mx = -1e9; data.forEach(r => r.forEach(v => { mn = Math.min(mn, v); mx = Math.max(mx, v); })); if (mx - mn < 1e-9) mx = mn + 1;
    if (mode3d) { DR.draw3D($('#surface'), def, data, n, rot); }
    const hdr = def.cols.map((cv, j) => '<th data-col="' + j + '">' + (cv === 'max' ? 'Max' : cv) + '</th>').join('');
    let h = '<table><thead><tr><th class="corner rh" data-all="1">' + esc(def.rowLabel || '') + '</th>' + hdr + '</tr></thead><tbody>';
    data.forEach((row, i) => {
      h += '<tr><th class="rh" data-row="' + i + '">' + (def.rows.length === 1 ? 'Max' : (def.id === 'wish' ? def.rows[i] + ' %' : def.rows[i])) + '</th>';
      row.forEach((v, j) => {
        const t = (v - mn) / (mx - mn), isSel = i >= n.r0 && i <= n.r1 && j >= n.c0 && j <= n.c1, chg = st && st[i] && Math.abs(st[i][j] - v) > 1e-9;
        h += '<td data-r="' + i + '" data-c="' + j + '" class="' + (isSel ? 'sel ' : '') + (chg ? 'chg ' : '') + (u && u.has(i + ',' + j) ? 'used' : '') + '" style="background:rgb(' + Math.round(27 + t * 215) + ',' + Math.round(33 + t * 59) + ',' + Math.round(50 - t * 25) + ')">' + fmtV(v, def) + '</td>';
      });
      h += '</tr>';
    });
    $('#grid').innerHTML = h + '</tbody></table>';
    let note = 'Clique une case, ou fais glisser pour en choisir plusieurs (clique un en-tete pour une ligne ou une colonne). ';
    const cells = (n.r1 - n.r0 + 1) * (n.c1 - n.c0 + 1); note = cells + ' case' + (cells > 1 ? 's' : '') + ' choisie' + (cells > 1 ? 's' : '') + '. ' + note + 'Trait orange : different de l\'origine. Point blanc : zone utilisee au dernier essai.';
    $('#sel-note').textContent = note;
  }
  function applyOp(op) {
    const def = curDef(), data = cs().maps[def.id], n = norm(), snap = data.map(r => r.slice());
    undo.push({ car: P().carId, id: def.id, data: snap, mode: S.mode }); if (undo.length > 60) undo.shift();
    const pct = parseFloat(($('#pct').value || '5').replace(',', '.')) || 5, sv = parseFloat(($('#setv').value || '').replace(',', '.')), mul = Math.pow(10, def.dec);
    const out = snap.map(r => r.slice());
    for (let i = n.r0; i <= n.r1; i++) for (let j = n.c0; j <= n.c1; j++) {
      let v = snap[i][j];
      if (op === 'inc') v += def.step; else if (op === 'dec') v -= def.step;
      else if (op === 'pct-up') v *= 1 + pct / 100; else if (op === 'pct-down') v *= 1 - pct / 100;
      else if (op === 'set') { if (isNaN(sv)) { toast('Ecris une valeur dans la case'); undo.pop(); return; } v = sv; }
      else if (op === 'smooth') { let a = 0, b = 0; for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) { const q = snap[i + di] && snap[i + di][j + dj]; if (q !== undefined) { a += q; b++; } } v = a / b; }
      out[i][j] = Math.min(def.max, Math.max(def.min, Math.round(v * mul) / mul));
    }
    cs().maps[def.id] = out; touch(); save(); drawGrid(); $('#undo').disabled = false;
  }
  function doUndo() {
    let e; while ((e = undo.pop())) { if (e.car === P().carId && e.mode === S.mode) { cs().maps[e.id] = e.data; S.mapId = e.id; break; } }
    save(); renderMaps();
  }
  function resetMap(all) {
    const k = cs(), st = TL_.stockMaps(ENG[k.engine]);
    if (all) { k.maps = st; k.naBackup = null; if (cfg().fx.kit) { k.maps = TL_.kitMaps(TL_.makeCfg(car(), k.engine, k.parts), st); } }
    else { const id = curDef().id; undo.push({ car: P().carId, id, data: k.maps[id].map(r => r.slice()), mode: S.mode }); if (st[id]) k.maps[id] = st[id].map(r => r.slice()); else toast('Pas de carte d\'origine pour celle-ci.'); }
    touch(); save(); renderMaps();
  }

  /* presets ECU */
  const PRE = { stage: 1, style: 'std' };
  function renderPreset() {
    const c = cfg(), eng = stEng(), n = Math.min(PRE.stage, 5), target = TLC.gainTarget(eng, n), pack = TLC.stagePack(c.eng, n), have = new Set(c.parts), miss = TLC.missingFromPack(c, n);
    const cost = miss.reduce((a, id) => a + PART[id].price, 0), lockSt = career() && n > unlocked();
    $('#preset').innerHTML = '<div class="panel-head"><h2>Reglages tout faits (preset ECU) <button type="button" class="q" data-g="stage" aria-label="Explication : stages">?</button></h2></div>' +
      '<p style="margin:0;color:var(--tx2);font-size:13px">Un preset ecrit les cartes comme un preparateur : couple, pression de turbo, carburant et avance. Il vise le gain du stage, mais si les pieces manquent le moteur ne peut pas le suivre et le coach te dit pourquoi.</p>' +
      '<div class="preset-row"><div class="seg" id="pre-stage">' + [1, 2, 3, 4, 5].map(i => '<button type="button" data-st="' + i + '" class="' + (i === n ? 'on' : '') + '">Stage ' + i + '</button>').join('') + '</div>' +
      '<div class="seg" id="pre-style">' + [['sur', 'Sur'], ['std', 'Standard'], ['agr', 'Agressif']].map(a => '<button type="button" data-sty="' + a[0] + '" class="' + (PRE.style === a[0] ? 'on' : '') + '">' + a[1] + '</button>').join('') + '</div>' +
      '<span class="chip acc">objectif +' + N0(target * 100) + ' %</span></div>' +
      '<div class="need">' + (pack.length ? pack.map(id => '<span class="' + (have.has(id) ? 'have' : 'miss') + '">' + (have.has(id) ? '✓ ' : '') + esc(PART[id].name) + '</span>').join('') : '<span class="have">Aucune piece : reprogrammation seule</span>') + '</div>' +
      '<div class="preset-row"><button type="button" class="btn orange" id="pre-apply"' + (lockSt ? ' disabled' : '') + '>Appliquer les cartes</button>' +
      (miss.length ? '<button type="button" class="btn" id="pre-all"' + (lockSt || (career() && cost > P().money) ? ' disabled' : '') + '>Monter les pieces manquantes (' + (career() ? eur(cost) : 'gratuit') + ') et appliquer</button>' : '') + (lockSt ? '<span class="chip warn">Stage verrouille</span>' : '') + '</div>';
  }
  function applyPreset() {
    const c = cfg(), n = PRE.stage, k = cs(); undo.push({ car: P().carId, id: S.mapId, data: k.maps[S.mapId].map(r => r.slice()), mode: S.mode });
    k.maps = TL_.autoTune(c, TLC.gainTarget(stEng(), n), PRE.style); touch(); save(); renderMaps(); toast('Preset Stage ' + n + ' applique. Lance un essai pour voir ce que le moteur en fait.');
  }

  /* ------------------------------------------------------------ PIECES */
  const isKit = id => PART[id] && PART[id].fx.kit;
  function setPart(slot, id) {
    const k = cs(), old = k.parts.find(p => PART[p].slot === slot), p = id ? PART[id] : null, pr = P();
    if (id && career()) {
      if (p.tier > unlocked()) return toast('Verrouille : reussis d\'abord le Stage ' + (p.tier - 1));
      const refund = old ? PART[old].price * 0.7 : 0;
      if (pr.money + refund < p.price) return toast('Budget insuffisant (' + eur(p.price) + ')');
      pr.money += refund - p.price;
    } else if (!id && old && career()) pr.money += PART[old].price * 0.7;
    const kitBefore = k.parts.some(isKit);
    k.parts = k.parts.filter(q => PART[q].slot !== slot); if (id) k.parts.push(id);
    const eng = ENG[k.engine];
    if (eng.asp === 'n') {
      const kitNow = k.parts.find(isKit);
      if (kitNow) { if (!k.naBackup) k.naBackup = clone(k.maps); k.maps = TL_.kitMaps(TL_.makeCfg(car(), k.engine, k.parts), k.naBackup); toast('Kit turbo monte : cartes de pression, richesse et avance reecrites par le kit.'); }
      else if (kitBefore) { if (k.naBackup) { k.maps = k.naBackup; k.naBackup = null; } k.parts = k.parts.filter(q => PART[q].only !== 't'); }
    }
    touch(); save(); renderHeader(); renderParts();
  }
  function installPack(n) {
    const miss = TLC.missingFromPack(cfg(), n).sort((x, y) => (isKit(y) ? 1 : 0) - (isKit(x) ? 1 : 0));
    miss.forEach(id => { const p = PART[id]; if (!TLC.partAllowed(cfg(), p)) return; setPartSilent(p.slot, id); });
    renderHeader();
  }
  function setPartSilent(slot, id) { const t = toast; toast = () => { }; try { setPart(slot, id); } finally { toast = t; } }
  function renderParts() {
    const c = cfg(), k = cs(), fx = c.fx, eng = c.eng, cc = c.c;
    const hpFuel = eng.P * 1.341 * Math.min(c.qInj, c.qPump) / (cc.fPk * eng.pRpm);
    const cell = (a, b) => '<div><span>' + a + '</span><b>' + b + '</b></div>';
    $('#parts-sum').innerHTML = '<div class="panel-head"><h2>Configurer le moteur · ' + esc(eng.name) + '</h2><span class="chip">' + (career() ? 'budget ' + eur(P().money) : 'tout gratuit en entrainement') + '</span></div><div class="sum-grid">' +
      cell('Cylindree', c.displ.toFixed(2) + ' L') + cell('Compression', c.comp.toFixed(1) + ':1') + cell('Embrayage', N0(c.clutchNm) + ' Nm') + cell('Boite', N0(c.gearNm) + ' Nm') + cell('Carburant max', N0(hpFuel) + ' ch') +
      (c.turbo ? cell('Turbo limite', c.prMax.toFixed(2) + ' bar') : cell('Aspiration', 'atmospherique')) + cell('Pieces', k.parts.length) + cell('EGT limite', N0(c.egtA) + ' °C') + '</div>' +
      (fx.noCat ? '<p class="chip bad" style="margin-top:10px">Catalyseur supprime : usage circuit uniquement, non homologue</p>' : '');
    let h = '';
    D.SLOTS.forEach(([slot, label]) => {
      const list = D.PARTS.filter(p => p.slot === slot && TLC.partAllowed(c, p)); if (!list.length) return;
      const inst = k.parts.find(q => PART[q].slot === slot);
      h += '<div class="slot"><h3>' + label + '</h3><div class="opts">' + '<div class="opt' + (!inst ? ' on' : '') + '"><b>D\'origine</b><p>Piece d\'usine.</p><div class="row"><span class="price"></span>' + (inst ? '<button type="button" class="btn sell" data-set="' + slot + '" data-id="">' + (career() ? 'Revendre (' + eur(PART[inst].price * 0.7) + ')' : 'Retirer') + '</button>' : '<span class="chip ok">montee</span>') + '</div></div>' +
        list.map(p => {
          const on = inst === p.id, lock = career() && p.tier > unlocked(), rec = (p.rec || []).map(r => PART[r].name).join(', ');
          return '<div class="opt' + (on ? ' on' : '') + (lock ? ' locked' : '') + '"><b>' + esc(p.name) + '</b><p>' + esc(p.desc) + (rec ? ' <i>Conseille avec : ' + esc(rec) + '.</i>' : '') + '</p><div class="row"><span class="price">' + eur(p.price) + ' <span class="chip">Stage ' + p.tier + '</span></span>' + (on ? '<span class="chip ok">montee</span>' : '<button type="button" class="btn" data-set="' + slot + '" data-id="' + p.id + '"' + (lock ? ' disabled' : '') + '>' + (lock ? 'Verrouille' : 'Monter') + '</button>') + '</div></div>';
        }).join('') + '</div></div>';
    });
    if (eng.asp === 'n' && !c.turbo) h += '<p class="chip" style="margin:6px 0">Intercooler et pieces turbo : disponibles apres le montage d\'un kit turbo.</p>';
    $('#parts-list').innerHTML = h;
  }

  /* ------------------------------------------------------------ GARAGE */
  let carFilter = 'all', swapPick = null;
  const KEEP = ['clutch', 'flywheel', 'gearbox', 'exhaust', 'cat', 'cooling'];
  function engineClass(e) { return e.fuel === 'd' ? 'd' : e.asp; }
  function renderGarage() {
    const cr = car(), k = cs(), cur = ENG[k.engine], p = P();
    if (!swapPick || !ENG[swapPick]) swapPick = k.engine;
    const opts = D.ENGINES.map(e => '<option value="' + e.id + '"' + (e.id === swapPick ? ' selected' : '') + '>' + esc(e.name) + ' (' + (e.fuel === 'd' ? 'diesel' : 'essence') + (e.asp === 't' ? ' turbo' : ' atmo') + ', ' + N0(e.P * 1.341) + ' ch, ' + e.T0 + ' Nm)</option>').join('');
    const sel_ = ENG[swapPick] || cur;
    const cost = 3500 + Math.round(sel_.P * 35 / 100) * 100, lock = career() && unlocked() < 3;
    $('#swap').innerHTML = '<div class="panel-head"><h2>Swap moteur complet · ' + esc(cr.brand + ' ' + cr.model) + '</h2><span class="chip">' + esc(cur.name) + '</span></div>' +
      '<p style="margin:0 0 8px;color:var(--tx2);font-size:13px">Remplace le moteur d\'origine par un autre. Les pieces moteur (admission, turbo, injection, bas moteur) sont retirees, les cartes repartent d\'origine. Embrayage, boite, echappement et refroidissement restent sur la voiture.</p>' +
      '<div class="preset-row"><select id="swap-sel" class="sel" style="max-width:100%">' + opts + '</select><button type="button" class="btn orange" id="swap-go"' + (lock || sel_.id === k.engine || (career() && p.money < cost) ? ' disabled' : '') + '>Swapper (' + (career() ? eur(cost) : 'gratuit') + ')</button>' + (lock ? '<span class="chip warn">Debloque au Stage 3</span>' : '') + '</div>' +
      (cur.id !== cr.engine ? '<button type="button" class="ghost" id="swap-back">Remettre le moteur d\'origine</button>' : '');
    const owned = c => !career() || p.owned.includes(c.id);
    $('#cars').innerHTML = D.CARS.filter(c => carFilter === 'all' || engineClass(ENG[c.engine]) === carFilter).map(c => {
      const e = ENG[c.engine], on = c.id === p.carId, ow = owned(c);
      return '<div class="car' + (on ? ' on' : '') + (ow ? '' : ' off') + '"><canvas data-car="' + c.id + '"></canvas><div class="in"><b>' + esc(c.brand + ' ' + c.model) + '</b><small>' + c.year + ' · ' + esc(e.name) + ' · ' + (e.fuel === 'd' ? 'diesel' : 'essence') + (e.asp === 't' ? ' turbo' : ' atmo') + '</small><small>' + N0(e.P * 1.341) + ' ch · ' + e.T0 + ' Nm</small>' +
        (ow ? (on ? '<span class="chip ok" style="align-self:flex-start;margin-top:4px">en piste</span>' : '<button type="button" class="btn" data-car="' + c.id + '" style="margin-top:6px">Choisir</button>') : '<button type="button" class="btn orange" data-buy="' + c.id + '" style="margin-top:6px"' + (p.money < carPrice(c) ? ' disabled' : '') + '>Acheter ' + eur(carPrice(c)) + '</button>') + '</div></div>';
    }).join('');
    $$('#cars canvas').forEach(cv => DR.thumb(cv, CAR[cv.dataset.car]));
  }
  function selectCar(id) { P().carId = id; touch(); run.cur = null; run.last = null; run.hist = null; undo = []; sel = { r0: 0, c0: 0, r1: 0, c1: 0 }; save(); go('dyno'); }
  function swapEngine(id) {
    const k = cs(), p = P(), cost = 3500 + Math.round(ENG[id].P * 35 / 100) * 100;
    if (career()) { if (unlocked() < 3) return; if (p.money < cost) return toast('Budget insuffisant'); p.money -= cost; }
    k.engine = id; k.parts = k.parts.filter(q => KEEP.includes(PART[q].slot)); k.maps = TL_.stockMaps(ENG[id]); k.naBackup = null;
    touch(); run.cur = null; run.last = null; S.mapId = 'wish'; save(); renderHeader(); renderGarage(); toast('Moteur swappe : ' + ENG[id].name);
  }

  /* ------------------------------------------------------------ STAGES */
  function renderStages() {
    const eng = stEng(), cr = car(), p = P(), up = unlocked(), c = cfg();
    let h = '<div class="panel"><div class="panel-head"><h2>Stages · ' + esc(cr.brand + ' ' + cr.model) + '</h2>' + (career() ? '<span class="chip">budget ' + eur(p.money) + '</span>' : '<span class="chip">entrainement : choisis l\'objectif que tu veux viser</span>') + '</div><p style="margin:0;color:var(--tx2);font-size:13px">Un stage est un lot de pieces plus un objectif. Pour le valider : un essai a 100 % de pedale, avec le gain demande et aucun voyant rouge.' + (career() ? ' Reussir un stage rapporte de l\'argent et debloque le suivant.' : '') + '</p></div>';
    D.STAGES.forEach(s => {
      const t = TLC.gainTarget(eng, s.n), done = p.done[p.carId + ':' + s.n], lock = career() && s.n > up, cur = s.n === curStage(), pack = TLC.stagePack(eng, s.n), miss = TLC.missingFromPack(c, s.n);
      const cost = miss.reduce((a, id) => a + PART[id].price, 0);
      h += '<div class="panel stage' + (lock ? ' lock' : '') + (done !== undefined ? ' done' : '') + '"><div class="n">' + s.n + '</div><div><h3>' + s.name + ' · ' + s.sub + '</h3><p>Objectif : <b>+' + N0(t * 100) + ' % de puissance</b>' + (career() ? ' · recompense ' + eur(s.pay) : '') + (done !== undefined ? ' · meilleure note ' + (+done).toFixed(1) + '/20' : '') + '</p><p style="font-size:12px;color:var(--tx3)">Pieces du pack : ' + (pack.length ? pack.map(id => esc(PART[id].name)).join(', ') : 'aucune (reprogrammation seule)') + '</p></div>' +
        '<div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">' + (cur ? '<span class="chip acc">objectif actuel</span>' : (!career() ? '<button type="button" class="ghost" data-stsel="' + s.n + '">Viser ce stage</button>' : '')) + (lock ? '<span class="chip warn">verrouille</span>' : (miss.length ? '<button type="button" class="btn" data-pack="' + s.n + '"' + (career() && cost > p.money ? ' disabled' : '') + '>Monter le pack (' + (career() ? eur(cost) : 'gratuit') + ')</button>' : '<span class="chip ok">pack monte</span>')) + '</div></div>';
    });
    $('#stages').innerHTML = h;
  }

  /* ------------------------------------------------------------ HISTORIQUE */
  function renderHist() {
    const p = P(), el = $('#hist');
    el.innerHTML = '<div class="panel-head"><h2>Historique des essais</h2><span class="chip">' + p.hist.length + ' essai' + (p.hist.length > 1 ? 's' : '') + '</span></div>' +
      (p.hist.length ? p.hist.map(h => '<div class="hist-row"><div class="gl grade-l ' + h.grade.letter + '" style="font-size:28px;width:36px">' + h.grade.letter + '</div><div><b>' + esc(h.label) + '</b> <span class="chip">Stage ' + h.stage + '</span><small>' + esc(h.engine) + ' · ' + h.parts + ' pieces · pedale ' + h.pedal + ' %</small><small>' + N0(h.hp) + ' ch a ' + N0(h.hpRpm) + ' · ' + N0(h.nm) + ' Nm a ' + N0(h.nmRpm) + ' · note ' + h.grade.score.toFixed(1) + '/20 · ' + new Date(h.id).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + '</small></div><div class="hist-acts"><button type="button" class="ghost" data-hover="' + h.id + '">Superposer</button><button type="button" class="ghost" data-replay="' + h.id + '">Rejouer</button><button type="button" class="ghost" data-del="' + h.id + '">Supprimer</button></div></div>').join('') : '<p class="empty">Aucun essai pour l\'instant. Lance un passage au banc.</p>');
  }
  function histSeries(h) { const s = h.series; return { rpm: s.rpm, hp: s.hp, nm: s.nm, b: s.b, egt: s.egt, smoke: s.smoke, n: s.rpm.length, lo: s.rpm[0], hi: s.rpm[s.rpm.length - 1], pedal: h.pedal }; }

  /* ------------------------------------------------------------ explications, toasts */
  let toastT = 0;
  let toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 3800); };
  function modal(html) { $('#modal-card').innerHTML = html + '<div style="margin-top:12px"><button type="button" class="btn" id="modal-x">Fermer</button></div>'; $('#modal').hidden = false; $('#modal-x').focus(); }
  const closeModal = () => ($('#modal').hidden = true);
  function explain(key) { const g = D.GLOSS[key]; if (!g) return; modal('<h2>' + esc(g[0]) + '</h2><p>' + esc(g[1]) + '</p>'); }
  function helpAll() { modal('<h2>Mots utiles</h2><dl class="gl-list">' + Object.keys(D.GLOSS).map(k => '<dt>' + esc(D.GLOSS[k][0]) + '</dt><dd>' + esc(D.GLOSS[k][1]) + '</dd>').join('') + '</dl>'); }

  /* ------------------------------------------------------------ evenements */
  document.addEventListener('click', e => {
    const t = e.target.closest('button, [data-g], td, th'); if (!t) return;
    if (t.dataset.g) return explain(t.dataset.g);
    if (t.id === 'modal-x') return closeModal();
    if (t.closest('#tabs')) return go(t.dataset.view);
    if (t.id === 'run') return startPull();
    if (t.id === 'help') return helpAll();
    if (t.id === 'jobbar' || t.closest('#jobbar')) return go('stages');
    if (t.dataset.pedal) { P().pedal = +t.dataset.pedal; run.cur = run.cur; save(); return renderDyno(); }
    if (t.id === 'replay' && run.cur) return play(run.cur, true);
    if (t.dataset.go) return go(t.dataset.go, t.dataset.map || undefined);
    if (t.closest('#map-tabs') && t.dataset.map) { S.mapId = t.dataset.map; sel = { r0: 0, c0: 0, r1: 0, c1: 0 }; return renderMaps(); }
    if (t.closest('#view-mode')) { mode3d = t.dataset.mode === '3d'; return renderMaps(); }
    if (t.dataset.act) { if (t.dataset.act === 'undo') return doUndo(); if (t.dataset.act === 'reset') return resetMap(false); return applyOp(t.dataset.act); }
    if (t.id === 'reset-all') { if (confirm('Remettre toutes les cartes d\'origine ?')) resetMap(true); return; }
    if (t.dataset.st && t.closest('#pre-stage')) { PRE.stage = +t.dataset.st; return renderPreset(); }
    if (t.dataset.sty) { PRE.style = t.dataset.sty; return renderPreset(); }
    if (t.id === 'pre-apply') return applyPreset();
    if (t.id === 'pre-all') { installPack(PRE.stage); applyPreset(); return; }
    if (t.dataset.set !== undefined && t.dataset.set !== '') return setPart(t.dataset.set, t.dataset.id || null);
    if (t.dataset.car && t.tagName === 'BUTTON') return selectCar(t.dataset.car);
    if (t.dataset.buy) { const c = CAR[t.dataset.buy], pr = carPrice(c); if (P().money >= pr) { P().money -= pr; P().owned.push(c.id); save(); renderHeader(); renderGarage(); toast(c.brand + ' ' + c.model + ' achetee'); } return; }
    if (t.id === 'swap-go') { const id = swapPick; swapPick = null; return swapEngine(id); }
    if (t.id === 'swap-back') { swapPick = null; return swapEngine(car().engine); }
    if (t.closest('#car-filter')) { carFilter = t.dataset.f; $$('#car-filter button').forEach(b => b.classList.toggle('on', b === t)); return renderGarage(); }
    if (t.dataset.stsel) { P().stageSel = +t.dataset.stsel; save(); return renderStages(); }
    if (t.dataset.pack) { installPack(+t.dataset.pack); toast('Pack du Stage ' + t.dataset.pack + ' monte'); return renderStages(); }
    if (t.dataset.replay) { const h = P().hist.find(x => x.id == t.dataset.replay); if (h) play(histSeries(h), true); return; }
    if (t.dataset.hover) { const h = P().hist.find(x => x.id == t.dataset.hover); if (h) { run.hist = histSeries(h); $('#lg-hist').hidden = false; go('dyno'); } return; }
    if (t.dataset.del) { P().hist = P().hist.filter(x => x.id != t.dataset.del); save(); return renderHist(); }
    if (t.id === 'wipe') { if (confirm('Effacer toute la progression ?')) { localStorage.removeItem(KEY); location.reload(); } return; }
    if (t.dataset.row !== undefined) { sel = { r0: +t.dataset.row, r1: +t.dataset.row, c0: 0, c1: curDef().cols.length - 1 }; return drawGrid(); }
    if (t.dataset.col !== undefined) { sel = { r0: 0, r1: curDef().rows.length - 1, c0: +t.dataset.col, c1: +t.dataset.col }; return drawGrid(); }
    if (t.dataset.all) { sel = { r0: 0, r1: curDef().rows.length - 1, c0: 0, c1: curDef().cols.length - 1 }; return drawGrid(); }
  });
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
  $('#mode').addEventListener('change', e => { S.mode = e.target.value; undo = []; run.cur = null; run.last = null; run.hist = null; save(); if (!career()) P(); renderAll(); });
  document.addEventListener('change', e => { if (e.target.id === 'swap-sel') { swapPick = e.target.value; renderGarage(); } });

  /* selection dans le tableau */
  const gridEl = $('#grid');
  function cellAt(x, y) { const el = document.elementFromPoint(x, y), td = el && el.closest && el.closest('td[data-r]'); return td; }
  gridEl.addEventListener('pointerdown', e => {
    const td = e.target.closest('td[data-r]'); if (!td) return; const r = +td.dataset.r, c = +td.dataset.c;
    if (e.shiftKey) { sel.r1 = r; sel.c1 = c; } else sel = { r0: r, c0: c, r1: r, c1: c };
    dragging = true; drawGrid();
  });
  gridEl.addEventListener('pointermove', e => { if (!dragging) return; const td = cellAt(e.clientX, e.clientY); if (td && (sel.r1 !== +td.dataset.r || sel.c1 !== +td.dataset.c)) { sel.r1 = +td.dataset.r; sel.c1 = +td.dataset.c; drawGrid(); } });
  document.addEventListener('pointerup', () => { dragging = false; });
  /* rotation 3D */
  const sf = $('#surface'); let rd = null;
  sf.addEventListener('pointerdown', e => { rd = e.clientX; sf.setPointerCapture(e.pointerId); });
  sf.addEventListener('pointermove', e => { if (rd === null) return; rot.az += (e.clientX - rd) * 0.01; rd = e.clientX; drawGrid(); });
  sf.addEventListener('pointerup', () => { rd = null; });
  /* survol des courbes */
  const gr = $('#graph'), tip = $('#tip');
  function scrubAt(e) {
    const res = curSeries(); if (!res || run.anim) return;
    const r = gr.getBoundingClientRect(), x = e.clientX - r.left, L = 40, pw = r.width - 80, st = stockRes(P().pedal), lo = st.lo, hi = Math.max(st.hi, res.hi);
    const rpm = lo + (x - L) / pw * (hi - lo); let best = 0, d = 1e9; res.rpm.forEach((v, i) => { const q = Math.abs(v - rpm); if (q < d) { d = q; best = i; } });
    run.scrub = best; drawAll();
    tip.hidden = false; tip.style.left = Math.max(60, Math.min(r.width - 60, x)) + 'px'; tip.style.top = '8px'; tip.textContent = N0(res.rpm[best]) + ' tr/min · ' + N0(res.hp[best]) + ' ch · ' + N0(res.nm[best]) + ' Nm';
  }
  gr.addEventListener('pointermove', scrubAt); gr.addEventListener('pointerdown', scrubAt);
  gr.addEventListener('pointerleave', () => { run.scrub = null; tip.hidden = true; if (!run.anim) drawAll(); });
  window.addEventListener('resize', () => { if (document.body.dataset.view === 'dyno') drawAll(); else if (mode3d) drawGrid(); });

  /* ------------------------------------------------------------ demarrage */
  const first = !localStorage.getItem(KEY);
  renderAll(); go('dyno'); requestAnimationFrame(frame);
  if (first) setTimeout(() => toast('Bienvenue. Lance un essai, puis regarde ce que dit le coach. Le ? explique chaque element.'), 700);
  window.TuneLab = { S, run, cfg, cs, go, startPull, setPart, applyPreset, PRE, renderAll, toast };
})();
