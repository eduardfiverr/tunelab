/* TuneLab - application : etat, vues, actions. */
(function () {
  'use strict';
  const D = TLData, TL_ = TL, TLC = TLCoach, TLT = TLTuner, DR = TLDraw;
  const { ENG, PART, CAR, PEDAL } = TL_;
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const eur = n => Math.round(n).toLocaleString('fr-FR') + ' €';
  const N0 = v => Math.round(v);
  const clone = o => JSON.parse(JSON.stringify(o));

  /* ------------------------------------------------------------ etat */
  const KEY = 'tunelab.v1';
  const fresh = () => ({ meta: { xp: 0, ach: {}, quest: {}, rec: {}, tests: 0, carsTried: {}, flags: {} }, testType: 'full', mode: 'train', train: { carId: 'golf7', cars: {}, hist: [], pedal: 100, stageSel: 1, done: {} }, career: { carId: 'golf7', cars: {}, hist: [], pedal: 100, money: 2500, owned: ['golf7', 'mx5'], stage: {}, done: {} } });
  let S; try { S = JSON.parse(localStorage.getItem(KEY)) || fresh(); } catch (e) { S = fresh(); }
  if (!S.train || !S.career) S = fresh();
  if (!S.meta) S.meta = { xp: 0, ach: {}, quest: {}, rec: {}, tests: 0, carsTried: {}, flags: {} };
  if (!S.testType) S.testType = 'full';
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

  /* ------------------------------------------------------------ progression : rang, succes, contrats, records */
  const RANKS = [['Apprenti', 0], ['Mécano', 120], ['Préparateur', 350], ['Calibreur', 800], ['Expert ECU', 1500], ['Maître du banc', 2600], ['Légende', 4200]];
  function rankOf(xp) { let i = 0; RANKS.forEach((r, k) => { if (xp >= r[1]) i = k; }); const nx = RANKS[i + 1]; return { i, name: RANKS[i][0], from: RANKS[i][1], to: nx ? nx[1] : null, pct: nx ? (xp - RANKS[i][1]) / (nx[1] - RANKS[i][1]) : 1 }; }
  function renderRank() {
    const el = $('#rank'); if (!el) return; const r = rankOf(S.meta.xp);
    el.innerHTML = '<span class="rk-n">' + esc(r.name) + '</span><span class="rk-x">' + S.meta.xp + ' XP</span><i class="rk-b"><b style="width:' + Math.round(r.pct * 100) + '%"></b></i>';
  }
  function addXp(n, why) {
    if (!n) return; const m = S.meta, before = rankOf(m.xp).i; m.xp += Math.round(n);
    const a = rankOf(m.xp); if (a.i > before) toast('Nouveau rang : ' + a.name + ' !'); renderRank();
  }
  const doneKeys = () => Object.keys(S.train.done).concat(Object.keys(S.career.done));
  const doneStages = carId => { const set = new Set(); doneKeys().forEach(k => { const q = k.split(':'); if (q[0] === carId) set.add(+q[1]); }); return set; };
  const ACH = [
    ['first', 'Premier essai', 'Lance ton premier passage au banc.', 30, c => c.tests >= 1],
    ['gain25', 'Un quart en plus', '+25 % de puissance sur un essai à 100 %.', 60, c => c.gain >= 0.25],
    ['gain50', 'La moitié en plus', '+50 % de puissance.', 100, c => c.gain >= 0.5],
    ['gain100', 'Puissance doublée', '+100 % de puissance.', 200, c => c.gain >= 1],
    ['clean30', 'Gain propre', '+30 % de puissance sans aucun voyant.', 90, c => c.gain >= 0.3 && c.res.sum.level === 0],
    ['gradeA', 'Bonne note', 'Obtiens un A ou un S.', 80, c => 'AS'.includes(c.res.grade.letter)],
    ['gradeS', 'Perfection', 'Obtiens un S (18/20 ou plus).', 200, c => c.res.grade.letter === 'S'],
    ['hp400', '400 chevaux', 'Dépasse 400 ch au banc.', 60, c => c.res.sum.hp >= 400],
    ['hp700', '700 chevaux', 'Dépasse 700 ch au banc.', 120, c => c.res.sum.hp >= 700],
    ['hp1000', 'Club des 1000', 'Dépasse 1000 ch au banc.', 250, c => c.res.sum.hp >= 1000],
    ['stage3', 'Stage 3 validé', 'Valide un Stage 3 sur une voiture.', 90, c => doneKeys().some(k => +k.split(':')[1] >= 3)],
    ['stage5', 'Build complet', 'Valide un Stage 5.', 200, c => doneKeys().some(k => +k.split(':')[1] === 5)],
    ['allst', 'Tous les stages', 'Valide les 5 stages sur la même voiture.', 300, c => D.CARS.some(x => doneStages(x.id).size >= 5)],
    ['heat', 'Résistant à la chaleur', 'Test chaleur avec moins de 3 % de perte.', 100, c => c.heatLoss !== null && c.heatLoss !== undefined && c.heatLoss <= 0.03],
    ['partial', 'Charge partielle', 'Fais la série 50 / 80 / 100 %.', 40, c => c.type === 'partial'],
    ['streak', 'Sans casse', '5 essais d\'affilée sans voyant rouge.', 120, c => (S.meta.flags.streak || 0) >= 5],
    ['try10', 'Collectionneur', 'Teste 10 voitures différentes.', 120, c => Object.keys(S.meta.carsTried).length >= 10],
    ['audi', 'Quatre anneaux', 'Teste 4 Audi différentes.', 100, c => Object.keys(S.meta.carsTried).filter(id => CAR[id].brand === 'Audi').length >= 4],
    ['swap', 'Cœur neuf', 'Fais un swap moteur.', 60, c => !!S.meta.flags.swap],
    ['kit', 'L\'atmo devient turbo', 'Monte un kit turbo sur un moteur atmosphérique.', 80, c => !!S.meta.flags.kit],
    ['sub6', 'Feu vert', '0 à 100 km/h en moins de 6 s (essai route).', 70, c => c.road && c.road.t100 && c.road.t100 < 6],
    ['sub45', 'Fusée de feu rouge', '0 à 100 km/h en moins de 4,5 s.', 160, c => c.road && c.road.t100 && c.road.t100 < 4.5],
    ['q12', 'Quart de mile express', '400 m en moins de 12 s.', 100, c => c.road && c.road.t400 && c.road.t400 < 12],
    ['q10', 'Dragster', '400 m en moins de 10 s.', 250, c => c.road && c.road.t400 && c.road.t400 < 10],
    ['trap220', 'Vitesse de pointe', '220 km/h ou plus en bout de 400 m.', 150, c => c.road && c.road.trap >= 220],
    ['tyres', 'Gomme collante', 'Monte des pneus semi-slick, slick ou drag.', 60, c => !!S.meta.flags.grip],
    ['rich', 'Gros budget', 'Atteins 20 000 € en carrière.', 120, c => S.career.money >= 20000],
  ];
  function checkAch(extra) {
    const c = Object.assign({ tests: S.meta.tests, gain: 0, res: { sum: { level: 9, hp: 0 }, grade: { letter: 'E' } }, type: '', heatLoss: null }, extra || {});
    if (S.meta.flags && !S.meta.flags.grip && typeof cs === 'function' && P().cars[P().carId] && cfg().fx.grip >= 1.12) S.meta.flags.grip = 1;
    ACH.forEach(a => { if (S.meta.ach[a[0]]) return; let ok = false; try { ok = a[4](c); } catch (e) { } if (ok) { S.meta.ach[a[0]] = Date.now(); addXp(a[3]); toast('Succès : ' + a[1] + ' (+' + a[3] + ' XP)'); } });
  }
  const qStock = {};
  function questsFor(carId) {
    const car = CAR[carId], eng = ENG[car.engine];
    if (!qStock[carId]) qStock[carId] = TL_.simulate(TL_.makeCfg(car, car.engine, []), TL_.stockMaps(eng), 100).sum.hp;
    const hp0 = qStock[carId], t = n => TLC.gainTarget(eng, n), pc = v => N0(v * 100);
    return [
      { id: 'q1', title: 'Stage 1 propre', desc: '+' + pc(t(1)) + ' % de puissance, aucun voyant, essai à 100 %.', pay: 800, xp: 60, ok: r => r.type !== 'partial' && r.gain >= t(1) * 0.97 && r.level === 0 },
      { id: 'q2', title: 'Note A', desc: 'Au moins +' + pc(t(2) * 0.8) + ' % avec une note de 16/20 ou plus.', pay: 1400, xp: 90, ok: r => r.gain >= t(2) * 0.8 && r.score >= 16 },
      { id: 'q3', title: N0(hp0 * (1 + t(3))) + ' chevaux', desc: 'Atteins ' + N0(hp0 * (1 + t(3))) + ' ch sans aucun voyant rouge.', pay: 2400, xp: 130, ok: r => r.hp >= hp0 * (1 + t(3)) * 0.98 && r.level < 2 },
      { id: 'q4', title: 'Zéro risque', desc: 'Au moins +' + pc(t(2)) + ' %, tous les voyants éteints, note B ou mieux.', pay: 2200, xp: 120, ok: r => r.gain >= t(2) && r.level === 0 && r.score >= 13 },
      { id: 'q5', title: 'Tenir à chaud', desc: 'Test chaleur : moins de 4 % de perte, pas de voyant rouge, au moins +' + pc(t(1)) + ' %.', pay: 2000, xp: 120, ok: r => r.type === 'heat' && r.heatLoss !== null && r.heatLoss <= 0.04 && r.level < 2 && r.gain >= t(1) * 0.97 },
      { id: 'q6', title: 'Monstre de banc', desc: 'Atteins ' + N0(hp0 * (1 + t(5) * 0.8)) + ' ch (niveau Stage 5) sans voyant rouge.', pay: 5000, xp: 220, ok: r => r.hp >= hp0 * (1 + t(5) * 0.8) && r.level < 2 },
    ];
  }
  function checkQuests(r) {
    const id = P().carId;
    questsFor(id).forEach(q => {
      const key = id + ':' + q.id; if (S.meta.quest[key]) return;
      if (q.ok(r)) { S.meta.quest[key] = Date.now(); if (career()) { P().money += q.pay; renderHeader(); } addXp(q.xp); toast('Contrat réussi : ' + q.title + (career() ? ' · +' + eur(q.pay) : ' · +' + q.xp + ' XP')); }
    });
  }

  /* ------------------------------------------------------------ run / replay */
  const run = { cur: null, last: null, hist: null, anim: null, scrub: null, live: { rpm: 0, b: 1, egt: 300, smoke: 0, hp: 0, nm: 0 }, fresh: false };
  const scene = DR.makeScene($('#scene'));

  const TESTS = { full: ['Plein gaz', 'Un passage à la pédale choisie.'], partial: ['Charge partielle', '3 passages à la suite : 50 %, 80 % puis 100 % de pédale.'], heat: ['Chaleur', '3 passages à 100 % : l\'air d\'admission chauffe et le moteur est poussé comme sur circuit.'] };
  function passesFor(type) {
    if (type === 'partial') return [{ pedal: 50, iat: 0, label: '50 %' }, { pedal: 80, iat: 0, label: '80 %' }, { pedal: 100, iat: 0, label: '100 %' }];
    if (type === 'heat') return [{ pedal: 100, iat: 0, label: 'À froid' }, { pedal: 100, iat: 9, label: 'Chaud' }, { pedal: 100, iat: 18, label: 'Très chaud' }];
    return [{ pedal: P().pedal, iat: 0, label: P().pedal + ' %' }];
  }
  function buildRes(pass) {
    const c0 = cfg(), k = cs(), c = pass.iat ? Object.assign({}, c0, { fx: Object.assign({}, c0.fx, { iat: c0.fx.iat + pass.iat }) }) : c0;
    const res = TL_.simulate(c, k.maps, pass.pedal), stock = stockRes(pass.pedal), sc = stageCtx();
    if (pass.iat) { // air chaud : densite en baisse, le moteur retire de l'avance (plus fort sur essence, et sur réglage agressif)
      const f = 1 - pass.iat * (c.c.diesel ? 0.0016 : 0.0030) * (1 + 0.8 * res.sum.level) * (c.turbo ? 1 : 1.25);
      res.hp = res.hp.map(v => v * f); res.nm = res.nm.map(v => v * f);
      res.sum = Object.assign({}, res.sum, { hp: res.sum.hp * f, nm: res.sum.nm * f, egt: res.sum.egt + pass.iat * 2.5 });
    }
    res.grade = TLC.grade(c, res, stock, sc); res.coach = TLC.coach(c, k.maps, res, stock, sc); res.verdict = TLT.verdict(c, res, stock, sc);
    res.stage = sc.stage; res.carId = P().carId; res.pass = pass.label; res.type = run.type; res.iat = pass.iat;
    return res;
  }
  function startPull() {
    processReturns();
    if (run.anim) { run.queue = []; stopAnim(true); return; }
    run.type = S.testType || 'full'; run.queue = passesFor(run.type); run.passes = [];
    if (run.cur) run.last = run.cur;
    run.cur = null; run.hist = null; $('#lg-hist').hidden = true; scene.reset(); nextPass();
  }
  function nextPass() { const pass = run.queue.shift(); if (!pass) return; const res = buildRes(pass); run.pending = res; play(res, false, run.type === 'full' ? 5800 : 3800); }
  function play(res, replay, dur) {
    run.anim = { res, t0: performance.now(), replay: !!replay, i: 0, dur: dur || (replay ? 4500 : 5800) };
    if (!replay) run.cur = null; run.shown = res; run.scrub = null;
    $('#run').classList.add('stop'); $('#run-label').textContent = 'Arrêter'; $('#sheet').hidden = true;
    if (replay) go('dyno');
  }
  function stopAnim(skip) {
    const a = run.anim; if (!a) return; run.anim = null;
    if (!a.replay) { run.cur = a.res; run.passes.push({ label: a.res.pass, res: a.res }); finishPull(a.res); if (!skip && run.queue && run.queue.length) { nextPass(); return; } afterTest(); }
    $('#run').classList.remove('stop'); $('#run-label').textContent = 'Lancer l\'essai';
    run.live = { rpm: 0, b: 1, egt: 300, smoke: 0, hp: 0, nm: 0 };
    drawAll(); renderSheet(); renderVerdict();
  }
  /* commandes clients v3 : clients recurrents avec reputation, objectifs multiples, delai en essais, primes */
  const JOBPAY = [0, 600, 1000, 1600, 2400], SIZE = ['Petite', 'Moyenne', 'Grosse'], KIND = { reprog: 'Pièces fournies', piece: 'Pièces à monter', heat: 'Test chaleur', chrono: 'Chrono 0-100' };
  /* nom, type, rang minimum pour apparaitre */
  const CLIENTS = [['Karim', 'Étudiant', 0], ['Noah', 'Étudiant', 0], ['Hugo', 'Étudiant', 0], ['Léa', 'Particulier', 0], ['Mathis', 'Particulier', 0], ['Auto-école Moreau', 'Pro', 0], ['Sofia', 'Particulier', 1], ['Chloé', 'Particulier', 1], ['Yanis', 'Particulier', 1], ['Camille', 'Particulier', 1], ['Taxi Lumière', 'Pro', 1], ['Garage Dupont', 'Garage', 1], ['Inès', 'Particulier', 2], ['Atelier Bernard', 'Garage', 2], ['Équipe Vélocité', 'Team', 2], ['Team Apex', 'Team', 3]];
  const CNOTE = { 'Étudiant': 'Petit budget, paie vite, pas trop exigeant.', 'Particulier': 'Veut une voiture fiable au quotidien.', 'Pro': 'Usage intensif : la fiabilité passe avant tout.', 'Garage': 'Sous-traitance : exige un réglage propre.', 'Team': 'Préparation de saison : exigeant, bien payé.' };
  const CMULT = { 'Étudiant': 0.85, 'Particulier': 1, 'Pro': 1.05, 'Garage': 1.12, 'Team': 1.25 };
  const REPN = ['Nouveau', 'Connu', 'Fidèle', 'VIP'], REPK = [1, 1.08, 1.16, 1.3];
  const repLvl = r => (r < 1 ? 0 : r < 3 ? 1 : r < 6 ? 2 : 3);
  const clientOf = name => { const m = S.meta; if (!m.clients) m.clients = {}; return m.clients[name] || (m.clients[name] = { rep: 0, done: 0, fail: 0 }); };
  const sizeOf = c => { const hp = ENG[c.engine].P * 1.341; return hp < 130 ? 0 : hp < 300 ? 1 : 2; };
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const maxStage = () => Math.max(1, ...Object.keys(S.career.stage || {}).map(k => S.career.stage[k] || 1));
  const isLoan = id => (S.meta.jobs || []).some(j => j.state === 'acc' && j.loan && j.car === id);
  function stockRoad(id) {
    const k = 'road:' + id; if (!qStock[k]) { const c0 = CAR[id], cf = TL_.makeCfg(c0, c0.engine, []); qStock[k] = TL_.roadTest(cf, TL_.simulate(cf, TL_.stockMaps(ENG[c0.engine]), 100), D.SPEC[id]); }
    return qStock[k];
  }
  const chronoTarget = (id, n, strict) => { const t0 = stockRoad(id).t100; return Math.round(Math.min(t0 / Math.sqrt(1 + TLC.gainTarget(ENG[CAR[id].engine], n) * (strict ? 0.6 : 0.45)) + 0.15, t0 * 0.96) * 10) / 10; };
  const jobPay = j => Math.round(j.pay * REPK[repLvl(clientOf(j.client).rep)] / 50) * 50;
  function newJob(size) {
    const p = S.career, rk = rankOf(S.meta.xp).i, car_ = rnd(D.CARS.filter(c => sizeOf(c) === size)), eng = ENG[car_.engine], own = p.owned.includes(car_.id);
    const cli = rnd(CLIENTS.filter(c => c[2] <= rk)), ct = cli[1];
    let cap = Math.min(size === 0 ? 3 : 5, maxStage() + 1); if (size === 2) cap = Math.max(cap, 2);
    let n = 1 + Math.floor(Math.random() * cap); if (size === 2 && n < 2 && cap >= 2) n = 2;
    if (own) n = Math.min(n, Math.min(5, p.stage[car_.id] || 1));
    let strict = Math.random() < ({ 'Team': 0.7, 'Garage': 0.7, 'Étudiant': 0.15 }[ct] || 0.4);
    if (strict && !TLT.gallery(car_, car_.engine, TLC.stagePack(eng, n), n).list.some(x => x.level === 0 && x.gain >= TLC.gainTarget(eng, n) * 0.95)) strict = false;
    const r = Math.random(); let kind = r < 0.32 ? 'reprog' : r < 0.62 ? 'piece' : r < 0.8 ? 'heat' : 'chrono';
    const sr = stockRoad(car_.id); if (kind === 'chrono' && !(sr.t100 && sr.t100 < 25 && chronoTarget(car_.id, n, strict) >= 4.5)) kind = 'reprog';
    const gain = Math.round(TLC.gainTarget(eng, n) * (strict ? 0.95 : 0.85) * 100) / 100;
    const mult = [0.8, 1, 1.6][size] * (kind === 'piece' ? 1.1 : kind === 'heat' ? 1.25 : kind === 'chrono' ? 1.15 : 1) * (strict ? 1.3 : 1) * CMULT[ct];
    const total = 6 + (strict ? 0 : 3) + (kind === 'piece' ? 2 : 0);
    return { v: 3, id: Date.now() + '' + Math.floor(Math.random() * 100000), car: car_.id, n, gain, strict, kind, size, client: cli[0], ctype: ct, state: 'new', loan: false, total, left: total, tmax: kind === 'chrono' ? chronoTarget(car_.id, n, strict) : 0, pay: Math.max(150, Math.round(JOBPAY[n] * mult * (0.9 + Math.random() * 0.25) / 50) * 50) };
  }
  function jobsList() {
    const m = S.meta;
    if (!m.jobs || m.jobs.some(j => j.v !== 3)) { (m.jobs || []).forEach(j => { if (j.state === 'acc' && j.loan) m.returns = (m.returns || []).concat(j.car); }); m.jobs = []; processReturns(); }
    while (m.jobs.length < 6) { const cnt = [0, 0, 0]; m.jobs.forEach(j => cnt[j.size]++); const mn = Math.min(...cnt), c = [0, 1, 2].filter(i => cnt[i] === mn); m.jobs.push(newJob(rnd(c))); }
    return m.jobs;
  }
  function processReturns() {
    const p = S.career, rt = S.meta.returns || []; if (!rt.length) return;
    rt.forEach(id => { p.owned = p.owned.filter(x => x !== id); delete p.stage[id]; delete p.cars[id]; if (p.carId === id) { p.carId = p.owned[0]; touch(); } });
    S.meta.returns = []; save();
  }
  function acceptJob(id) {
    const p = S.career, j = jobsList().find(x => x.id === id); if (!j || !career()) return;
    if (j.state === 'acc') return selectCar(j.car);
    if (S.meta.jobs.filter(x => x.state === 'acc').length >= 2) return toast('Deux commandes en cours maximum : livre-en une d\'abord.');
    if (!p.owned.includes(j.car)) { p.owned.push(j.car); j.loan = true; if (j.n > 1) p.stage[j.car] = j.n; }
    j.state = 'acc'; j.left = j.total; p.carId = j.car; touch();
    if (j.kind !== 'piece') { const m0 = p.money; p.money += 1e7; installPack(j.n); p.money = m0; }
    else { const cost = TLC.missingFromPack(cfg(), j.n).reduce((a, q) => a + PART[q].price, 0); j.advance = cost; p.money += cost; }
    save(); renderHeader();
    toast(j.client + ' : ' + (j.kind === 'piece' ? 'avance de ' + eur(j.advance) + ' pour les pièces du Stage ' + j.n + '. Monte-les (onglet Pièces).' : 'pièces du Stage ' + j.n + ' fournies et montées.') + ' Tu as ' + j.total + ' essais.');
    selectCar(j.car);
  }
  function dropJob(j) { if (j.loan) S.meta.returns = (S.meta.returns || []).concat(j.car); S.meta.jobs.splice(S.meta.jobs.indexOf(j), 1); }
  function abandonJob(id) {
    const p = S.career, j = (S.meta.jobs || []).find(x => x.id === id); if (!j) return;
    if (j.advance && p.money < j.advance) return toast('Pour abandonner il faut rendre l\'avance du client (' + eur(j.advance) + ').');
    if (j.advance) p.money -= j.advance;
    if (j.state === 'acc' && j.left < j.total) { const c = clientOf(j.client); c.rep = Math.max(0, c.rep - 1); }
    dropJob(j); processReturns(); save(); renderHeader(); renderQuests();
  }
  function failJob(j) {
    const p = S.career, c = clientOf(j.client); c.rep = Math.max(0, c.rep - 1); c.fail++;
    if (j.advance) p.money = Math.max(0, p.money - j.advance);
    dropJob(j);
    toast('Délai dépassé : ' + j.client + ' reprend sa voiture' + (j.advance ? ' (avance de ' + eur(j.advance) + ' rendue)' : '') + '. Sa confiance baisse.');
    renderHeader();
  }
  /* livrable maintenant ? best = meilleur passage de l'essai, gain = gain de puissance a 100 % */
  function jobOk(j, best, gain, type, heatLoss) {
    if (best.pedal !== 100) return false;
    if (j.strict ? best.sum.level !== 0 : best.sum.level === 2) return false;
    if (j.kind === 'chrono') { const r = roadNow().cur; return !!(r.t100 && r.t100 <= j.tmax); }
    if (gain < j.gain) return false;
    if (j.kind === 'heat') return type === 'heat' && heatLoss !== null && heatLoss <= 0.05;
    if (type === 'partial') return false;
    return !(j.kind === 'piece' && TLC.missingFromPack(cfg(), j.n).length);
  }
  function checkJobs(best, gain, type, heatLoss) {
    if (!career() || !S.meta.jobs) return;
    let paid = 0;
    S.meta.jobs.filter(j => j.state === 'acc' && j.car === P().carId).forEach(j => {
      j.left--;
      if (jobOk(j, best, gain, type, heatLoss)) {
        let f = 1; const bonus = [];
        if (!j.strict && best.sum.level === 0) { f += 0.12; bonus.push('réglage propre +12 %'); }
        if (best.grade.score >= 16) { f += 0.1; bonus.push('note A +10 %'); }
        if (j.left >= Math.ceil(j.total / 2)) { f += 0.1; bonus.push('livré vite +10 %'); }
        const amt = Math.round(jobPay(j) * f / 50) * 50, c = clientOf(j.client);
        P().money += amt; paid += amt; c.done++; c.rep += bonus.length >= 2 ? 2 : 1; addXp(30 + 10 * j.n + 15 * j.size);
        dropJob(j);
        toast(j.client + ' est content : +' + eur(amt) + (bonus.length ? ' (' + bonus.join(', ') + ')' : '') + (j.loan ? ' · voiture rendue' : ''));
      } else if (j.left <= 0) failJob(j);
    });
    if (paid) { S.meta.flags.jobs = (S.meta.flags.jobs || 0) + 1; renderHeader(); }
  }
  function jobReqs(j) {
    const live = j.state === 'acc' && P().carId === j.car; let res = null, gain = 0;
    if (live) { res = TL_.simulate(cfg(), cs().maps, 100); gain = res.sum.hp / stockRes(100).sum.hp - 1; }
    const L = [], lv = res ? res.sum.level : 9;
    if (j.kind === 'chrono') L.push({ t: '0 à 100 km/h en ' + j.tmax.toFixed(1) + ' s ou moins', ok: live ? (roadNow().cur.t100 || 99) <= j.tmax : null });
    else L.push({ t: '+' + N0(j.gain * 100) + ' % de puissance à 100 %', ok: live ? gain >= j.gain : null });
    L.push({ t: j.strict ? 'Aucun voyant allumé' : 'Aucun voyant rouge', ok: live ? (j.strict ? lv === 0 : lv < 2) : null });
    if (j.kind === 'heat') L.push({ t: 'Test chaleur : moins de 5 % de perte', ok: null });
    if (j.kind === 'piece') L.push({ t: 'Pièces du Stage ' + j.n + ' montées', ok: live ? !TLC.missingFromPack(cfg(), j.n).length : null });
    return L;
  }
  function afterTest() {
    const ps = run.passes; if (!ps.length) return;
    const full = ps.filter(q => q.res.pedal === 100), best = (full.length ? full[full.length - 1] : ps[ps.length - 1]).res, stock = stockRes(best.pedal), gain = best.sum.hp / stock.sum.hp - 1, m = S.meta;
    let heatLoss = null; if (run.type === 'heat') heatLoss = Math.max(0, 1 - ps[ps.length - 1].res.sum.hp / ps[0].res.sum.hp);
    run.heatLoss = heatLoss; m.tests++; m.carsTried[P().carId] = 1; m.flags.streak = best.sum.level < 2 ? (m.flags.streak || 0) + 1 : 0;
    if (best.pedal === 100 && best.sum.level < 2) { const rc = m.rec[P().carId]; if (!rc || best.sum.hp > rc.hp) { m.rec[P().carId] = { hp: Math.round(best.sum.hp), nm: Math.round(best.sum.nm), score: best.grade.score }; if (rc) toast('Nouveau record perso : ' + N0(best.sum.hp) + ' ch'); } }
    addXp(10 + Math.max(0, Math.round(gain * 30)) + ({ S: 40, A: 25, B: 12 }[best.grade.letter] || 0) + (run.type !== 'full' ? 15 : 0));
    checkJobs(best, gain, run.type, heatLoss);
    checkQuests({ gain: best.pedal === 100 ? gain : 0, level: best.sum.level, score: best.grade.score, hp: best.pedal === 100 ? best.sum.hp : 0, type: run.type, heatLoss });
    checkAch({ tests: m.tests, gain: best.pedal === 100 ? gain : 0, res: best, type: run.type, heatLoss }); checkRoadAch(); save();
  }
  function finishPull(res) {
    const c = cfg(), p = P(), car_ = car(), eng = ENG[cs().engine];
    const step = 4, sr = { rpm: [], hp: [], nm: [], b: [], egt: [], smoke: [] };
    for (let i = 0; i < res.n; i += step) { Object.keys(sr).forEach(q => sr[q].push(+res[q][i].toFixed(q === 'b' ? 2 : 1))); }
    p.hist.unshift({ id: Date.now(), carId: p.carId, type: res.type || 'full', pass: res.pass || '', label: car_.brand + ' ' + car_.model, engine: eng.name, parts: cs().parts.length, pedal: res.pedal, hp: res.sum.hp, hpRpm: res.sum.hpRpm, nm: res.sum.nm, nmRpm: res.sum.nmRpm, grade: { score: res.grade.score, letter: res.grade.letter }, level: res.sum.level, stage: res.stage, mode: S.mode, series: sr });
    if (p.hist.length > 40) p.hist.length = 40;
    stageCheck(res);
    save();
  }
  function stageCheck(res) {
    const p = P(), n = curStage(), eng = stEng(), target = TLC.gainTarget(eng, n);
    if (res.pedal !== 100 || (res.type === 'heat' && res.iat) || (career() && isLoan(p.carId))) return;
    const gain = res.sum.hp / stockRes(100).sum.hp - 1;
    if (gain >= target * 0.97 && res.sum.level < 2) {
      const key = p.carId + ':' + n;
      if (career()) {
        if (!p.done[key]) { const pay = Math.round(D.STAGES[n - 1].pay * (0.8 + 0.4 * res.grade.score / 20) / 50) * 50; p.done[key] = res.grade.score; p.money += pay; if (n < 5) p.stage[p.carId] = n + 1; toast('Stage ' + n + ' réussi ! +' + eur(pay)); renderHeader(); }
      } else if (!p.done[key]) { p.done[key] = res.grade.score; toast('Objectif du Stage ' + n + ' atteint'); }
      addXp(80 + 40 * n);
    }
  }

  /* ------------------------------------------------------------ vues / navigation */
  function go(view, mapId) {
    if (view !== 'dyno' && S.meta.returns && S.meta.returns.length) processReturns();
    document.body.dataset.view = view; $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.view === view));
    if (mapId) S.mapId = mapId;
    renderView(view); window.scrollTo({ top: 0 });
  }
  function renderView(v) {
    v = v || document.body.dataset.view;
    ({ dyno: renderDyno, maps: renderMaps, parts: renderParts, garage: renderGarage, stages: renderStages, quests: renderQuests, hist: renderHist }[v] || (() => { }))();
  }
  function renderHeader() {
    $('#mode').value = S.mode; const m = $('#money'); m.hidden = !career(); m.textContent = eur(P().money || 0); renderRank();
  }
  function renderAll() { touch(); renderHeader(); renderView(); }

  /* ------------------------------------------------------------ BANC */
  const LAMPS = [['egt', 'EGT', 'egt'], ['smoke', 'FUMÉE', 'smoke_v'], ['pcp', 'PRESSION', 'pcp'], ['knock', 'CLIQUETIS', 'knock'], ['lean', 'RICHESSE', 'lambda'], ['turbo', 'TURBO', 'turbo_v'], ['clutch', 'EMBRAYAGE', 'clutch_v'], ['gear', 'BOÎTE', 'clutch_v']];
  /* ------------------------------------------------------------ essai route (modele simule) + defis de rue */
  const fmtT = (t, max) => (t === null || t === undefined || t > (max || 60) ? '—' : t.toFixed(2) + ' s');
  function roadNow() {
    const id = P().carId;
    if (!cache.road) {
      const spec = D.SPEC[id], c = cfg(), cur = TL_.simulate(c, cs().maps, 100);
      if (!cache.roadStock) cache.roadStock = {};
      if (!cache.roadStock[id]) { const c0 = car(); cache.roadStock[id] = TL_.roadTest(TL_.makeCfg(c0, c0.engine, []), stockRes(100), spec); }
      cache.road = { st: cache.roadStock[id], cur: TL_.roadTest(c, cur, spec), level: cur.sum.level };
    }
    return cache.road;
  }
  function checkRoadAch() { if (isLoan(P().carId)) return; const r = roadNow(); if (r.level < 2) checkAch({ road: r.cur }); }
  function renderRoad() {
    const el = $('#road'); if (!el) return;
    const r = roadNow(), a = r.st, b = r.cur, d = (x, y) => (x && y ? (y - x > 0 ? '+' : '') + (y - x).toFixed(2) + ' s' : '');
    const row = (n, x, y, mx) => '<tr><td>' + n + '</td><td>' + fmtT(x, mx) + '</td><td><b>' + fmtT(y, mx) + '</b></td><td class="' + (y < x ? 'up' : y > x ? 'dn' : '') + '">' + (x < (mx || 60) && y < (mx || 60) ? d(x, y) : '') + '</td></tr>';
    const tips = [];
    if (b.slip > 0.12) tips.push('Ta voiture patine ' + N0(b.slip * 100) + ' % du départ : monte des pneus plus collants (semi-slick, slick ou drag radial) ou une suspension de départ.');
    else if (b.slip > 0.03) tips.push('Un peu de patinage au départ : de meilleurs pneus gagneraient quelques centièmes.');
    if (b.drive === 'F' && b.t100 && b.t100 < 6) tips.push('Traction avant : le poids se reporte à l\'arrière au départ, les pneus limitent vite les chronos.');
    el.innerHTML = '<div class="panel-head"><h2>Essai route <button type="button" class="q" data-g="road" aria-label="Explication : essai route">?</button></h2><span class="chip">' + N0(b.mass) + ' kg · ' + ({ F: 'traction', R: 'propulsion', A: 'intégrale' }[b.drive]) + '</span></div>' +
      '<p class="vd-note">Chronos simulés à partir de ta courbe de puissance, de la masse, des pneus et de la transmission (valeurs approximatives, pas des mesures réelles).</p>' +
      '<table class="passes"><thead><tr><th></th><th>D\'origine</th><th>Actuel</th><th>Écart</th></tr></thead><tbody>' +
      row('0 à 100 km/h', a.t100, b.t100) + row('0 à 200 km/h', a.t200, b.t200, 45) + row('400 m départ arrêté', a.t400, b.t400) +
      '<tr><td>Vitesse en bout de 400 m</td><td>' + (a.trap ? N0(a.trap) + ' km/h' : '—') + '</td><td><b>' + (b.trap ? N0(b.trap) + ' km/h' : '—') + '</b></td><td></td></tr></tbody></table>' +
      (tips.length ? '<ul class="road-tips">' + tips.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>' : '');
    checkRoadAch();
  }
  function renderDyno() {
    const c = cfg(), cr = car(), k = cs(), eng = c.eng;
    $('#car-name').textContent = cr.brand + ' ' + cr.model;
    $('#eng-name').textContent = eng.name + ' · ' + (c.c.diesel ? 'diesel' : 'essence') + ' · ' + (c.turbo ? 'turbo' : 'atmo');
    const nb = k.parts.length; $('#parts-tag').textContent = nb ? nb + ' pièce' + (nb > 1 ? 's' : '') + ' montée' + (nb > 1 ? 's' : '') : 'Pièces d\'origine';
    const n = curStage(), t = TLC.gainTarget(stEng(), n), done = P().done[P().carId + ':' + n];
    $('#jobbar').innerHTML = '<b>Stage ' + n + '</b><span>objectif : +' + N0(t * 100) + ' % de puissance</span>' + (done !== undefined ? '<span class="chip ok">réussi</span>' : '<span class="chip acc">en cours</span>');
    $$('#pedal button').forEach(b => b.classList.toggle('on', +b.dataset.pedal === P().pedal));
    $$('#testtype button').forEach(b => b.classList.toggle('on', b.dataset.test === S.testType));
    $('#test-desc').textContent = TESTS[S.testType][1];
    $('#pedal').style.opacity = S.testType === 'full' ? 1 : 0.4;
    $('#lg-last').hidden = !run.last;
    drawAll(); renderSheet(); renderVerdict(); renderRoad();
  }
  function lampsHtml(res, i) {
    const c = cfg(), out = []; let fl = res && res.sum ? res.sum.flags : null;
    LAMPS.forEach(([key, lab, g]) => {
      if (c.c.diesel && (key === 'knock' || key === 'lean')) return; if (!c.c.diesel && (key === 'smoke' || key === 'pcp')) return; if (!c.turbo && key === 'turbo') return;
      const lv = fl ? fl[key] : 0; out.push('<button type="button" class="lamp' + (lv === 2 ? ' r' : lv === 1 ? ' w' : '') + '" data-g="' + g + '" aria-label="' + lab + ' : ce que ça veut dire">' + lab + '</button>');
    });
    return out.join('');
  }
  function verdictHtml(v, withGo) {
    const li = (x, k) => '<li class="' + k + '"><b>' + esc(x.t) + '</b><span>' + esc(x.x) + '</span>' + (withGo && x.go ? '<button type="button" class="ghost" data-go="' + x.go.view + '" data-map="' + (x.go.map || '') + '">' + (x.go.view === 'maps' ? 'Corriger' : 'Pièces') + '</button>' : '') + '</li>';
    return '<div class="vd-cols"><div class="vd-col good"><h3>Ce qui est bien</h3><ul>' + (v.good.length ? v.good.map(x => li(x, 'g')).join('') : '<li class="n">Rien à signaler pour le moment.</li>') + '</ul></div>' +
      '<div class="vd-col bad"><h3>Ce qui est nul</h3><ul>' + (v.bad.length ? v.bad.map(x => li(x, 'b')).join('') : '<li class="n">Rien de grave : bien joué.</li>') + '</ul></div></div>';
  }
  function renderVerdict() {
    const el = $('#verdict'); if (!el) return;
    if (!cache.verd) {
      const c = cfg(), k = cs(), res = TL_.simulate(c, k.maps, 100), stock = stockRes(100), sc = stageCtx();
      res.grade = TLC.grade(c, res, stock, sc); cache.verd = { v: TLT.verdict(c, res, stock, sc), res };
    }
    const d = cache.verd, g = d.res.grade, lab = { ok: ['Réglage sain', 'ok'], warn: ['À améliorer', 'warn'], bad: ['Dangereux', 'bad'] }[d.v.rating];
    el.innerHTML = '<div class="panel-head"><h2>Bilan de la configuration <button type="button" class="q" data-g="bilan" aria-label="Explication : bilan">?</button></h2><span class="chip ' + lab[1] + '">' + lab[0] + ' · note estimée ' + g.score.toFixed(1) + '/20</span></div>' +
      '<p class="vd-note">Analyse automatique des cartes et des pièces actuelles à 100 % de pédale. Elle se met à jour dès que tu changes quelque chose.</p>' + verdictHtml(d.v, true);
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
    else line = 'Origine : ' + N0(st.sum.hp) + ' ch, ' + N0(st.sum.nm) + ' Nm. Règle les cartes ou monte des pièces, puis lance un essai.';
    $('#ro-line').textContent = line;
  }
  function renderChain(res, scrub) {
    const c = cfg(); res = res && res.fWish ? res : stockRes(P().pedal); let i;
    if (run.anim && res === run.shown) i = run.anim.i; else if (scrub != null) i = scrub; else i = res.sum ? res.sum.iNm : 0;
    i = Math.max(0, Math.min(res.rpm.length - 1, i));
    const rows = [['Demande conducteur', res.fWish[i]], ['Limiteur de couple', res.fTq[i]], [c.c.diesel ? 'Limiteur de fumée' : 'Air disponible', res.fAir[i]], ['Injecteurs / pompe', res.fInj[i]]];
    const mx = Math.max(...rows.map(r => r[1])) * 1.05, win = res.lim[i];
    $('#chain-rows').innerHTML = rows.map((r, k) => '<div class="cr' + (k === win ? ' win' : '') + '"><span>' + r[0] + '</span><div class="bar-b"><i style="width:' + Math.min(100, r[1] / mx * 100) + '%"></i></div><b>' + r[1].toFixed(1) + '</b></div>').join('');
    $('#chain-at').textContent = 'à ' + N0(res.rpm[i]) + ' tr/min · ' + N0(res.nm[i]) + ' Nm · ' + N0(res.hp[i]) + ' ch';
    const flc = (v, a, r) => (v > r ? 'r' : v > a ? 'w' : ''), b = res.b[i];
    const items = [];
    if (c.turbo) items.push(['PRESSION TURBO bar', b.toFixed(2), Math.min(100, (b - 1) / 2.4 * 100), flc(b, c.prMax, c.prMax * 1.08)]);
    items.push(['EGT °C', N0(res.egt[i]), Math.min(100, (res.egt[i] - 300) / (c.egtR - 300 + 100) * 100), flc(res.egt[i], c.egtA, c.egtR)]);
    if (c.c.diesel) { items.push(['FUMÉE %', N0(res.smoke[i]), Math.min(100, res.smoke[i]), flc(res.smoke[i], 35, 60)]); items.push(['PRESSION CYLINDRE bar', N0(res.pcp[i]), Math.min(100, res.pcp[i] / (c.pcpMax + 20) * 100), flc(res.pcp[i], c.pcpMax - 15, c.pcpMax)]); }
    else { items.push(['MARGE CLIQUETIS °', (res.kla[i] - res.timing[i]).toFixed(1), Math.max(0, Math.min(100, 50 + (res.kla[i] - res.timing[i]) * 6)), (res.sev[i] > 2.5 ? 'r' : res.sev[i] > 0.3 ? 'w' : '')]); items.push(['RICHESSE lambda', res.lam[i].toFixed(2), Math.min(100, (res.lam[i] - 0.7) / 0.5 * 100), res.lam[i] > 1.1 ? 'r' : res.lam[i] > 1.03 ? 'w' : '']); }
    $('#mini').innerHTML = items.map(m => '<div class="mini-item"><span>' + m[0] + '</span><b>' + m[1] + '</b><div class="meter"><i class="' + m[3] + '" style="width:' + Math.max(2, m[2]) + '%"></i></div></div>').join('');
    // bande des limiteurs
    const bins = 36, cnt = Array.from({ length: bins }, () => [0, 0, 0, 0]);
    res.rpm.forEach((r, q) => { const bi = Math.min(bins - 1, Math.floor((r - res.lo) / (res.hi - res.lo) * bins)); cnt[bi][res.lim[q]]++; });
    $('#strip').innerHTML = cnt.map(a => '<i class="lim' + a.indexOf(Math.max(...a)) + '" style="width:' + 100 / bins + '%"></i>').join('');
    $('#strip-leg').innerHTML = '<span class="lg"><i class="sw lim0"></i>Pédale</span><span class="lg"><i class="sw lim1"></i>Limiteur couple</span><span class="lg"><i class="sw lim2"></i>' + (c.c.diesel ? 'Fumée' : 'Air') + '</span><span class="lg"><i class="sw lim3"></i>Injecteurs</span>';
  }
  function passTable() {
    const ps = run.passes, st = r => stockRes(r.pedal).sum.hp;
    return '<table class="stats passes"><thead><tr><th>Passage</th><th>Puissance</th><th>Couple</th><th>Note</th><th>Voyants</th></tr></thead><tbody>' + ps.map((q, i) => {
      const r = q.res, s0 = r.sum, d = s0.hp / st(r) - 1, loss = i && run.type === 'heat' ? ' <small class="dn">(' + N0((s0.hp / ps[0].res.sum.hp - 1) * 100) + ' %)</small>' : '';
      return '<tr><td>' + esc(q.label) + '</td><td>' + N0(s0.hp) + ' ch <small class="' + (d >= 0 ? 'up' : 'dn') + '">' + (d >= 0 ? '+' : '') + N0(d * 100) + ' %</small>' + loss + '</td><td>' + N0(s0.nm) + ' Nm</td><td>' + r.grade.letter + ' · ' + r.grade.score.toFixed(1) + '</td><td><span class="chip ' + (s0.level === 2 ? 'bad' : s0.level === 1 ? 'warn' : 'ok') + '">' + (s0.level === 2 ? 'rouge' : s0.level === 1 ? 'orange' : 'aucun') + '</span></td></tr>';
    }).join('') + '</tbody></table>' + (run.type === 'heat' && run.heatLoss !== null ? '<p class="heat-note">Perte de puissance à chaud : <b>' + (run.heatLoss * 100).toFixed(1) + ' %</b>. ' + (run.heatLoss <= 0.03 ? 'Le refroidissement tient la route.' : run.heatLoss <= 0.07 ? 'Acceptable, mais un intercooler ou un meilleur refroidissement aiderait.' : 'Trop de perte : l\'air chaud et le cliquetis te coûtent cher.') + '</p>' : '');
  }
  function renderSheet() {
    const el = $('#sheet'), res = run.cur; if (!res || run.anim || !res.sum || !res.grade) { el.hidden = true; return; }
    const st = stockRes(res.pedal).sum, s = res.sum, g = res.grade, c = cfg(), pc = (v, w) => (v / w - 1) * 100;
    const row = (lab, v, o, unit, dec) => '<tr><td>' + lab + '</td><td>' + (v === null ? '-' : v.toFixed(dec || 0) + ' ' + unit) + '</td><td class="' + (o === null ? '' : o >= 0 ? 'up' : 'dn') + '">' + (o === null ? '' : (o >= 0 ? '+' : '') + o.toFixed(0) + ' %') + '</td></tr>';
    const names = { egt: 'EGT', smoke: 'Fumée', pcp: 'Pression cylindre', knock: 'Cliquetis', turbo: 'Turbo', clutch: 'Embrayage', gear: 'Boîte', lean: 'Mélange pauvre' };
    const chips = Object.keys(s.flags).filter(k => s.flags[k]).map(k => '<span class="chip ' + (s.flags[k] === 2 ? 'bad' : 'warn') + '">' + names[k] + '</span>').join('') || '<span class="chip ok">Aucun voyant</span>';
    el.hidden = false;
    el.innerHTML = '<div class="panel-head"><h2>Rapport d\'essai · ' + esc(TESTS[run.type || 'full'][0]) + ' <button type="button" class="q" data-g="grade" aria-label="Explication : note">?</button></h2><button type="button" class="ghost" id="replay">Rejouer</button></div>' +
      '<div class="grade"><div class="grade-l ' + g.letter + '">' + g.letter + '</div><div class="grade-s"><b>' + g.score.toFixed(1) + ' / 20</b><br>Performance ' + g.perf + '/10 · Sécurité ' + g.safety + '/6 · Agrément ' + g.drive + '/4</div></div>' +
      '<table class="stats">' + row('Puissance max à ' + N0(s.hpRpm) + ' tr/min', s.hp, pc(s.hp, st.hp), 'ch') + row('Couple max à ' + N0(s.nmRpm) + ' tr/min', s.nm, pc(s.nm, st.nm), 'Nm') +
      row('EGT max', s.egt, null, '°C') + (c.c.diesel ? row('Fumée max', s.smoke, null, '%') + row('Pression cylindre max', s.pcp, null, 'bar') : row('Cliquetis max', s.sev, null, '°', 1)) + (c.turbo ? row('Pression turbo max', s.pr, null, 'bar', 2) : '') + '</table>' +
      (run.passes && run.passes.length > 1 ? passTable() : '') + '<div class="flags">' + chips + '</div>' + verdictHtml(res.verdict || { good: [], bad: [] }, true) + '<div class="coach-h">Le coach</div><div class="coach">' + res.coach.map((m, k) => '<div class="cmsg c-' + m.lv + '"><b>' + esc(m.t) + '</b><p>' + esc(m.x) + '</p>' + (m.go ? '<button type="button" class="ghost" data-go="' + m.go.view + '" data-map="' + (m.go.map || '') + '">' + (m.go.view === 'maps' ? 'Ouvrir la carte' : 'Voir les pièces') + '</button>' : '') + '</div>').join('') + '</div>';
  }

  /* boucle d'animation */
  function frame(ts) {
    requestAnimationFrame(frame);
    if (document.body.dataset.view !== 'dyno') return;
    const a = run.anim;
    if (a) {
      const res = a.res, dur = a.dur, k = Math.min(1, (ts - a.t0) / dur), i = Math.min(res.rpm.length - 1, Math.floor(k * res.rpm.length));
      a.i = i; run.shown = res; run.live = { rpm: res.rpm[i], b: res.b[i], egt: res.egt[i], smoke: res.smoke ? res.smoke[i] : 0, hp: res.hp[i], nm: res.nm[i] };
      if (!a.replay) run.cur = null;
      drawAll();
      if (k >= 1) stopAnim();
    }
    scene.render(car(), run.live, ts);
    DR.drawGauges($('#gauges'), run.live, cfg());
  }

  /* ------------------------------------------------------------ CARTES */
  let colorMode = 'limit', sel = { r0: 0, c0: 0, r1: 0, c1: 0 }, dragging = false, mode3d = false, rot = { az: 0.6 }, undo = [], stockMapCache = {};
  const defs = () => TL_.mapDefs(cfg().eng, cfg().turbo);
  const curDef = () => { const d = defs(); return d.find(x => x.id === S.mapId) || d[0]; };
  function stockMapOf(id) { const e = cs().engine; if (!stockMapCache[e]) stockMapCache[e] = TL_.stockMaps(ENG[e]); return stockMapCache[e][id]; }
  const fmtV = (v, def) => v.toFixed(def.dec);
  /* assistant carto : etapes, astuce de la carte ouverte, correction des cases hors limite */
  const TIPS = {
    wish: 'Demande conducteur : ce que l\'ECU essaie de fournir selon la pédale. Monte un peu les lignes hautes (80-100 %), jamais plus que ce que le moteur et l\'embrayage supportent.',
    tqlim: 'Limiteur de couple : le plafond. Monte-le par petits pas là où il bloque (le coach te dit où), puis vérifie EGT et fumée.',
    smoke: 'Limiteur de fumée : plus de carburant par cycle à basse pression d\'air. Trop haut = fumée noire et EGT qui grimpe.',
    lambda: 'Richesse : plus bas = plus riche = plus frais. Garde 0,80 à 0,88 à pleine charge sur un turbo essence.',
    boost: 'Pression de turbo : monte par petits pas, surtout au milieu de la plage. Au-delà de ce que le turbo tient, il surrégime.',
    ign: 'Avance : chaque degré donne un peu de couple mais rapproche du cliquetis. Monte 0,5 à 1° puis teste.',
    inj: 'Avance injection (diesel) : plus d\'avance = plus de couple mais plus de pression cylindre. Vise la zone utile.',
    timing: 'Avance : chaque degré donne un peu de couple mais rapproche du cliquetis. Monte 0,5 à 1° puis teste.',
    rev: 'Limiteur de régime : ne le monte pas au-delà de ce que le moteur supporte, tu y gagnes peu.'
  };
  function clampMap(id, env) {
    const k = cs(), data = k.maps[id], ref = env[id]; if (!data || !ref) return 0; let n = 0;
    k.maps[id] = data.map((row, i) => row.map((v, j) => { if (TLT.cellStatus(id, v, ref[i][j]) > 0) { n++; return ref[i][j]; } return v; })); return n;
  }
  function fixMaps(all) {
    const env = TLT.envelope(cfg(), PRE.stage), ids = all ? defs().map(d => d.id) : [curDef().id], k = cs(); let n = 0;
    ids.forEach(id => { if (k.maps[id]) { undo.push({ car: P().carId, id, data: k.maps[id].map(r => r.slice()), mode: S.mode }); n += clampMap(id, env); } });
    touch(); save(); renderMaps(); toast(n ? n + ' cases ramenées dans la limite du Stage ' + PRE.stage + '. Annule avec « Annuler ».' : 'Rien à corriger : tout est dans la limite.');
  }
  function renderHelp(env) {
    const c = cfg(), k = cs(), n = PRE.stage, el = $('#map-help'); if (!el) return;
    const miss = TLC.missingFromPack(c, n), stock = TL_.stockMaps(c.eng), ids = defs().map(d => d.id);
    let red = 0, yel = 0, changed = 0, here = 0;
    ids.forEach(id => { if (!k.maps[id]) return; const st = TLT.mapStatus(id, k.maps[id], env); yel += st.n[1]; red += st.n[2]; if (JSON.stringify(k.maps[id]) !== JSON.stringify(stock[id])) changed++; if (id === curDef().id) here = st.n[1] + st.n[2]; });
    const steps = [
      { ok: !miss.length, t: 'Monter les pièces du Stage ' + n, x: miss.length ? 'Sans le pack, le moteur ne peut pas suivre les cartes : il manque ' + miss.length + ' pièce' + (miss.length > 1 ? 's' : '') + '.' : 'Le pack du stage est monté.', b: miss.length ? '<button type="button" class="btn" data-quick="' + n + '">Tout-en-un : pack + carto</button>' : '' },
      { ok: changed > 0, t: 'Charger une carto prête', x: changed ? changed + ' carte' + (changed > 1 ? 's' : '') + ' modifiée' + (changed > 1 ? 's' : '') + ' par rapport à l\'origine.' : 'Les cartes sont encore celles de série : choisis une carto prête dans le bloc du haut (Standard est un bon départ).', b: '' },
      { ok: red + yel === 0, t: 'Rester dans la limite du stage', x: red + yel ? red + ' case' + (red > 1 ? 's' : '') + ' en rouge et ' + yel + ' en jaune sur toutes les cartes. Le coach te pénalisera et le moteur risque de lâcher.' : 'Tout est vert : tu respectes ce que le stage permet.', b: red + yel ? '<button type="button" class="btn orange" data-fixall="1">Corriger toutes les cartes</button>' : '' },
      { ok: false, t: 'Lancer un essai plein gaz', x: 'Seul l\'essai à 100 % valide le stage. Regarde ensuite le bilan « bien / nul » et corrige ce qu\'il te montre.', b: '<button type="button" class="ghost" data-view-go="dyno">Aller au banc</button>' }
    ];
    const next = steps.findIndex(s => !s.ok && s.t !== 'Lancer un essai plein gaz'), cur = next < 0 ? 3 : next;
    el.innerHTML = '<div class="panel-head"><h2>Assistant carto <button type="button" class="q" data-g="cartes" aria-label="Explication : assistant">?</button></h2><span class="chip acc">étape ' + (cur + 1) + ' / 4</span></div>' +
      '<ol class="mh-steps">' + steps.map((s, i) => '<li class="' + (s.ok ? 'ok' : i === cur ? 'now' : '') + '"><i>' + (s.ok ? '✓' : i + 1) + '</i><div><b>' + s.t + '</b><span>' + s.x + '</span>' + (i === cur || (!s.ok && s.b) ? s.b : '') + '</div></li>').join('') + '</ol>' +
      '<div class="mh-tip"><b>Astuce pour « ' + esc(curDef().name) + ' »</b><p>' + esc(TIPS[curDef().id] || 'Modifie par petits pas et teste souvent.') + '</p>' + (here ? '<p class="warn">' + here + ' case' + (here > 1 ? 's' : '') + ' dépasse' + (here > 1 ? 'nt' : '') + ' la limite sur cette carte.</p><button type="button" class="btn" data-fixmap="1">Ramener cette carte dans la limite</button>' : '<p class="ok">Cette carte est dans la limite du stage.</p>') + '</div>';
  }
  function renderMaps() {
    const c = cfg(), k = cs(), ds = defs(), def = curDef(); S.mapId = def.id;
    if (!PRE.init) { PRE.init = true; PRE.stage = curStage(); }
    renderPreset();
    const env = TLT.envelope(c, PRE.stage);
    $('#map-tabs').innerHTML = ds.map(d => { const w = k.maps[d.id] ? TLT.mapStatus(d.id, k.maps[d.id], env).worst : 0; return '<button type="button" role="tab" data-map="' + d.id + '" class="' + (d.id === def.id ? 'on' : '') + '"><small>' + (d.id === def.id ? '➤ ' : '') + 'CARTE ' + (ds.indexOf(d) + 1) + '</small>' + d.name + '<i class="dot s' + w + '" title="' + ['Dans la limite du stage', 'Dépassement léger', 'Dépassement fort'][w] + '"></i></button>'; }).join('');
    $$('#color-mode button').forEach(b => b.classList.toggle('on', b.dataset.cm === colorMode));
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
    const st = stockMapOf(def.id), u = usedSet(def), n = norm(), env = TLT.envelope(cfg(), PRE.stage), ms = TLT.mapStatus(def.id, data, env); let mn = 1e9, mx = -1e9; data.forEach(r => r.forEach(v => { mn = Math.min(mn, v); mx = Math.max(mx, v); })); if (mx - mn < 1e-9) mx = mn + 1;
    if (mode3d) { DR.draw3D($('#surface'), def, data, n, rot); }
    const hdr = def.cols.map((cv, j) => '<th data-col="' + j + '">' + (cv === 'max' ? 'Max' : cv) + '</th>').join('');
    let h = '<table><thead><tr><th class="corner rh" data-all="1">' + esc(def.rowLabel || '') + '</th>' + hdr + '</tr></thead><tbody>';
    data.forEach((row, i) => {
      h += '<tr><th class="rh" data-row="' + i + '">' + (def.rows.length === 1 ? 'Max' : (def.id === 'wish' ? def.rows[i] + ' %' : def.rows[i])) + '</th>';
      row.forEach((v, j) => {
        const t = (v - mn) / (mx - mn), isSel = i >= n.r0 && i <= n.r1 && j >= n.c0 && j <= n.c1, chg = st && st[i] && Math.abs(st[i][j] - v) > 1e-9;
        const sv = ms.grid[i][j], bgc = colorMode === 'heat' ? 'rgb(' + Math.round(27 + t * 215) + ',' + Math.round(33 + t * 59) + ',' + Math.round(50 - t * 25) + ')' : ['rgba(36,170,96,', 'rgba(236,176,32,', 'rgba(228,64,52,'][sv] + (0.2 + 0.32 * t).toFixed(2) + ')';
        h += '<td data-r="' + i + '" data-c="' + j + '" class="' + (isSel ? 'sel ' : '') + (chg ? 'chg ' : '') + 's' + sv + ' ' + (u && u.has(i + ',' + j) ? 'used' : '') + '" style="background:' + bgc + '">' + fmtV(v, def) + '</td>';
      });
      h += '</tr>';
    });
    $('#grid').innerHTML = h + '</tbody></table>';
    renderHelp(env);
    const tot = ms.n[0] + ms.n[1] + ms.n[2];
    $('#lim-sum').innerHTML = '<span class="ls-t">Limite du Stage ' + PRE.stage + '</span><span class="ls s0"><i></i>' + ms.n[0] + ' / ' + tot + ' dans la limite</span><span class="ls s1"><i></i>' + ms.n[1] + ' dépassement léger</span><span class="ls s2"><i></i>' + ms.n[2] + ' dépassement fort</span>' +
      '<span class="ls-h">Vert : dans ce que le stage permet. Jaune : tu dépasses un peu. Rouge : tu dépasses fort, la pièce ou le moteur risque de lâcher.</span>';
    let note = 'Clique une case, ou fais glisser pour en choisir plusieurs (clique un en-tête pour une ligne ou une colonne). ';
    const cells = (n.r1 - n.r0 + 1) * (n.c1 - n.c0 + 1); note = cells + ' case' + (cells > 1 ? 's' : '') + ' choisie' + (cells > 1 ? 's' : '') + '. ' + note + 'Trait orange : différent de l\'origine. Point blanc : zone utilisée au dernier essai.';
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

  /* cartos pretes : 4 réglages par stage, calcules pour cette voiture et ce moteur */
  const PRE = { stage: 1, style: 'std' };
  function renderPreset() {
    const c = cfg(), car_ = car(), n = Math.min(PRE.stage, 5), miss = TLC.missingFromPack(c, n), have = new Set(c.parts), pack = TLC.stagePack(c.eng, n);
    const g = TLT.gallery(car_, cs().engine, cs().parts, n), cost = miss.reduce((a, id) => a + PART[id].price, 0), lockSt = career() && n > unlocked(), canBuy = !career() || cost <= P().money;
    const flagTxt = f => Object.keys(f).filter(k => f[k]).map(k => ({ egt: 'EGT', smoke: 'fumée', pcp: 'pression cyl.', knock: 'cliquetis', turbo: 'turbo', clutch: 'embrayage', gear: 'boîte', lean: 'mélange' }[k]) + (f[k] === 2 ? ' !' : '')).join(', ');
    const cards = g.list.map(x => {
      const lvl = x.level, lab = lvl === 2 ? 'Danger' : lvl === 1 ? 'Attention' : 'Sûre', cls = lvl === 2 ? 'bad' : lvl === 1 ? 'warn' : 'ok', best = x.id === 'max';
      return '<div class="tcard' + (best ? ' best' : '') + '"><div class="tc-h"><b>' + (best ? '★ ' : '') + x.label + '</b><span class="chip ' + cls + '">' + lab + '</span></div><div class="tc-hp">' + N0(x.hp) + '<small>ch</small></div><div class="tc-s">' + N0(x.nm) + ' Nm · ' + (x.gain >= 0 ? '+' : '') + N0(x.gain * 100) + ' %</div><p>' + esc(x.tag) + '</p>' +
        '<div class="tc-f">' + (lvl ? esc(flagTxt(x.flags)) : 'Aucun voyant') + '</div><div class="tc-b"><button type="button" class="btn' + (best ? ' orange' : '') + '" data-load="' + x.id + '"' + (lockSt ? ' disabled' : '') + '>Charger</button>' + (miss.length ? '<button type="button" class="ghost" data-loadpk="' + x.id + '"' + (lockSt || !canBuy ? ' disabled' : '') + '>Pièces + carto</button>' : '') + '</div></div>';
    }).join('');
    $('#preset').innerHTML = '<div class="panel-head"><h2>Cartos prêtes · ' + esc(car_.brand + ' ' + car_.model) + ' <button type="button" class="q" data-g="stage" aria-label="Explication : stages">?</button></h2><span class="chip acc">objectif Stage ' + n + ' : +' + N0(g.target * 100) + ' %</span></div>' +
      '<p class="pre-intro">Quatre réglages complets, calculés pour ce moteur avec les pièces du stage. Charge-en un, lance un essai, puis affine à la main.</p>' +
      '<div class="preset-row"><div class="seg" id="pre-stage">' + [1, 2, 3, 4, 5].map(i => '<button type="button" data-st="' + i + '" class="' + (i === n ? 'on' : '') + '">Stage ' + i + '</button>').join('') + '</div>' + (lockSt ? '<span class="chip warn">Stage verrouillé</span>' : '') + '</div>' +
      '<div class="tcards">' + cards + '</div>' +
      '<div class="need">' + (pack.length ? pack.map(id => '<span class="' + (have.has(id) ? 'have' : 'miss') + '">' + (have.has(id) ? '✓ ' : '') + esc(PART[id].name) + '</span>').join('') : '<span class="have">Aucune pièce : reprogrammation seule</span>') + '</div>' +
      (miss.length ? '<p class="pre-warn">Ces cartos supposent que le pack du Stage ' + n + ' est monté' + (career() ? ' (' + eur(cost) + ' pour les pièces manquantes)' : '') + '. « Charger » écrit seulement les cartes : sans les pièces, le moteur ne peut pas les suivre. « Pièces + carto » monte tout.</p>' : '');
  }
  function loadTune(id, withParts) {
    const k = cs(), n = PRE.stage; let g = TLT.gallery(car(), k.engine, k.parts, n), x = g.list.find(q => q.id === id); if (!x) return;
    undo.push({ car: P().carId, id: S.mapId, data: k.maps[S.mapId].map(r => r.slice()), mode: S.mode });
    if (withParts) { installPack(n); g = TLT.gallery(car(), cs().engine, cs().parts, n); x = g.list.find(q => q.id === id) || x; }
    cs().maps = JSON.parse(JSON.stringify(x.maps)); touch(); save(); renderMaps(); toast('Carto « ' + x.label + ' » du Stage ' + n + ' chargée. Lance un essai pour la tester.');
  }

  /* ------------------------------------------------------------ PIÈCES */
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
      if (kitNow) { if (!k.naBackup) k.naBackup = clone(k.maps); k.maps = TL_.kitMaps(TL_.makeCfg(car(), k.engine, k.parts), k.naBackup); toast('Kit turbo monte : cartes de pression, richesse et avance réécrites par le kit.'); }
      else if (kitBefore) { if (k.naBackup) { k.maps = k.naBackup; k.naBackup = null; } k.parts = k.parts.filter(q => PART[q].only !== 't'); }
    }
    if (k.parts.some(isKit)) S.meta.flags.kit = true;
    touch(); save(); renderHeader(); renderParts(); checkAch();
  }
  function installPack(n) {
    const miss = TLC.missingFromPack(cfg(), n).sort((x, y) => (isKit(y) ? 1 : 0) - (isKit(x) ? 1 : 0));
    miss.forEach(id => { const p = PART[id]; if (!TLC.partAllowed(cfg(), p)) return; setPartSilent(p.slot, id); });
    renderHeader();
  }
  function setPartSilent(slot, id) { const t = toast; toast = () => { }; try { setPart(slot, id); } finally { toast = t; } }
  const compatTxt = p => p.cars.map(t => (t[0] === t[0].toUpperCase() ? t : 'moteur ' + t.toUpperCase())).join(', ');
  function renderParts() {
    const c = cfg(), k = cs(), fx = c.fx, eng = c.eng, cc = c.c;
    const hpFuel = eng.P * 1.341 * Math.min(c.qInj, c.qPump) / (cc.fPk * eng.pRpm);
    const cell = (a, b) => '<div><span>' + a + '</span><b>' + b + '</b></div>';
    $('#parts-sum').innerHTML = '<div class="panel-head"><h2>Configurer le moteur · ' + esc(eng.name) + '</h2><span class="chip">' + (career() ? 'budget ' + eur(P().money) : 'tout gratuit en entraînement') + '</span></div><div class="sum-grid">' +
      cell('Cylindrée', c.displ.toFixed(2) + ' L') + cell('Compression', c.comp.toFixed(1) + ':1') + cell('Embrayage', N0(c.clutchNm) + ' Nm') + cell('Boîte', N0(c.gearNm) + ' Nm') + cell('Carburant max', N0(hpFuel) + ' ch') +
      (c.turbo ? cell('Turbo limite', c.prMax.toFixed(2) + ' bar') : cell('Aspiration', 'atmosphérique')) + cell('Pièces', k.parts.length) + cell('EGT limite', N0(c.egtA) + ' °C') + '</div>' +
      (fx.noCat ? '<p class="chip bad" style="margin-top:10px">Catalyseur supprime : usage circuit uniquement, non homologué</p>' : '');
    let h = '';
    D.SLOTS.forEach(([slot, label]) => {
      const list = D.PARTS.filter(p => p.slot === slot && TLC.partAllowed(c, p)); if (!list.length) return;
      const inst = k.parts.find(q => PART[q].slot === slot);
      h += '<div class="slot"><h3>' + label + '</h3><div class="opts">' + '<div class="opt' + (!inst ? ' on' : '') + '"><b>D\'origine</b><p>Pièce d\'usine.</p><div class="row"><span class="price"></span>' + (inst ? '<button type="button" class="btn sell" data-set="' + slot + '" data-id="">' + (career() ? 'Revendre (' + eur(PART[inst].price * 0.7) + ')' : 'Retirer') + '</button>' : '<span class="chip ok">montée</span>') + '</div></div>' +
        list.map(p => {
          const on = inst === p.id, lock = career() && p.tier > unlocked(), rec = (p.rec || []).map(r => PART[r].name).join(', ');
          return '<div class="opt' + (on ? ' on' : '') + (lock ? ' locked' : '') + '"><b>' + esc(p.name) + '</b><p>' + esc(p.desc) + (p.cars ? ' <i class="compat">Pour : ' + esc(compatTxt(p)) + '.</i>' : '') + (rec ? ' <i>Conseillé avec : ' + esc(rec) + '.</i>' : '') + '</p><div class="row"><span class="price">' + eur(p.price) + ' <span class="chip">Stage ' + p.tier + '</span></span>' + (on ? '<span class="chip ok">montée</span>' : '<button type="button" class="btn" data-set="' + slot + '" data-id="' + p.id + '"' + (lock ? ' disabled' : '') + '>' + (lock ? 'Verrouille' : 'Monter') + '</button>') + '</div></div>';
        }).join('') + '</div></div>';
    });
    if (eng.asp === 'n' && !c.turbo) h += '<p class="chip" style="margin:6px 0">Intercooler et pièces turbo : disponibles après le montage d\'un kit turbo.</p>';
    $('#parts-list').innerHTML = h;
  }

  /* ------------------------------------------------------------ GARAGE */
  let carFilter = 'all', swapPick = null, carBrand = 'all', carSort = 'def';
  const KEEP = ['clutch', 'flywheel', 'gearbox', 'exhaust', 'cat', 'cooling', 'oil', 'ecu'];
  function engineClass(e) { return e.fuel === 'd' ? 'd' : e.asp; }
  function renderGarage() {
    const cr = car(), k = cs(), cur = ENG[k.engine], p = P();
    if (!swapPick || !ENG[swapPick]) swapPick = k.engine;
    const opts = D.ENGINES.map(e => '<option value="' + e.id + '"' + (e.id === swapPick ? ' selected' : '') + '>' + esc(e.name) + ' (' + (e.fuel === 'd' ? 'diesel' : 'essence') + (e.asp === 't' ? ' turbo' : ' atmo') + ', ' + N0(e.P * 1.341) + ' ch, ' + e.T0 + ' Nm)</option>').join('');
    const sel_ = ENG[swapPick] || cur;
    const cost = 3500 + Math.round(sel_.P * 35 / 100) * 100, lock = career() && unlocked() < 3;
    $('#swap').innerHTML = '<div class="panel-head"><h2>Swap moteur complet · ' + esc(cr.brand + ' ' + cr.model) + '</h2><span class="chip">' + esc(cur.name) + '</span></div>' +
      '<p style="margin:0 0 8px;color:var(--tx2);font-size:13px">Remplace le moteur d\'origine par un autre. Les pièces moteur (admission, turbo, injection, bas moteur) sont retirées, les cartes repartent d\'origine. Embrayage, boîte, échappement et refroidissement restent sur la voiture.</p>' +
      '<div class="preset-row"><select id="swap-sel" class="sel" style="max-width:100%">' + opts + '</select><button type="button" class="btn orange" id="swap-go"' + (lock || sel_.id === k.engine || (career() && p.money < cost) ? ' disabled' : '') + '>Swapper (' + (career() ? eur(cost) : 'gratuit') + ')</button>' + (lock ? '<span class="chip warn">Débloqué au Stage 3</span>' : '') + '</div>' +
      (cur.id !== cr.engine ? '<button type="button" class="ghost" id="swap-back">Remettre le moteur d\'origine</button>' : '');
    const owned = c => !career() || p.owned.includes(c.id);
    const brands = Array.from(new Set(D.CARS.map(c => c.brand))).sort(); const bs = $('#brand-sel'); bs.innerHTML = '<option value="all">Toutes les marques</option>' + brands.map(b => '<option value="' + b + '"' + (b === carBrand ? ' selected' : '') + '>' + b + '</option>').join(''); $('#sort-sel').value = carSort;
    let list = D.CARS.filter(c => (carFilter === 'all' || engineClass(ENG[c.engine]) === carFilter) && (carBrand === 'all' || c.brand === carBrand));
    if (carSort === 'hp') list = list.slice().sort((a, b) => ENG[b.engine].P - ENG[a.engine].P); else if (carSort === 'name') list = list.slice().sort((a, b) => (a.brand + a.model).localeCompare(b.brand + b.model));
    $('#cars').innerHTML = list.map(c => {
      const e = ENG[c.engine], on = c.id === p.carId, ow = owned(c), ds = doneStages(c.id).size, rc = S.meta.rec[c.id];
      return '<div class="car' + (on ? ' on' : '') + (ow ? '' : ' off') + '"><canvas data-car="' + c.id + '"></canvas><div class="in"><b>' + esc(c.brand + ' ' + c.model) + '</b><small>' + c.year + ' · ' + esc(e.name) + ' · ' + (e.fuel === 'd' ? 'diesel' : 'essence') + (e.asp === 't' ? ' turbo' : ' atmo') + '</small><small>' + N0(e.P * 1.341) + ' ch · ' + e.T0 + ' Nm</small><small class="stars" title="Stages validés">' + '★'.repeat(ds) + '<i>' + '★'.repeat(5 - ds) + '</i>' + (rc ? ' · record ' + rc.hp + ' ch' : '') + '</small>' +
        (ow ? (on ? '<span class="chip ok" style="align-self:flex-start;margin-top:4px">en piste</span>' : '<button type="button" class="btn" data-car="' + c.id + '" style="margin-top:6px">Choisir</button>') : '<button type="button" class="btn orange" data-buy="' + c.id + '" style="margin-top:6px"' + (p.money < carPrice(c) ? ' disabled' : '') + '>Acheter ' + eur(carPrice(c)) + '</button>') + '</div></div>';
    }).join('');
    $$('#cars canvas').forEach(cv => DR.thumb(cv, CAR[cv.dataset.car]));
  }
  function selectCar(id) { processReturns(); P().carId = id; touch(); run.cur = null; run.last = null; run.hist = null; undo = []; sel = { r0: 0, c0: 0, r1: 0, c1: 0 }; save(); go('dyno'); }
  function swapEngine(id) {
    const k = cs(), p = P(), cost = 3500 + Math.round(ENG[id].P * 35 / 100) * 100;
    if (career()) { if (unlocked() < 3) return; if (p.money < cost) return toast('Budget insuffisant'); p.money -= cost; }
    k.engine = id; k.parts = k.parts.filter(q => KEEP.includes(PART[q].slot)); k.maps = TL_.stockMaps(ENG[id]); k.naBackup = null; S.meta.flags.swap = true; checkAch();
    touch(); run.cur = null; run.last = null; S.mapId = 'wish'; save(); renderHeader(); renderGarage(); toast('Moteur swappe : ' + ENG[id].name);
  }

  /* ------------------------------------------------------------ DEFIS : rang, contrats, succes, records */
  function renderQuests() {
    const m = S.meta, r = rankOf(m.xp), cr = car(), qs = questsFor(cr.id), nAch = Object.keys(m.ach).length;
    let h = '<div class="panel rank-card"><div class="panel-head"><h2>Profil de préparateur</h2><span class="chip">' + m.tests + ' essai' + (m.tests > 1 ? 's' : '') + ' · ' + nAch + '/' + ACH.length + ' succès</span></div>' +
      '<div class="rk-big"><b>' + esc(r.name) + '</b><span>' + m.xp + ' XP' + (r.to ? ' · prochain rang à ' + r.to + ' XP' : ' · rang maximum') + '</span></div><div class="rk-bar"><i style="width:' + Math.round(r.pct * 100) + '%"></i></div>' +
      '<p class="vd-note">Chaque essai, contrat réussi, stage validé et succès débloqué te rapporte de l\'expérience. Le rang monte avec ton niveau de réglage, pas avec le temps passé.</p></div>';
    h += '<div class="panel"><div class="panel-head"><h2>Contrats · ' + esc(cr.brand + ' ' + cr.model) + '</h2><span class="chip">' + (career() ? 'payés en carrière' : 'XP en entraînement') + '</span></div><div class="quests">' + qs.map(q => {
      const done = m.quest[cr.id + ':' + q.id];
      return '<div class="quest' + (done ? ' done' : '') + '"><div class="q-i">' + (done ? '✓' : '○') + '</div><div><b>' + esc(q.title) + '</b><p>' + esc(q.desc) + '</p></div><div class="q-r"><span class="chip acc">+' + q.xp + ' XP</span>' + (career() ? '<span class="chip ok">' + eur(q.pay) + '</span>' : '') + '</div></div>';
    }).join('') + '</div><p class="vd-note">Les contrats se valident tout seuls pendant les essais. Change de voiture dans le garage pour voir ses propres contrats.</p></div>';
    h += '<div class="panel"><div class="panel-head"><h2>Gagner de l\'argent</h2><span class="chip ' + (career() ? 'ok' : 'warn') + '">' + (career() ? 'budget ' + eur(P().money) : 'passe en mode Carrière') + '</span></div>' +
      '<div class="money-guide"><div><b>1 · Valider les stages</b><p>Chaque stage réussi paie une prime, plus élevée avec une bonne note. Vise le A.</p></div><div><b>2 · Commandes clients (rejouables)</b><p>Des clients récurrents (étudiants, garages, teams) avec une réputation : plus ils te font confiance, plus ils paient. Essais limités, bonus de livraison, chrono 0-100. Sans limite : c\'est le farm.</p></div><div><b>3 · Contrats par voiture</b><p>6 contrats uniques par voiture, de 800 à 5 000 €. Plus tu as de voitures, plus il y en a.</p></div><div><b>4 · Revendre intelligemment</b><p>Une pièce démontée est reprise à 70 % : essaie des montages sans te ruiner.</p></div><div><b>5 · Fidéliser</b><p>Un client VIP paie 30 % de plus. Livre vite, propre et avec une note A pour monter vite en réputation.</p></div></div>';
    if (career()) {
      const rk = rankOf(S.meta.xp).i, nxt = CLIENTS.filter(c => c[2] === rk + 1).length;
      h += '<div class="panel-head" style="margin-top:12px"><h2>Commandes clients</h2><button type="button" class="ghost" id="jobs-new">Nouvelles commandes</button></div>' + (P().money < 1500 && !jobsList().some(j => j.state === 'acc') ? '<p class="pre-warn">Budget serré ? Prends une commande « Pièces fournies » ou « Chrono » : le client paie tout, tu touches la prime.</p>' : '') + '<div class="jobs">' + jobsList().map(j => {
        const c = CAR[j.car], acc = j.state === 'acc', hp0 = N0(ENG[c.engine].P * 1.341), cl = clientOf(j.client), rl = repLvl(cl.rep);
        const how = j.kind === 'piece' ? 'Le client avance l\'argent des pièces du Stage ' + j.n + ' : à toi de les monter.' : 'Le client fournit les pièces du Stage ' + j.n + ', déjà montées.';
        const req = jobReqs(j).map(q => '<li class="' + (q.ok === true ? 'ok' : q.ok === false ? 'no' : '') + '"><i>' + (q.ok === true ? '✓' : '○') + '</i>' + esc(q.t) + '</li>').join('');
        return '<div class="job' + (acc ? ' acc' : '') + '"><div class="j-h"><span class="av">' + esc(j.client[0]) + '</span><b>' + esc(c.brand + ' ' + c.model) + '</b><span class="chip">' + SIZE[j.size] + ' · ' + hp0 + ' ch</span></div>' +
          '<div class="j-c">' + esc(j.client) + ' · ' + esc(j.ctype) + ' · <span class="chip rep' + rl + '">' + REPN[rl] + '</span> · <span>' + KIND[j.kind] + '</span></div><p class="j-s">' + esc(CNOTE[j.ctype]) + '</p><ul class="j-req">' + req + '</ul><p class="j-s">' + how + '</p>' +
          '<div class="j-f"><span class="chip ok">' + eur(jobPay(j)) + '</span><span class="chip ' + (acc && j.left <= 2 ? 'bad' : '') + '">' + (acc ? j.left + ' / ' + j.total : j.total) + ' essais</span>' +
          (acc ? '<button type="button" class="btn orange" data-jobgo="' + j.id + '">En piste</button><button type="button" class="ghost" data-jobx="' + j.id + '">Abandonner</button>' : '<button type="button" class="btn" data-joba="' + j.id + '">Accepter</button>') + '</div></div>';
      }).join('') + '</div><p class="vd-note">Accepte une commande : la voiture arrive au banc avec ses pièces. Tu as un nombre d\'essais limité (chaque essai compte, même partiel). Livre avant la fin : prime + bonus (réglage propre, note A, livraison rapide). Raté : le client reprend sa voiture et perd confiance. Max 2 commandes en cours.</p>';
      const known = Object.keys(S.meta.clients || {}).filter(n => (S.meta.clients[n].done || S.meta.clients[n].fail));
      h += '<div class="panel-head" style="margin-top:12px"><h2>Tes clients</h2><span class="chip">' + known.length + ' / ' + CLIENTS.filter(c => c[2] <= rk).length + ' connus</span></div>' + (known.length ? '<div class="clients">' + known.map(n => { const q = S.meta.clients[n], l = repLvl(q.rep); return '<div class="cli"><span class="av">' + esc(n[0]) + '</span><div><b>' + esc(n) + '</b><span class="chip rep' + l + '">' + REPN[l] + '</span><p>' + q.done + ' livrée' + (q.done > 1 ? 's' : '') + ' · ' + q.fail + ' ratée' + (q.fail > 1 ? 's' : '') + ' · prime ×' + REPK[l].toFixed(2) + '</p></div></div>'; }).join('') + '</div>' : '<p class="empty">Livre ta première commande pour te faire un nom. Chaque client fidèle paie jusqu\'à +30 %.</p>') + '<p class="vd-note">Réputation : Nouveau → Connu (1 livraison) → Fidèle (3) → VIP (6), +1 par livraison (+2 si tu décroches deux bonus), −1 par échec.' + (nxt ? ' Le rang suivant attire de nouveaux clients.' : '') + '</p>';
    }
    h += '</div>';
    h += '<div class="panel"><div class="panel-head"><h2>Succès</h2><span class="chip">' + nAch + ' / ' + ACH.length + '</span></div><div class="achs">' + ACH.map(a => '<div class="ach' + (m.ach[a[0]] ? ' got' : '') + '"><b>' + (m.ach[a[0]] ? '★ ' : '☆ ') + esc(a[1]) + '</b><p>' + esc(a[2]) + '</p><span>+' + a[3] + ' XP</span></div>').join('') + '</div></div>';
    const recs = Object.keys(m.rec).sort((a, b) => m.rec[b].hp - m.rec[a].hp);
    h += '<div class="panel"><div class="panel-head"><h2>Records perso</h2></div>' + (recs.length ? '<table class="stats recs"><tbody>' + recs.map(id => '<tr><td>' + esc(CAR[id].brand + ' ' + CAR[id].model) + '</td><td><b>' + m.rec[id].hp + ' ch</b></td><td>' + m.rec[id].nm + ' Nm</td><td>note ' + m.rec[id].score.toFixed(1) + '</td></tr>').join('') + '</tbody></table>' : '<p class="empty">Aucun record : fais un essai à 100 % sans voyant rouge.</p>') + '</div>';
    $('#quests').innerHTML = h;
  }

  /* ------------------------------------------------------------ STAGES */
  /* pieces bonus d'un stage : options en plus du pack pour gagner quelques pourcents de plus */
  function bonusParts(c, n, pack) {
    const have = {}; c.parts.forEach(id => (have[PART[id].slot] = PART[id]));
    return D.PARTS.filter(p => p.tier <= n && !pack.includes(p.id) && TLC.partAllowed(c, p) && !(have[p.slot] && (have[p.slot].tier > p.tier || have[p.slot].id === p.id)) && !pack.some(id => PART[id].slot === p.slot && PART[id].tier >= p.tier)).sort((x, y) => x.price - y.price).slice(0, 12);
  }
  function bonusHtml(c, n, pack, lock) {
    const L = bonusParts(c, n, pack); if (!L.length || lock) return '';
    return '<p style="font-size:12px;color:var(--tx3);margin:6px 0 2px">Pièces bonus (en plus du pack, pour gagner plus si tu n\'arrives pas à l\'objectif) :</p><div class="bonus">' + L.map(p => '<button type="button" class="chip bonus-b" data-bonus="' + p.id + '" title="' + esc(p.desc) + '">' + esc(p.name) + ' · ' + (career() ? eur(p.price) : 'gratuit') + '</button>').join('') + '</div>';
  }
  function quickStage(n) {
    if (career() && n > unlocked()) return;
    const cost = TLC.missingFromPack(cfg(), n).reduce((a, id) => a + PART[id].price, 0);
    if (career() && cost > P().money) return toast('Il te manque ' + eur(cost - P().money) + ' : fais des commandes clients.');
    if (!career()) P().stageSel = n;
    PRE.init = true; PRE.stage = n; installPack(n); loadTune('max', false); go('dyno');
    toast('Stage ' + n + ' prêt : pack monté et carto « Max » chargée. Lance un essai plein gaz à 100 %.');
  }
  function renderStages() {
    const eng = stEng(), cr = car(), p = P(), up = unlocked(), c = cfg();
    let h = '<div class="panel"><div class="panel-head"><h2>Stages · ' + esc(cr.brand + ' ' + cr.model) + '</h2>' + (career() ? '<span class="chip">budget ' + eur(p.money) + '</span>' : '<span class="chip">entraînement : choisis l\'objectif que tu veux viser</span>') + '</div><p style="margin:0;color:var(--tx2);font-size:13px">Un stage est un lot de pièces plus un objectif. Pour le valider : un essai à 100 % de pédale, avec le gain demande et aucun voyant rouge.' + (career() ? ' Reussir un stage rapporte de l\'argent et débloqué le suivant.' : '') + '</p></div>';
    D.STAGES.forEach(s => {
      const t = TLC.gainTarget(eng, s.n), done = p.done[p.carId + ':' + s.n], lock = career() && s.n > up, cur = s.n === curStage(), pack = TLC.stagePack(eng, s.n), miss = TLC.missingFromPack(c, s.n);
      const cost = miss.reduce((a, id) => a + PART[id].price, 0);
      h += '<div class="panel stage' + (lock ? ' lock' : '') + (done !== undefined ? ' done' : '') + '"><div class="n">' + s.n + '</div><div><h3>' + s.name + ' · ' + s.sub + '</h3><p>Objectif : <b>+' + N0(t * 100) + ' % de puissance</b>' + (career() ? ' · recompense ' + eur(s.pay) : '') + (done !== undefined ? ' · meilleure note ' + (+done).toFixed(1) + '/20' : '') + '</p><p style="font-size:12px;color:var(--tx3)">Pièces du pack : ' + (pack.length ? pack.map(id => esc(PART[id].name)).join(', ') : 'aucune (reprogrammation seule)') + '</p>' + bonusHtml(c, s.n, pack, lock) + '</div>' +
        '<div style="display:flex;flex-direction:column;gap:6px;align-items:flex-end">' + (cur ? '<span class="chip acc">objectif actuel</span>' : (!career() ? '<button type="button" class="ghost" data-stsel="' + s.n + '">Viser ce stage</button>' : '')) + (lock ? '<span class="chip warn">verrouillé</span>' : (miss.length ? '<button type="button" class="btn" data-pack="' + s.n + '"' + (career() && cost > p.money ? ' disabled' : '') + '>Monter le pack (' + (career() ? eur(cost) : 'gratuit') + ')</button>' : '<span class="chip ok">pack monté</span>')) + (lock ? '' : '<button type="button" class="btn orange" data-quick="' + s.n + '"' + (career() && cost > p.money ? ' disabled' : '') + '>Tout-en-un : pack + carto</button>') + (career() && !lock && cost > p.money ? '<span class="chip warn">il te manque ' + eur(cost - p.money) + '</span><button type="button" class="ghost" data-gojobs="1">Gagner de l\'argent</button>' : '') + '</div></div>';
    });
    $('#stages').innerHTML = h;
  }

  /* ------------------------------------------------------------ HISTORIQUE */
  function renderHist() {
    const p = P(), el = $('#hist');
    el.innerHTML = '<div class="panel-head"><h2>Historique des essais</h2><span class="chip">' + p.hist.length + ' essai' + (p.hist.length > 1 ? 's' : '') + '</span></div>' +
      (p.hist.length ? p.hist.map(h => '<div class="hist-row"><div class="gl grade-l ' + h.grade.letter + '" style="font-size:28px;width:36px">' + h.grade.letter + '</div><div><b>' + esc(h.label) + '</b> <span class="chip">Stage ' + h.stage + '</span>' + (h.type && h.type !== 'full' ? ' <span class="chip acc">' + esc(TESTS[h.type][0]) + (h.pass ? ' · ' + esc(h.pass) : '') + '</span>' : '') + '<small>' + esc(h.engine) + ' · ' + h.parts + ' pièces · pédale ' + h.pedal + ' %</small><small>' + N0(h.hp) + ' ch à ' + N0(h.hpRpm) + ' · ' + N0(h.nm) + ' Nm à ' + N0(h.nmRpm) + ' · note ' + h.grade.score.toFixed(1) + '/20 · ' + new Date(h.id).toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + '</small></div><div class="hist-acts"><button type="button" class="ghost" data-hover="' + h.id + '">Superposer</button><button type="button" class="ghost" data-replay="' + h.id + '">Rejouer</button><button type="button" class="ghost" data-del="' + h.id + '">Supprimer</button></div></div>').join('') : '<p class="empty">Aucun essai pour l\'instant. Lance un passage au banc.</p>');
  }
  function histSeries(h) { const s = h.series; return { rpm: s.rpm, hp: s.hp, nm: s.nm, b: s.b, egt: s.egt, smoke: s.smoke, n: s.rpm.length, lo: s.rpm[0], hi: s.rpm[s.rpm.length - 1], pedal: h.pedal }; }

  /* ------------------------------------------------------------ explications, toasts */
  let toastT = 0, toastQ = [], toastBusy = false;
  function toastNext() { const m = toastQ.shift(), t = $('#toast'); if (!m) { toastBusy = false; t.hidden = true; return; } toastBusy = true; t.textContent = m; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(toastNext, toastQ.length ? 2200 : 3600); }
  let toast = m => { if (toastQ[toastQ.length - 1] !== m) toastQ.push(m); if (!toastBusy) toastNext(); };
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
    if (t.dataset.st && t.closest('#pre-stage')) { PRE.stage = +t.dataset.st; return renderMaps(); }
    if (t.dataset.load) return loadTune(t.dataset.load, false);
    if (t.dataset.loadpk) return loadTune(t.dataset.loadpk, true);
    if (t.closest('#color-mode')) { colorMode = t.dataset.cm; return renderMaps(); }
    if (t.dataset.test) { S.testType = t.dataset.test; save(); return renderDyno(); }
    if (t.closest('#rank')) return go('quests');
    if (t.id === 'jobs-new') { S.meta.jobs = (S.meta.jobs || []).filter(j => j.state === 'acc'); save(); return renderQuests(); }
    if (t.dataset.joba) return acceptJob(t.dataset.joba);
    if (t.dataset.jobgo) return acceptJob(t.dataset.jobgo);
    if (t.dataset.jobx) return abandonJob(t.dataset.jobx);
    if (t.dataset.quick) return quickStage(+t.dataset.quick);
    if (t.dataset.bonus) { const bp = PART[t.dataset.bonus]; setPart(bp.slot, bp.id); return renderStages(); }
    if (t.dataset.fixall) return fixMaps(true);
    if (t.dataset.fixmap) return fixMaps(false);
    if (t.dataset.viewGo) return go(t.dataset.viewGo);
    if (t.dataset.gojobs) return go('quests');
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
  document.addEventListener('change', e => { if (e.target.id === 'swap-sel') { swapPick = e.target.value; renderGarage(); } else if (e.target.id === 'brand-sel') { carBrand = e.target.value; renderGarage(); } else if (e.target.id === 'sort-sel') { carSort = e.target.value; renderGarage(); } });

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
  processReturns(); renderAll(); go('dyno'); requestAnimationFrame(frame);
  if (first) setTimeout(() => toast('Bienvenue. Lance un essai, puis regarde ce que dit le coach. Le ? explique chaque élément.'), 700);
  window.TuneLab = { S, run, cfg, cs, go, startPull, setPart, loadTune, PRE, renderAll, toast };
})();
