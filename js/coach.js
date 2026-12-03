/* TuneLab - coach, note d'essai, packs de stage. S'appuie sur model.js */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./model.js'));
  else root.TLCoach = factory(root.TL);
})(typeof self !== 'undefined' ? self : this, function (TL) {
  'use strict';
  const { D, PART, clamp, at } = TL;
  const N0 = (v) => Math.round(v);

  /* pièces utilisables sur ce moteur dans l'etat actuel */
  function partAllowed(cfg, p) {
    if (p.cars && !p.cars.some(t => t === cfg.car.brand || cfg.eng.id.indexOf(t) === 0)) return false;
    if (!p.only) return true;
    if (p.only === 'n') return cfg.eng.asp === 'n';
    if (p.only === 't') return cfg.turbo;
    if (p.only === 'p') return !cfg.c.diesel;
    if (p.only === 'd') return !!cfg.c.diesel;
    return true;
  }
  const isForced = eng => eng.asp === 't';
  /* pack du stage n : pour chaque emplacement, la pièce du niveau le plus haut jusqu'à n */
  function stagePack(eng, n) {
    const forced = isForced(eng), lists = D.PACKS[forced ? 'forced' : 'na'], by = {};
    for (let k = 0; k < n; k++) lists[k].forEach(id => {
      const p = PART[id]; if (!p) return;
      if (p.only === 'n' && forced) return;
      if (p.only === 't' && !forced && n < 4) return;
      by[p.slot] = id;
    });
    return Object.values(by);
  }
  function missingFromPack(cfg, n) {
    const have = {}; cfg.parts.forEach(id => (have[PART[id].slot] = PART[id]));
    return stagePack(cfg.eng, n).filter(id => { const p = PART[id], h = have[p.slot]; return !h || h.tier < p.tier || (h.tier === p.tier && h.id !== id && h.price < p.price); });
  }
  /* les gros moteurs gagnent proportionnellement moins : l'objectif est réduit au-dessus de 150 kW */
  function gainTarget(eng, n) { const f = eng.P <= 150 ? 1 : clamp(1 - (eng.P - 150) / 600, 0.65, 1); return Math.round(D.TARGETS[isForced(eng) ? 'forced' : 'na'][n - 1] * f * (TARGET_K[eng.id] || 1) * 100) / 100; }
  /* moteurs déjà très poussés d'usine (turbos à la limite) : objectif réduit */
  const TARGET_K = { rb26: 0.8 };

  /* ------------------------------------------------------------ note /20 */
  function grade(cfg, res, stock, ctx) {
    const s = res.sum, ss = stock.sum;
    const gain = s.hp / ss.hp - 1, target = ctx && ctx.target ? ctx.target : 0.3;
    const perf = 10 * clamp(gain / target, 0, 1);
    let pen = 0; Object.values(s.flags).forEach(l => { pen += l === 2 ? 3 : l === 1 ? 1.2 : 0; });
    const safety = Math.max(0, 6 - pen);
    // agrément : part de la plage de régime ou le couple reste proche du max
    const lo = res.lo + (res.hi - res.lo) * 0.2, hi = res.hi * 0.92; let ok = 0, tot = 0;
    res.rpm.forEach((r, i) => { if (r >= lo && r <= hi) { tot++; if (res.nm[i] >= 0.8 * s.nm) ok++; } });
    const band = tot ? ok / tot : 0, drive = 4 * clamp(band * 1.15, 0, 1);
    const score = Math.round((perf + safety + drive) * 10) / 10;
    const letter = score >= 18 ? 'S' : score >= 16 ? 'A' : score >= 13 ? 'B' : score >= 10 ? 'C' : score >= 7 ? 'D' : 'E';
    return { score, letter, perf: Math.round(perf * 10) / 10, safety: Math.round(safety * 10) / 10, drive: Math.round(drive * 10) / 10, gain, target, band };
  }

  /* ------------------------------------------------------------ coach */
  function rpmRange(res, key, thr) {
    let a = null, b = null;
    res.rpm.forEach((r, i) => { if (res[key][i] > thr) { if (a === null) a = r; b = r; } });
    return a === null ? null : [N0(a / 50) * 50, N0(b / 50) * 50];
  }
  function coach(cfg, maps, res, stock, ctx) {
    ctx = ctx || {};
    const s = res.sum, c = cfg.c, out = [], add = (lv, t, x, go) => out.push({ lv, t, x, go });
    const f = s.flags;
    if (res.pedal !== 100) add('tip', 'Essai en charge partielle', 'Tu as roulé à ' + res.pedal + ' % de pédale. Les limiteurs de couple et de fumée ne comptent qu\'à pleine charge : fais un essai à 100 % pour juger le réglage.');
    if (f.pcp) add(f.pcp === 2 ? 'bad' : 'warn', 'Pression cylindre ' + N0(s.pcp) + ' bar (limite ' + N0(cfg.pcpMax) + ')', 'Le bas moteur subit trop de pression. Retarde un peu l\'avance à l\'injection, baisse la pression de turbo ou le carburant, ou monte des pistons et bielles forgés.', { view: 'maps', map: 'timing' });
    if (f.egt) add(f.egt === 2 ? 'bad' : 'warn', 'EGT ' + N0(s.egt) + ' °C (limite ' + N0(cfg.egtA) + ')', c.diesel ? 'Les gaz d\'échappement sont trop chauds : trop de carburant pour l\'air disponible, ou avance trop tardive. Ajoute de l\'air (turbo, intercooler) ou baisse le carburant.' : 'Gaz trop chauds : mélange trop pauvre ou avance trop tardive. Enrichis le mélange à pleine charge ou ajoute un intercooler.', { view: 'maps', map: c.diesel ? 'smoke' : 'lambda' });
    if (f.smoke) add(f.smoke === 2 ? 'bad' : 'warn', 'Fumée ' + N0(s.smoke) + ' %', 'Il y a plus de carburant que l\'air ne peut en brûler. Monte la pression de turbo (carte Pression de turbo) ou baisse la quantité autorisée dans le limiteur de fumée.', { view: 'maps', map: 'smoke' });
    if (f.knock) {
      const r = rpmRange(res, 'sev', 0.3);
      add(f.knock === 2 ? 'bad' : 'warn', 'Cliquetis jusqu\'à ' + s.sev.toFixed(1) + '°', 'L\'avance dépasse la limite de cliquetis' + (r ? ' entre ' + r[0] + ' et ' + r[1] + ' tr/min' : '') + '. Retire de l\'avance dans cette zone, enrichis le mélange, ou monte un intercooler et des pistons à compression plus basse.', { view: 'maps', map: 'timing' });
    }
    if (f.lean) add(f.lean === 2 ? 'bad' : 'warn', 'Mélange pauvre à pleine charge (lambda ' + s.lean.toFixed(2) + ')', 'Un mélange pauvre sous forte charge chauffe et détruit les pistons. Remets la carte de richesse sous 0,90 à pleine charge.', { view: 'maps', map: 'lambda' });
    if (f.turbo) add(f.turbo === 2 ? 'bad' : 'warn', 'Turbo en surrégime (' + s.pr.toFixed(2) + ' bar, limite ' + cfg.prMax.toFixed(2) + ')', 'Le turbo tourne au delà de sa plage utile. Baisse la pression visée ou monte un turbo plus gros.', { view: 'maps', map: 'boost' });
    if (f.clutch) add(f.clutch === 2 ? 'bad' : 'warn', 'Embrayage au maximum (' + N0(s.nm) + ' Nm pour ' + N0(cfg.clutchNm) + ' Nm)', 'Il va patiner et brûler. Monte un embrayage renforce ou baisse le limiteur de couple.', { view: 'parts' });
    if (f.gear) add('bad', 'Boîte au delà de sa capacité (' + N0(s.nm) + ' Nm pour ' + N0(cfg.gearNm) + ' Nm)', 'Les pignons vont casser. Monte une boîte renforcée ou plafonne le couple.', { view: 'parts' });

    // qui limite le couple ?
    const l = res.lim[s.iNm], rr = N0(s.nmRpm / 50) * 50;
    if (!out.some(o => o.lv === 'bad')) {
      if (l === 1) add('tip', 'Le limiteur de couple décide', 'À ' + rr + ' tr/min c\'est le limiteur de couple (' + N0(at(res, s.nmRpm, 'fTq') > 0 ? s.nm : s.nm) + ' Nm) qui plafonne. Monte-le d\'un petit pas pour gagner du couple, puis vérifie fumée et EGT.', { view: 'maps', map: 'tqlim' });
      else if (l === 0) add('tip', 'La demande conducteur décide', 'Le couple demande par la pédale est atteint : monte la carte Demande conducteur (et le limiteur de couple) pour en obtenir plus.', { view: 'maps', map: 'wish' });
      else if (l === 2) add('tip', c.diesel ? 'Le limiteur de fumée décide' : 'L\'air disponible décide', c.diesel ? 'À ' + rr + ' tr/min l\'ECU est limite par l\'air disponible. Plus de pression de turbo ou un limiteur de fumée plus haut donnent plus de carburant, mais surveille la fumée.' : 'L\'ECU injecte tout ce que l\'air permet. Pour plus de puissance il faut plus d\'air : admission, échappement, culasse, cames ou turbo.', { view: 'maps', map: c.diesel ? 'smoke' : 'boost' });
      else if (l === 3) add('warn', 'Injecteurs ou pompe au maximum', 'Le débit de carburant matériel est atteint à ' + rr + ' tr/min. Aucun réglage logiciel ne donne plus : il faut des injecteurs et une pompe plus gros.', { view: 'parts' });
    }
    // turbo qui n'atteint pas la consigne
    if (cfg.turbo) {
      let gap = 0, gi = 0; res.rpm.forEach((r, i) => { const g = res.bt[i] - res.b[i]; if (r > res.lo + (res.hi - res.lo) * 0.3 && g > gap) { gap = g; gi = i; } });
      if (gap > 0.15) add('warn', 'Le turbo n\'atteint pas la consigne', 'À ' + N0(res.rpm[gi] / 50) * 50 + ' tr/min la pression est de ' + res.b[gi].toFixed(2) + ' bar pour ' + res.bt[gi].toFixed(2) + ' demandés. Il manque de débit : un turbo plus gros ou un échappement plus libre aident.', { view: 'parts' });
      // temps de réponse
      const thr = 0.9 * s.nm; let ri = res.nm.findIndex(v => v >= thr);
      if (ri >= 0 && res.rpm[ri] > res.lo + (res.hi - res.lo) * 0.38) add('tip', 'Turbo tardif', 'Le couple n\'est à 90 % qu\'à ' + N0(res.rpm[ri] / 50) * 50 + ' tr/min. Un gros turbo se réveille haut : compense avec un volant allégé ou une pression de consigne plus douce en bas.');
    }
    // objectif de stage
    if (ctx.stage) {
      const g = s.hp / stock.sum.hp - 1, tg = ctx.target;
      if (g < tg * 0.97) {
        const miss = missingFromPack(cfg, ctx.stage).map(id => PART[id].name);
        add('warn', 'Objectif Stage ' + ctx.stage + ' : ' + N0(g * 100) + ' % sur ' + N0(tg * 100) + ' %', 'Il manque environ ' + N0(stock.sum.hp * tg - (s.hp - stock.sum.hp)) + ' ch.' + (miss.length ? ' Pièces du pack pas encore montees : ' + miss.slice(0, 4).join(', ') + '.' : ' Ajuste les cartes.'), miss.length ? { view: 'parts' } : { view: 'maps' });
      } else if (g >= tg * 0.97 && s.level < 2) add('ok', 'Objectif Stage ' + ctx.stage + ' atteint', N0(g * 100) + ' % de puissance en plus pour ' + N0(tg * 100) + ' % demandés.');
    }
    if (!out.some(o => o.lv === 'bad' || o.lv === 'warn')) {
      const g = s.hp / stock.sum.hp - 1;
      add('ok', 'Réglage sain', (g > 0.005 ? '+' + N0(g * 100) + ' % de puissance' : g < -0.005 ? N0(g * 100) + ' % de puissance' : 'Puissance proche de l\'origine') + ', aucun voyant. ' + (g < 0.02 ? 'Tu peux encore monter le limiteur de couple ou la pression de turbo par petits pas.' : ''));
    }
    const rank = { bad: 0, warn: 1, tip: 2, ok: 3 };
    out.sort((a, b) => rank[a.lv] - rank[b.lv]);
    return out.slice(0, 6);
  }

  return { partAllowed, stagePack, missingFromPack, gainTarget, grade, coach, isForced };
});
