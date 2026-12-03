/* TuneLab - cartos pretes par voiture et par stage, limites de stage (vert / jaune / rouge), bilan "ce qui est bien / ce qui est nul". Aucun accès à l'écran. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./model.js'), require('./coach.js'));
  else root.TLTuner = factory(root.TL, root.TLCoach);
})(typeof self !== 'undefined' ? self : this, function (TL, TLC) {
  'use strict';
  const { D, PART, clamp, at } = TL;
  const N0 = v => Math.round(v);
  const clone = o => JSON.parse(JSON.stringify(o));

  /* pièces après montage du pack du stage n par dessus ce que la voiture a déjà (même logique que l'application) */
  function packParts(car, engineId, have, n) {
    const cfg0 = TL.makeCfg(car, engineId, have || []);
    const out = (have || []).slice();
    TLC.missingFromPack(cfg0, n).forEach(id => {
      const p = PART[id]; if (!TLC.partAllowed(TL.makeCfg(car, engineId, out), p)) return;
      const i = out.findIndex(q => PART[q].slot === p.slot); if (i >= 0) out.splice(i, 1);
      out.push(id);
    });
    return out;
  }
  const levelOf = res => res.sum.level;

  /* quatre cartos par stage : Sûre, Standard, Agressive, Max (la plus puissante sans voyant rouge) */
  const cache = {};
  function gallery(car, engineId, have, n) {
    const key = [car.id, engineId, (have || []).slice().sort().join('+'), n].join('|');
    if (cache[key]) return cache[key];
    const eng = TL.ENG[engineId], parts = packParts(car, engineId, have, n), cfg = TL.makeCfg(car, engineId, parts);
    const target = TLC.gainTarget(eng, n), stock = TL.simulate(TL.makeCfg(car, car.engine, []), TL.stockMaps(TL.ENG[car.engine]), 100);
    const mk = (id, label, style, g, tag) => {
      const maps = TL.autoTune(cfg, g, style), res = TL.simulate(cfg, maps, 100);
      return { id, label, style, tag, maps, res, parts, hp: res.sum.hp, nm: res.sum.nm, gain: res.sum.hp / stock.sum.hp - 1, level: levelOf(res), flags: res.sum.flags, target };
    };
    const list = [mk('sur', 'Sûre', 'sur', target, 'Marge large, rien ne chauffe.'), mk('std', 'Standard', 'std', target, 'Le réglage d\'un bon préparateur.'), mk('agr', 'Agressive', 'agr', target, 'Va chercher le maximum, marges réduites.')];
    let best = null;
    [['std', 1], ['agr', 1], ['agr', 0.9]].forEach(([st, kk]) => {
      for (let g = target * 1.05; g <= target * 2.6; g *= 1.07) {
        const m = TL.autoTune(cfg, g * kk, st), r = TL.simulate(cfg, m, 100);
        if (r.sum.level === 0 || (r.sum.level === 1 && !best)) { if (!best || r.sum.hp > best.res.sum.hp * (r.sum.level < best.res.sum.level ? 0 : 1.0001)) best = { maps: m, res: r, style: st }; }
      }
    });
    if (best) list.push({ id: 'max', label: 'Max', style: best.style, tag: 'La plus puissante sans voyant rouge.', maps: best.maps, res: best.res, parts, hp: best.res.sum.hp, nm: best.res.sum.nm, gain: best.res.sum.hp / stock.sum.hp - 1, level: levelOf(best.res), flags: best.res.sum.flags, target });
    return (cache[key] = { list, parts, cfg, stock, target });
  }

  /* limite du stage : carte "agressive" visée au gain du stage, avec les pièces actuelles de la voiture */
  const envCache = {};
  function envelope(cfg, n) {
    const key = [cfg.car.id, cfg.eng.id, cfg.parts.slice().sort().join('+'), n].join('|');
    if (!envCache[key]) { const stock = TL.stockMaps(cfg.eng), env = TL.autoTune(cfg, TLC.gainTarget(cfg.eng, n), 'agr'); Object.keys(env).forEach(k => { if (stock[k]) env[k] = env[k].map((row, i) => row.map((v, j) => Math.max(v, stock[k][i][j]))); }); envCache[key] = env; }
    return envCache[key];
  }
  /* 0 = dans la limite du stage, 1 = depassement léger, 2 = depassement fort */
  function cellStatus(id, v, ref) {
    switch (id) {
      case 'timing': { const d = v - ref; return d <= 0.75 ? 0 : d <= 2.5 ? 1 : 2; }
      case 'lambda': { const d = v - ref; return d <= 0.015 ? 0 : d <= 0.045 ? 1 : 2; }
      case 'boost': { const r = ref - 1 > 0.02 ? (v - 1) / (ref - 1) - 1 : (v - ref) * 5; return r <= 0.03 ? 0 : r <= 0.12 ? 1 : 2; }
      case 'rev': { const r = v / ref - 1; return r <= 0.02 ? 0 : r <= 0.07 ? 1 : 2; }
      default: { const r = ref > 0 ? v / ref - 1 : 0; return r <= 0.03 ? 0 : r <= 0.12 ? 1 : 2; }
    }
  }
  function mapStatus(id, data, env) {
    const ref = env && env[id]; if (!ref) return { grid: data.map(r => r.map(() => 0)), n: [data.length * data[0].length, 0, 0], worst: 0 };
    const n = [0, 0, 0], grid = data.map((row, i) => row.map((v, j) => { const s = cellStatus(id, v, ref[i][j]); n[s]++; return s; }));
    return { grid, n, worst: n[2] ? 2 : n[1] ? 1 : 0 };
  }

  /* bilan : ce qui est bien, ce qui est nul */
  function verdict(cfg, res, stock, ctx) {
    ctx = ctx || {};
    const s = res.sum, ss = stock.sum, f = s.flags, c = cfg.c, good = [], bad = [];
    const G = (t, x) => good.push({ t, x }), B = (t, x, go) => bad.push({ t, x, go });
    const gain = s.hp / ss.hp - 1, tg = ctx.target;
    if (tg) { if (gain >= tg * 0.97) G('Objectif atteint', '+' + N0(gain * 100) + ' % de puissance pour +' + N0(tg * 100) + ' % demandés.'); else B('Objectif manqué', '+' + N0(gain * 100) + ' % pour +' + N0(tg * 100) + ' % demandés : il manque ' + N0(ss.hp * tg - (s.hp - ss.hp)) + ' ch.', { view: 'maps' }); }
    else if (gain > 0.04) G('Gain de puissance', '+' + N0(gain * 100) + ' % par rapport a l\'origine.');
    if (gain < -0.02) B('Moins de puissance qu\'à l\'origine', N0(gain * 100) + ' % : le réglage est pire que la série.', { view: 'maps' });
    if (!s.level) G('Aucun voyant', 'EGT, pression, embrayage et boîte restent dans leurs limites.');
    const names = { egt: 'EGT trop haute', smoke: 'Fumée', pcp: 'Pression cylindre', knock: 'Cliquetis', turbo: 'Turbo en surrégime', clutch: 'Embrayage', gear: 'Boîte', lean: 'Mélange pauvre' };
    const where = { egt: { view: 'maps', map: c.diesel ? 'smoke' : 'lambda' }, smoke: { view: 'maps', map: 'smoke' }, pcp: { view: 'maps', map: 'timing' }, knock: { view: 'maps', map: 'timing' }, turbo: { view: 'maps', map: 'boost' }, clutch: { view: 'parts' }, gear: { view: 'parts' }, lean: { view: 'maps', map: 'lambda' } };
    Object.keys(f).forEach(k => { if (f[k]) B(names[k] + (f[k] === 2 ? ' (rouge)' : ''), f[k] === 2 ? 'Limite dépassée : risque de casse.' : 'Proche de la limite.', where[k]); });
    const margin = cfg.egtA - s.egt; if (!f.egt && margin > 70) G('Moteur au frais', 'EGT ' + N0(s.egt) + ' °C, ' + N0(margin) + ' °C sous la limite.');
    const cm = s.nm / cfg.clutchNm; if (!f.clutch && cm < 0.85) G('Embrayage large', 'Il encaisse ' + N0(cfg.clutchNm) + ' Nm pour ' + N0(s.nm) + ' Nm utilisés.');
    // plage utile : part du régime ou le couple reste à 80 % du max
    const lo = res.lo + (res.hi - res.lo) * 0.15; let ok = 0, tot = 0; res.rpm.forEach((r, i) => { if (r >= lo) { tot++; if (res.nm[i] >= 0.8 * s.nm) ok++; } });
    const band = tot ? ok / tot : 0;
    if (band > 0.62) G('Plage de couple large', N0(band * 100) + ' % de la plage garde 80 % du couple max : voiture souple.'); else if (band < 0.35) B('Plage de couple étroite', 'Seulement ' + N0(band * 100) + ' % de la plage garde 80 % du couple : la voiture est creuse hors de la zone de pointe.', { view: 'maps', map: 'wish' });
    // fin de plage
    const iTop = res.rpm.length - 1, tail = res.hp[iTop] / s.hp; if (tail < 0.78) B('La puissance s\'effondre en haut', 'À ' + N0(res.rpm[iTop]) + ' tr/min il ne reste que ' + N0(tail * 100) + ' % de la puissance max.', { view: 'maps', map: 'tqlim' });
    // perte par rapport à l'origine
    let lossI = -1, lossV = 0; res.rpm.forEach((r, i) => { const o = at(stock, r, 'hp'), d = res.hp[i] / Math.max(1, o) - 1; if (d < lossV) { lossV = d; lossI = i; } });
    if (lossV < -0.04 && gain > -0.02) B('Trou de puissance', 'À ' + N0(res.rpm[lossI] / 50) * 50 + ' tr/min tu perds ' + N0(-lossV * 100) + ' % par rapport a l\'origine.', { view: 'maps', map: 'wish' });
    if (cfg.turbo) {
      const thr = 0.9 * s.nm, ri = res.nm.findIndex(v => v >= thr), at0 = ri >= 0 ? res.rpm[ri] : res.hi;
      if (at0 < res.lo + (res.hi - res.lo) * 0.3) G('Turbo vif', 'Couple à 90 % des ' + N0(at0 / 50) * 50 + ' tr/min.'); else if (at0 > res.lo + (res.hi - res.lo) * 0.45) B('Turbo paresseux', 'Il faut ' + N0(at0 / 50) * 50 + ' tr/min pour avoir 90 % du couple.', { view: 'parts' });
      let gap = 0; res.rpm.forEach((r, i) => { if (r > res.lo + (res.hi - res.lo) * 0.3) gap = Math.max(gap, res.bt[i] - res.b[i]); });
      if (gap > 0.2) B('Le turbo ne tient pas la consigne', 'Il manque jusqu\'à ' + gap.toFixed(2) + ' bar : trop de pression demandée pour ce turbo.', { view: 'parts' }); else if (gap < 0.05 && s.pr > 1.4) G('Turbo bien dimensionné', 'La pression visée est tenue sur toute la plage.');
    }
    if (c.diesel) { if (!f.smoke && s.smoke < 12) G('Combustion propre', 'Fumée max ' + N0(s.smoke) + ' %.'); } else if (!f.knock && !f.lean) G('Pas de cliquetis, mélange sain', 'Marge de cliquetis correcte, lambda sous contrôle.');
    const l = res.lim[s.iNm]; if (l === 3) B('Injecteurs ou pompe au maximum', 'Le débit carburant matériel plafonne : plus aucun réglage logiciel ne donne de couple.', { view: 'parts' });
    if (res.pedal !== 100) B('Essai en charge partielle', 'Fais aussi un essai à 100 % pour juger les limites réelles.');
    const hist = { good: good.slice(0, 5), bad: bad.slice(0, 6) };
    hist.rating = bad.some(x => /rouge|Embrayage|Boîte|Cliquetis|Pression/.test(x.t)) ? 'bad' : bad.length > good.length ? 'warn' : 'ok';
    return hist;
  }

  return { packParts, gallery, envelope, mapStatus, cellStatus, verdict };
});
