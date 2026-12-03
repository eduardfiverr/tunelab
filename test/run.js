const TL = require('../js/model.js');
const D = TL.D;
const f = (v, n) => (v === undefined ? '-' : v.toFixed(n || 0));
console.log('car'.padEnd(22), 'spec(hp/Nm)'.padEnd(12), 'sim(hp@rpm / Nm@rpm)'.padEnd(30), 'egt smk pcp knk lvl  lim%(w,tq,air,inj)');
D.CARS.forEach(car => {
  const eng = TL.ENG[car.engine], cfg = TL.makeCfg(car, car.engine, []), maps = TL.stockMaps(eng);
  const r = TL.simulate(cfg, maps, 100), s = r.sum;
  const spec = `${Math.round(eng.P * 1.341)}/${eng.T0}`;
  console.log(car.model.slice(0, 21).padEnd(22), spec.padEnd(12), `${f(s.hp)}@${f(s.hpRpm)} / ${f(s.nm)}@${f(s.nmRpm)}`.padEnd(30), f(s.egt), f(s.smoke), f(s.pcp), f(s.sev, 1), s.level, s.limShare.join(','), 've0=' + f(TL.calib(eng).ve0, 2), 'bP=' + f(TL.calib(eng).boostPeak || 1, 2));
});
if (process.argv[2] === 'stages') {
  console.log('\n--- stages (pack + autoTune std) ---');
  const picks = process.argv[3] ? process.argv[3].split(',') : ['golf7', 'ranger', 'mx5', 's2000', 'gti', 'supra', '997', 'rs3', 'rs6', 'r8', 'a45'];
  picks.forEach(id => {
    const car = TL.CAR[id], eng = TL.ENG[car.engine], forced = eng.asp === 't';
    const stock = TL.simulate(TL.makeCfg(car, car.engine, []), TL.stockMaps(eng), 100).sum;
    for (let st = 1; st <= 5; st++) {
      let parts = [];
      for (let k = 1; k <= st; k++) parts = parts.concat(D.PACKS[forced ? 'forced' : 'na'][k - 1]);
      // remplacer par le niveau le plus haut de chaque slot
      const bySlot = {};
      parts.forEach(p => { const pp = TL.PART[p]; if (pp.only && ((pp.only === 'n' && forced) || (pp.only === 't' && !forced))) return; bySlot[pp.slot] = p; });
      const list = Object.values(bySlot);
      let cfg = TL.makeCfg(car, car.engine, list);
      let maps = TL.autoTune(cfg, D.TARGETS[forced ? 'forced' : 'na'][st - 1], 'std');
      if (!forced && cfg.turbo) { cfg = TL.makeCfg(car, car.engine, list); maps = TL.autoTune(cfg, D.TARGETS.na[st - 1], 'std'); }
      const r = TL.simulate(cfg, maps, 100), s = r.sum;
      console.log(id.padEnd(8), 'S' + st, `hp ${f(s.hp)} (${f((s.hp / stock.hp - 1) * 100, 0)}% vs cible ${D.TARGETS[forced ? 'forced' : 'na'][st - 1] * 100}%)`, `Nm ${f(s.nm)}`, `egt ${f(s.egt)} smk ${f(s.smoke)} pcp ${f(s.pcp)} knk ${f(s.sev, 1)} pr ${f(s.pr, 2)}/${f(cfg.prMax || 0, 2)} clutch ${f(s.nm)}/${f(cfg.clutchNm)} lvl ${s.level}`, JSON.stringify(s.flags).replace(/"/g, ''));
    }
  });
}
