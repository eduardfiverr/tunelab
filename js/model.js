/* TuneLab - modele physique (aucun acces a l'ecran).
   Diesel turbo, essence atmospherique, essence turbo, kit turbo sur atmo.
   Toutes les valeurs sont simulees : ce ne sont pas des donnees de calibration reelles. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./data.js'));
  else root.TL = factory(root.TLData);
})(typeof self !== 'undefined' ? self : this, function (D) {
  'use strict';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rnd = (v, n) => { const k = Math.pow(10, n || 0); return Math.round(v * k) / k; };
  const ENG = {}, PART = {}, CAR = {};
  D.ENGINES.forEach(e => (ENG[e.id] = e)); D.PARTS.forEach(p => (PART[p.id] = p)); D.CARS.forEach(c => (CAR[c.id] = c));
  const PEDAL = [0, 20, 40, 60, 80, 100];
  const BOOSTAX = [1.0, 1.3, 1.6, 1.9, 2.2, 2.5, 2.8, 3.1];
  const FUELK = [0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1.05, 1.2, 1.4, 1.65, 1.95, 2.3, 2.7];
  const LHV = 42.5, R = 287;

  /* ------------------------------------------------------------ tables */
  function axisPos(ax, x) {
    const n = ax.length;
    if (x <= ax[0]) return [0, 0];
    if (x >= ax[n - 1]) return [n - 2, 1];
    let i = 0; while (x > ax[i + 1]) i++;
    return [i, (x - ax[i]) / (ax[i + 1] - ax[i])];
  }
  function interp2(t, rowAx, colAx, r, c) {
    const [j, fj] = axisPos(colAx, c);
    if (t.length === 1) return t[0][j] + (t[0][j + 1] - t[0][j]) * fj;
    const [i, fi] = axisPos(rowAx, r);
    const a = t[i][j] + (t[i][j + 1] - t[i][j]) * fj, b = t[i + 1][j] + (t[i + 1][j + 1] - t[i + 1][j]) * fj;
    return a + (b - a) * fi;
  }
  const nearest = (ax, x) => { let k = 0, d = 1e9; ax.forEach((v, i) => { const e = Math.abs(v - x); if (e < d) { d = e; k = i; } }); return k; };

  /* ------------------------------------------------------------ calibration d'un moteur (ne depend que du moteur d'origine) */
  const airMg = (cylL, b, T, ve) => cylL * 1e-3 * (b * 1e5 / (R * T)) * 1e6 * ve;
  const intakeT = (turbo, b, iat) => Math.max(296, 305 + (turbo ? 15 * (b - 1) : 0) + iat);
  const fric = (c, displ, rpm) => displ * 7.96 * (c.fmep0 + c.fmep1 * rpm);
  const etaRpm = (c, rpm) => 1 - 0.06 * Math.pow(rpm / c.red, 2);
  const fuelFromTorque = (c, eng, Tnet, rpm) => Math.max(0, (Tnet + fric(c, eng.displ, rpm)) * 4 * Math.PI / (eng.cyl * LHV * c.eta * etaRpm(c, rpm)));
  const naShape = (c, rt, rpm) => rpm < rt ? Math.max(0.2, 1 - 0.5 * Math.pow((rt - rpm) / rt, 1.5)) : Math.max(0.2, 1 - c.a * Math.pow((rpm - rt) / c.red, 2));
  const tqShape = (eng, c, r) => {
    if (r <= eng.knee) return eng.T0;
    if (r <= eng.pRpm) return eng.T0 - (eng.T0 - c.Tp) * Math.pow((r - eng.knee) / Math.max(1, eng.pRpm - eng.knee), 1.3);
    return c.Tp * Math.pow(eng.pRpm / r, 1.15);
  };
  const mbt = (rpm, lf, diesel) => diesel ? 4 + 0.0021 * rpm + 5 * clamp(lf, 0, 1.6) : 34 - 14 * clamp(lf, 0, 1.3) + 0.0016 * rpm;

  function calib(eng) {
    if (eng._c) return eng._c;
    const diesel = eng.fuel === 'd', turbo = eng.asp === 't';
    const c = { diesel, turbo, cylL: eng.displ / eng.cyl, AFR: diesel ? 14.5 : 14.7, eta: diesel ? 0.44 : 0.38, red: eng.red };
    c.fmep0 = diesel ? 1.0 : 0.8; c.fmep1 = diesel ? 0.00028 : 0.0002;
    c.sweepLo = diesel ? 1500 : turbo ? 1800 : 2200; c.sweepHi = Math.round(eng.red * 0.97 / 100) * 100;
    const n = diesel ? 8 : 10, lo = c.sweepLo - 500;
    c.rpmAx = Array.from({ length: n }, (_, i) => Math.round((lo + (c.sweepHi - lo) * i / (n - 1)) / 50) * 50);
    const Tp = eng.P * 9549 / eng.pRpm;
    c.fuelRef = fuelFromTorque(c, eng, eng.T0, eng.tqRpm); c.fPk = fuelFromTorque(c, eng, Tp, eng.pRpm);
    c.fAx = FUELK.map(k => rnd(c.fuelRef * k, 0));
    c.lamS = diesel ? 1.3 : 0.9;
    if (turbo) {
      c.ve0 = diesel ? 0.96 : 0.95;
      const solveB = lam => { let b = 2; for (let i = 0; i < 8; i++) b = c.AFR * lam * c.fuelRef / airMg(c.cylL, 1, intakeT(true, b, 0), c.ve0 * 0.985); return b; };
      let b = solveB(c.lamS);
      if (diesel && b > 2.65) { c.lamS = Math.max(1.23, c.lamS * 2.65 / b); b = solveB(c.lamS); }
      c.boostPeak = clamp(b, 1.35, 3.0); c.prMax = c.boostPeak * 1.18; c.gainS = c.boostPeak * 1.15 - 1;
      c.refRpm = Math.max(2000, eng.tqRpm * 1.15); c.rS = diesel ? 1100 : 1300; c.rW = 1000; c.tau0 = 0.45; c.Tp = Tp;
    } else {
      const d = (eng.pRpm - eng.tqRpm) / eng.red;
      c.a = d > 0 ? clamp((1 - Tp / eng.T0) / (d * d), 0.5, 40) : 4;
      c.ve0 = 1;
    }
    eng._c = c;
    if (turbo && !diesel) { // petrol turbo : ve0 cale pour retrouver couple et puissance de la fiche
      const m0 = stockMaps(eng), cfg0 = makeCfg(CAR.golf7, eng.id, []);
      for (let i = 0; i < 10; i++) {
        const sm = simulate(cfg0, m0, 100).sum, k = clamp(0.5 * (eng.T0 / sm.nm + eng.P * 1.341 / sm.hp), 0.85, 1.3);
        if (Math.abs(k - 1) < 0.008) break; c.ve0 = Math.min(1.3, c.ve0 * k);
      }
    }
    if (!turbo) { // ve0 : calage numerique pour que le couple d'origine soit celui de la fiche
      const m = stockMaps(eng), cfg = makeCfg(CAR.golf7, eng.id, []);
      const rp = Math.min(eng.pRpm, c.sweepHi);
      for (let i = 0; i < 10; i++) {
        let s = stepCfg(cfg, m, eng.tqRpm, 100, { b: 1, fuel: 0 }, 0.02);
        c.ve0 *= clamp((eng.T0 + fric(c, eng.displ, eng.tqRpm)) / (s.nm + fric(c, eng.displ, eng.tqRpm)), 0.5, 1.5);
        s = stepCfg(cfg, m, rp, 100, { b: 1, fuel: 0 }, 0.02);
        const need = eng.P * 9549 / rp + fric(c, eng.displ, rp), got = s.nm + fric(c, eng.displ, rp), cur = naShape(c, eng.tqRpm, rp);
        const dd = (rp - eng.tqRpm) / eng.red;
        if (dd > 0) c.a = clamp((1 - clamp(cur * need / got, 0.3, 1.2)) / (dd * dd), 0.2, 60);
      }
    }
    return c;
  }

  /* ------------------------------------------------------------ cartes d'origine */
  function stockMaps(eng) {
    const c = calib(eng), diesel = c.diesel, turbo = c.turbo, m = {}, ax = c.rpmAx;
    const T0 = eng.T0;
    const fall = r => turbo ? tqShape(eng, c, r) / eng.T0 : 1;
    m.tqlim = [ax.map(r => rnd(turbo ? T0 * fall(r) : 1.3 * T0, 0))];
    m.wish = PEDAL.map(p => ax.map(r => rnd(p === 0 ? 0 : (turbo ? 1.15 * T0 * (1 - 0.18 * clamp((r - eng.knee) / (eng.red - eng.knee), 0, 1)) * (0.72 + 0.28 * sstep(1000, 1700, r)) : 1.3 * T0) * Math.pow(p / 100, 0.9), 0)));
    if (diesel) {
      m.smoke = BOOSTAX.map(b => ax.map(r => rnd(airMg(c.cylL, b, intakeT(true, b, 0), 0.96 * (1 - 0.05 * Math.pow(r / c.red, 2))) / (c.AFR * c.lamS), 1)));
      m.timing = c.fAx.map(f => ax.map(r => rnd(mbt(r, f / c.fuelRef, true), 1)));
    } else {
      m.lambda = c.fAx.map(f => ax.map(r => rnd(1 - 0.10 * sstep(0.55, 0.95, f / c.fuelRef) * (0.8 + 0.2 * sstep(3000, 6000, r)), 2)));
    }
    if (turbo) {
      m.boost = c.fAx.map(f => ax.map(r => rnd(1 + (c.boostPeak - 1) * sstep(900, 1900, r) * (diesel ? 1 - 0.3 * clamp((r - 3200) / 2800, 0, 1) : 1 - 0.12 * clamp((r - eng.knee) / (eng.red - eng.knee), 0, 1)) * Math.pow(clamp(f / (c.fuelRef * 0.98), 0, 1), 0.8), 2)));
    }
    if (!diesel) {
      m.timing = c.fAx.map((f, i) => ax.map((r, j) => {
        const lf = turbo ? f / c.fuelRef : Math.min(f / c.fuelRef, 1.05), b = turbo ? m.boost[i][j] : 1;
        const kla = klaOf(eng, c, { comp: eng.comp, knock: eng.kb || 0 }, r, lf, b, intakeT(turbo, b, 0), m.lambda[i][j]);
        return rnd(Math.min(mbt(r, lf, false) - 1.5, kla - 1.2), 1);
      }));
      m.rev = [[c.sweepHi]];
    }
    return m;
  }
  /* limite de cliquetis : avance maximale (deg) avant cliquetis */
  function klaOf(eng, c, k, rpm, lf, b, T, lam) {
    const margin = 3.8 + 1.1 * (10.5 - k.comp) - 6.0 * (b - 1) - 0.045 * (T - 305) + 8 * Math.max(0, 1 - lam) + k.knock;
    return mbt(rpm, lf, false) + margin;
  }

  function mapDefs(eng, turboNow) {
    const c = calib(eng), ax = c.rpmAx, fl = c.fAx, d = [];
    const T = eng.T0;
    d.push({ id: 'wish', name: 'Demande conducteur', unit: 'Nm', rows: PEDAL, rowLabel: 'Pédale %', cols: ax, min: 0, max: Math.round(T * 3), step: 5, dec: 0 });
    d.push({ id: 'tqlim', name: 'Limiteur de couple', unit: 'Nm', rows: [0], rowLabel: '', cols: ax, min: 0, max: Math.round(T * 3), step: 5, dec: 0 });
    if (c.diesel) d.push({ id: 'smoke', name: 'Limiteur de fumée', unit: 'mg/cycle', rows: BOOSTAX, rowLabel: 'Pression bar', cols: ax, min: 0, max: 400, step: 1, dec: 1 });
    else d.push({ id: 'lambda', name: 'Richesse (lambda)', unit: 'lambda', rows: fl, rowLabel: 'Carburant mg', cols: ax, min: 0.7, max: 1.2, step: 0.01, dec: 2 });
    if (c.turbo || turboNow) d.push({ id: 'boost', name: 'Pression de turbo', unit: 'bar abs', rows: fl, rowLabel: 'Carburant mg', cols: ax, min: 1.0, max: 3.6, step: 0.02, dec: 2 });
    d.push({ id: 'timing', name: c.diesel ? 'Avance injection' : 'Avance allumage', unit: 'deg avant PMH', rows: fl, rowLabel: 'Carburant mg', cols: ax, min: -5, max: 55, step: 0.25, dec: 1 });
    if (!c.diesel) d.push({ id: 'rev', name: 'Limiteur de régime', unit: 'tr/min', rows: [0], rowLabel: '', cols: ['max'], min: 3000, max: Math.round(eng.red * 1.05), step: 50, dec: 0 });
    return d;
  }

  /* ------------------------------------------------------------ configuration (voiture + moteur + pieces) */
  const MUL = ['ve', 'back', 'gain', 'pr', 'inj', 'pump', 'clutch', 'gear', 'ratio', 'fly', 'disp', 'grip', 'mass'];
  function pcpRef(eng, car) {
    if (eng._pcp) return eng._pcp;
    eng._pcp = 150;
    const cfg = makeCfg(car, eng.id, []); cfg.pcpMax = 999;
    eng._pcp = simulate(cfg, stockMaps(eng), 100).sum.pcp;
    return eng._pcp;
  }
  function makeCfg(car, engineId, parts) {
    const eng = ENG[engineId], c = calib(eng), o = ENG[car.engine];
    const fx = { ve: 1, iat: 0, back: 1, gain: 1, rS: 0, tau: 0, pr: 1, inj: 1, pump: 1, pcp: 0, knock: eng.kb || 0, cr: 0, camShift: 0, disp: 1, clutch: 1, fly: 1, gear: 1, ratio: 1, egt: 0, kit: 0, noCat: 0, grip: 1, mass: 1 };
    (parts || []).forEach(id => { const p = PART[id]; if (!p) return; Object.keys(p.fx).forEach(k => { if (k === 'kit') fx.kit = Math.max(fx.kit, p.fx.kit); else if (MUL.includes(k)) fx[k] *= p.fx[k]; else fx[k] += p.fx[k]; }); });
    const cfg = { car, eng, c, fx, parts: parts || [], displ: eng.displ * fx.disp, cylL: eng.displ * fx.disp / eng.cyl, comp: eng.comp + fx.cr };
    cfg.turbo = c.turbo || fx.kit > 0;
    if (c.turbo) { cfg.gain = c.gainS * fx.gain; cfg.prMax = c.prMax * fx.pr; cfg.rS = c.rS + fx.rS; cfg.rW = c.rW + fx.rS * 0.3; cfg.tau0 = c.tau0 + fx.tau; cfg.refRpm = c.refRpm; }
    else if (fx.kit > 0) { cfg.gain = fx.kit * 1.12 - 1; cfg.prMax = fx.kit * 1.45; cfg.rS = 2200; cfg.rW = 1500; cfg.tau0 = 0.6; cfg.refRpm = 3500; }
    const gm = c.diesel ? 1.55 : 1.7;
    cfg.clutchNm = Math.round(o.T0 * 1.28 / 10) * 10 * fx.clutch; cfg.gearNm = Math.round(o.T0 * gm / 10) * 10 * fx.gear;
    cfg.qInj = c.fPk * eng.pRpm * 1.2 * fx.inj; cfg.qPump = c.fPk * eng.pRpm * 1.15 * fx.pump;
    cfg.fAbsCap = c.fuelRef * (c.diesel ? 1.8 : 1.6) * 3;
    cfg.pcpMax = c.diesel ? pcpRef(eng, car) + 30 + fx.pcp : 0;
    cfg.egtA = c.diesel ? 820 : cfg.turbo ? 1000 : 960; cfg.egtR = c.diesel ? 900 : cfg.turbo ? 1070 : 1040;
    if (!c.diesel && eng.red >= 8000) { const b = cfg.turbo ? 100 : 40; cfg.egtA += b; cfg.egtR += b; }
    return cfg;
  }

  /* ------------------------------------------------------------ un pas du moteur */
  function stepCfg(cfg, maps, rpm, pedal, st, dt) {
    const { eng, c, fx } = cfg, diesel = c.diesel, ax = c.rpmAx, red = c.red;
    const fricT = fric(c, cfg.displ, rpm);
    const tReq = interp2(maps.wish, PEDAL, ax, pedal, rpm), tLim = interp2(maps.tqlim, [0], ax, 0, rpm);
    const fReq = fuelFromTorque(c, eng, tReq, rpm), fLim = fuelFromTorque(c, eng, tLim, rpm);
    const demand = Math.min(fReq, fLim);
    const b = cfg.turbo ? st.b : 1, T = intakeT(cfg.turbo, b, fx.iat);
    let ve;
    if (c.turbo) ve = c.ve0 * (1 - 0.05 * Math.pow(rpm / red, 2)) * fx.ve * (1 + 0.04 * (1 - fx.back));
    else ve = c.ve0 * naShape(c, eng.tqRpm * (1 + fx.camShift), rpm) * fx.ve * (1 + 0.1 * (1 - fx.back));
    if (!c.turbo && cfg.turbo) ve = ve * 0.985;
    const air = airMg(cfg.cylL, b, T, ve);
    const fCap = Math.min(cfg.qInj, cfg.qPump) / rpm;
    let lim = 0, fuel = fReq, lam, fAirLim;
    if (fLim < fuel) { fuel = fLim; lim = 1; }
    if (diesel) {
      const fs = interp2(maps.smoke, BOOSTAX, ax, b, rpm); fAirLim = fs;
      if (fs < fuel) { fuel = fs; lim = 2; }
    } else {
      lam = interp2(maps.lambda, c.fAx, ax, demand, rpm); fAirLim = air / (c.AFR * lam);
      if (fAirLim < fuel) { fuel = fAirLim; lim = 2; }
    }
    if (fCap < fuel) { fuel = fCap; lim = 3; }
    fuel = Math.max(0, Math.min(fuel, cfg.fAbsCap));
    if (diesel) lam = fuel > 0.5 ? air / (c.AFR * fuel) : 9;
    // turbo
    let bt = 1, cap = 1;
    if (cfg.turbo) {
      bt = interp2(maps.boost, c.fAx, ax, demand, rpm);
      const e = clamp(st.fuel * rpm / (c.fuelRef * cfg.refRpm), 0, 2.5) * (1 + 0.6 * (1 - fx.back));
      cap = 1 + cfg.gain * sstep(cfg.rS, cfg.rS + cfg.rW, rpm) * Math.pow(e, 0.7);
      const tgt = Math.min(bt, cap, 3.6), tau = tgt > st.b ? cfg.tau0 : cfg.tau0 * 0.7;
      st.b += (tgt - st.b) * (1 - Math.exp(-dt / tau));
    }
    st.fuel = fuel;
    // combustion
    const timing = interp2(maps.timing, c.fAx, ax, demand, rpm), lf = fuel / c.fuelRef;
    let fT, opt, kla = 0, sev = 0, eff = timing;
    if (diesel) {
      opt = mbt(rpm, lf, true); const dT = timing - opt; fT = clamp(1 - 0.003 * Math.pow(dT - 1.5, 2), 0.5, 1);
    } else {
      opt = mbt(rpm, lf, false);
      kla = klaOf(eng, c, { comp: cfg.comp, knock: fx.knock }, rpm, lf, b, T, lam);
      sev = Math.max(0, timing - kla); eff = Math.min(timing, kla - 0.3);
      fT = eff < opt ? 1 - 0.0045 * Math.pow(opt - eff, 2) : 1 - 0.0035 * Math.pow(eff - opt, 2);
      fT = clamp(fT, 0.5, 1);
    }
    const fL = diesel ? 1 : 1 - 6 * Math.pow(lam - 0.9, 2);
    const tind = fuel * eng.cyl * LHV * c.eta * etaRpm(c, rpm) * fT * fL / (4 * Math.PI);
    const nm = tind - fricT, hp = nm * rpm * 2 * Math.PI / 60 / 1000 * 1.341;
    let egt, smoke = 0, pcp = 0;
    if (diesel) {
      smoke = Math.pow(clamp((1.22 - lam) / 0.22, 0, 1), 1.2) * 100;
      egt = 240 + 560 / Math.max(lam, 0.8) + 11 * Math.max(0, opt - timing) + 0.04 * (rpm - 2000) + fx.egt;
      pcp = 36 * b + 0.34 * fuel / cfg.cylL + 25 + 5 * (timing - opt);
    } else {
      egt = 880 - 900 * Math.max(0, 1 - lam) + 500 * Math.max(0, lam - 1) + 10 * Math.max(0, opt - eff) + 0.03 * (rpm - 3500) + fx.egt + 40 * (b - 1);
    }
    return { rpm, nm, hp, b, fuel, egt, smoke, pcp, lam, pr: b, lim, fWish: fReq, fTq: fLim, fAir: fAirLim, fInj: fCap, dem: demand, timing, opt, kla, sev, bt, cap };
  }

  /* ------------------------------------------------------------ un passage au banc */
  function simulate(cfg, maps, pedal) {
    const { c, fx } = cfg, rev = maps.rev ? maps.rev[0][0] : c.sweepHi;
    const lo = c.sweepLo, hi = Math.max(lo + 500, Math.min(rev, cfg.eng.red * 1.02)), dt = 0.02;
    const T = 8 * (0.85 + 0.15 * fx.fly);
    const st = { b: 1, fuel: 0 };
    for (let k = 0; k < 75; k++) stepCfg(cfg, maps, lo, pedal, st, dt);
    const N = Math.round(T / dt), keys = ['rpm', 'nm', 'hp', 'b', 'fuel', 'egt', 'smoke', 'pcp', 'lam', 'lim', 'fWish', 'fTq', 'fAir', 'fInj', 'dem', 'timing', 'opt', 'kla', 'sev', 'bt', 'cap'];
    const res = { pedal, n: N + 1, hi, lo, t: [] };
    keys.forEach(k => (res[k] = []));
    for (let k = 0; k <= N; k++) {
      const s = stepCfg(cfg, maps, lo + (hi - lo) * k / N, pedal, st, dt);
      keys.forEach(q => res[q].push(s[q])); res.t.push(k * dt);
    }
    summarize(cfg, res);
    return res;
  }

  /* ------------------------------------------------------------ essai route : 0-100, 100-200, 400 m (modele simple, depart arrete)
     force a la roue = couple moteur au regime x rapport (rapports types, regime de rupture identique) ; plafonnee par l'adherence. */
  const GEAR_V = [58, 95, 132, 170, 215, 265]; // km/h au regime max, par rapport
  function roadTest(cfg, res, spec, opts) {
    opts = opts || {};
    const mass0 = (spec && spec[0]) || 1400, drive = (spec && spec[1]) || 'F';
    const m = mass0 * cfg.fx.mass + 80, red = cfg.c.red, rpm = res.rpm, nm = res.nm, n = rpm.length;
    const torque = r => {
      if (r <= rpm[0]) return nm[0];
      if (r >= rpm[n - 1]) return nm[n - 1] * Math.max(0, 1 - (r - rpm[n - 1]) / (0.06 * red));
      let lo = 0, hi = n - 1; while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (rpm[mid] <= r) lo = mid; else hi = mid; }
      return nm[lo] + (nm[hi] - nm[lo]) * (r - rpm[lo]) / (rpm[hi] - rpm[lo]);
    };
    const wd = { F: 0.68, R: 0.7, A: 0.95 }[drive] || 0.68, mu = 1.28 * cfg.fx.grip * (opts.grip || 1);
    const fmax = mu * m * 9.81 * wd, cdA = 0.7, eta = 0.88, launch = Math.max(rpm[0] * 1.1, red * (cfg.turbo ? 0.5 : 0.56));
    let v = 0, x = 0, t = 0, g = 0, shift = 0, slip = 0, t100 = null, t200 = null, t400 = null, trap = null;
    const dt = 0.005;
    while (t < 70) {
      const vg = GEAR_V[g] / 3.6, nat = v / vg * red, r = Math.max(launch, nat);
      let F = 0;
      if (shift > 0) shift -= dt;
      else {
        const K = 2 * Math.PI * red / (60 * vg);
        F = torque(Math.min(r, red)) * eta * K;
        if (F > fmax) { F = fmax; if (t100 === null) slip += dt; }
        if (nat >= red * 0.985 && g < GEAR_V.length - 1) { g++; shift = 0.22; }
      }
      const drag = 0.5 * 1.2 * cdA * v * v + 0.013 * m * 9.81;
      const a = (F - drag) / (m * 1.1);
      const v0 = v; v = Math.max(0, v + a * dt); x += (v + v0) / 2 * dt; t += dt;
      if (t100 === null && v >= 27.78) t100 = t;
      if (t200 === null && v >= 55.56) t200 = t;
      if (t400 === null && x >= 402.3) { t400 = t; trap = v * 3.6; }
      if (t200 !== null && t400 !== null) break;
      if (a <= 0.02 && v > 20 && shift <= 0 && g === GEAR_V.length - 1) break;
    }
    return { t100, t200, t400, trap, slip: t100 ? slip / t100 : 0, mass: m, drive };
  }
  const at = (res, rpm, key) => { const a = res.rpm; if (rpm <= a[0]) return res[key][0]; if (rpm >= a[a.length - 1]) return res[key][a.length - 1]; let i = 0; while (a[i + 1] < rpm) i++; const f = (rpm - a[i]) / (a[i + 1] - a[i]); return res[key][i] + (res[key][i + 1] - res[key][i]) * f; };

  function summarize(cfg, r) {
    const mx = a => { let m = -1e9, k = 0; a.forEach((v, i) => { if (v > m) { m = v; k = i; } }); return [m, k]; };
    const [hp, ih] = mx(r.hp), [nm, in_] = mx(r.nm);
    const s = { hp, hpRpm: r.rpm[ih], nm, nmRpm: r.rpm[in_], iHp: ih, iNm: in_ };
    s.egt = mx(r.egt)[0]; s.smoke = mx(r.smoke)[0]; s.pcp = mx(r.pcp)[0]; s.pr = cfg.turbo ? mx(r.b)[0] : 1; s.sev = mx(r.sev)[0]; s.boost = s.pr;
    s.lean = 0; r.lam.forEach((l, i) => { if (!cfg.c.diesel && r.fuel[i] / cfg.c.fuelRef > 0.7) s.lean = Math.max(s.lean, l); });
    const cnt = [0, 0, 0, 0]; r.lim.forEach((l, i) => { if (r.nm[i] > 0.5 * nm) cnt[l]++; }); s.limShare = cnt;
    s.flags = {
      egt: s.egt > cfg.egtR ? 2 : s.egt > cfg.egtA ? 1 : 0,
      smoke: cfg.c.diesel ? (s.smoke > 60 ? 2 : s.smoke > 35 ? 1 : 0) : 0,
      pcp: cfg.c.diesel ? (s.pcp > cfg.pcpMax ? 2 : s.pcp > cfg.pcpMax - 15 ? 1 : 0) : 0,
      knock: cfg.c.diesel ? 0 : (s.sev > 2.5 ? 2 : s.sev > 0.3 ? 1 : 0),
      turbo: cfg.turbo ? (s.pr > cfg.prMax * 1.08 ? 2 : s.pr > cfg.prMax ? 1 : 0) : 0,
      clutch: nm > cfg.clutchNm * 1.25 ? 2 : nm > cfg.clutchNm * 0.98 ? 1 : 0,
      gear: nm > cfg.gearNm ? 2 : nm > cfg.gearNm * 0.95 ? 1 : 0,
      lean: cfg.c.diesel ? 0 : (s.lean > 1.1 ? 2 : s.lean > 1.03 ? 1 : 0),
    };
    s.level = Math.max(...Object.values(s.flags));
    r.sum = s;
  }

  /* ------------------------------------------------------------ preset ECU (tuneur) */
  function neededBoost(cfg, fuel, rpm, lam) {
    const { c, fx } = cfg; const ve = c.turbo ? c.ve0 * (1 - 0.05 * Math.pow(rpm / c.red, 2)) * fx.ve * (1 + 0.04 * (1 - fx.back)) : c.ve0 * 0.985 * naShape(c, cfg.eng.tqRpm * (1 + fx.camShift), rpm) * fx.ve * (1 + 0.1 * (1 - fx.back));
    const need = fuel * c.AFR * lam; let b = 1.8;
    for (let i = 0; i < 8; i++) b = clamp(b * need / airMg(cfg.cylL, b, intakeT(true, b, fx.iat), ve), 1, 3.6);
    return b;
  }
  /* gain = fraction de puissance visee ; style : 'sur' | 'std' | 'agr' */
  function autoTune(cfg, gain, style) {
    const { eng, c } = cfg, base = stockMaps(eng), m = JSON.parse(JSON.stringify(base)), ax = c.rpmAx;
    const k = style === 'sur' ? 0.75 : style === 'agr' ? 1.2 : 1;
    const g = gain * k, lamD = style === 'sur' ? 1.24 : style === 'agr' ? 1.16 : 1.2, lamP = style === 'sur' ? 0.88 : style === 'agr' ? 0.84 : 0.86;
    const sc = 1 + g;
    m.tqlim = m.tqlim.map(row => row.map(v => rnd(v * sc, 0)));
    m.wish = m.wish.map(row => row.map(v => rnd(v * sc, 0)));
    if (cfg.turbo) {
      const lam = c.diesel ? lamD : lamP, prSafe = cfg.prMax * 0.97;
      m.boost = c.fAx.map((f, i) => ax.map((r, j) => {
        const stock = base.boost ? base.boost[i][j] : 1;
        const need = neededBoost(cfg, f, r, lam) * 1.01;
        const sp = sstep(900, 1900, r), shape = c.diesel ? 1 : 1;
        return rnd(clamp(Math.max(stock, 1 + (need - 1) * sp * shape), 1, prSafe), 2);
      }));
    }
    if (cfg.eng.fuel === 'd') {
      m.smoke = BOOSTAX.map(bb => ax.map(r => {
        const ve = 0.96 * (1 - 0.05 * Math.pow(r / c.red, 2)) * cfg.fx.ve * (1 + 0.04 * (1 - cfg.fx.back));
        return rnd(airMg(cfg.cylL, bb, intakeT(true, bb, cfg.fx.iat), ve) / (c.AFR * lamD), 1);
      }));
      m.timing = c.fAx.map(f => ax.map(r => rnd(mbt(r, f / c.fuelRef, true), 1)));
    } else {
      m.lambda = c.fAx.map((f, i) => ax.map((r, j) => rnd(1 - (1 - lamP) * sstep(0.55, 0.95, f / c.fuelRef) * (0.8 + 0.2 * sstep(3000, 6000, r)), 2)));
      m.timing = c.fAx.map((f, i) => ax.map((r, j) => {
        const lf = cfg.turbo ? f / c.fuelRef : Math.min(f / c.fuelRef, 1.05), b = cfg.turbo ? m.boost[i][j] : 1, lam = m.lambda[i][j];
        const kla = klaOf(eng, c, { comp: cfg.comp, knock: cfg.fx.knock }, r, lf, b, intakeT(cfg.turbo, b, cfg.fx.iat), lam);
        return rnd(Math.min(mbt(r, lf, false), kla - (style === 'agr' ? 0.4 : style === 'sur' ? 1.6 : 1.0)), 1);
      }));
      m.rev = [[c.sweepHi]];
    }
    return m;
  }
  /* quand un kit turbo est monte sur un atmo : carte de pression de base (prudente) + avance reduite */
  function kitMaps(cfg, atmoMaps) {
    const m = JSON.parse(JSON.stringify(atmoMaps)), { c } = cfg, ax = c.rpmAx, kb = cfg.fx.kit;
    m.boost = c.fAx.map(f => ax.map(r => rnd(1 + (kb * 0.92 - 1) * sstep(2200, 3600, r) * Math.pow(clamp(f / (c.fuelRef * 0.98), 0, 1), 0.8), 2)));
    m.lambda = c.fAx.map(f => ax.map(r => rnd(1 - 0.16 * sstep(0.55, 0.95, f / c.fuelRef), 2)));
    m.timing = m.timing.map((row, i) => row.map((v, j) => { const lf = c.fAx[i] / c.fuelRef; const b = m.boost[i][j]; const kla = klaOf(cfg.eng, c, { comp: cfg.comp, knock: cfg.fx.knock }, ax[j], lf, b, intakeT(true, b, cfg.fx.iat), m.lambda[i][j]); return rnd(Math.min(v, kla - 1.2), 1); }));
    m.tqlim = m.tqlim.map(r => r.map(v => rnd(v * (1 + kb * 0.4), 0)));
    m.wish = m.wish.map(r => r.map(v => rnd(v * (1 + kb * 0.4), 0)));
    return m;
  }

  return { D, ENG, PART, CAR, PEDAL, BOOSTAX, clamp, sstep, rnd, interp2, axisPos, nearest, calib, stockMaps, mapDefs, makeCfg, stepCfg, simulate, roadTest, at, autoTune, kitMaps, fuelFromTorque, mbt, klaOf, airMg, intakeT };
});
