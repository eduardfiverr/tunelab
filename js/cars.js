/* TuneLab - silhouettes par modele, dessinees par code a partir des cotes reelles (longueur, hauteur, empattement ; valeurs indicatives de fiches publiques).
   Repere : origine au sol a l'arriere, x vers l'avant, y negatif vers le haut. Echelle : 22 px par metre. */
(function (root) {
  'use strict';
  const PXM = 22;
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };

  /* types : hatch, sedan, fast (fastback / coupe), pickup, van, open (roadster)
     L, H, wb en metres. hood = part de la longueur occupee par le capot, trunk = coffre, rt = x de fin de toit (part de L), wind = course du pare-brise */
  const T = {
    hatch: { hood: 0.255, trunk: 0.025, rt: 0.2, wind: 1.35, tail: 0.66, belt: 0.7, hoodH: 0.595, nose: 0.5, rs: 0.5 },
    sedan: { hood: 0.27, trunk: 0.19, rt: 0.335, wind: 1.35, tail: 0.64, belt: 0.69, hoodH: 0.6, nose: 0.5, rs: 0.49 },
    fast: { hood: 0.29, trunk: 0.05, rt: 0.27, wind: 1.9, tail: 0.64, belt: 0.7, hoodH: 0.575, nose: 0.46, rs: 0.46 },
    pickup: { hood: 0.215, trunk: 0.34, rt: 0.375, wind: 1.1, tail: 0.5, belt: 0.69, hoodH: 0.6, nose: 0.55, rs: 0.5 },
    wagon: { hood: 0.265, trunk: 0.0, rt: 0.085, wind: 1.45, tail: 0.8, belt: 0.7, hoodH: 0.595, nose: 0.49, rs: 0.5 },
    van: { hood: 0.155, trunk: 0.01, rt: 0.025, wind: 1.0, tail: 0.97, belt: 0.69, hoodH: 0.6, nose: 0.62, rs: 0.5 },
    open: { hood: 0.34, trunk: 0.2, rt: 0.25, wind: 1.7, tail: 0.66, belt: 0.64, hoodH: 0.58, nose: 0.5, rs: 0.5 },
  };
  const PR = {
    golf7: { wh: 'five', t: 'hatch', L: 4.26, H: 1.45, wb: 2.63, r: 7.2, head: 'led', lite: 'bar', doors: 4, tail: 0.7, wind: 1.5, rt: 0.19, hood: 0.265 },
    '320d': { wh: 'five', t: 'sedan', L: 4.62, H: 1.43, wb: 2.81, r: 7.4, head: 'led', grille: 'kidney', doors: 4, tail: 0.71, wind: 1.65, rt: 0.36, trunk: 0.2, hood: 0.3, nose: 0.47 },
    a4tdi: { wh: 'multi', t: 'sedan', L: 4.73, H: 1.43, wb: 2.82, r: 7.4, head: 'led', grille: 'single', doors: 4, trunk: 0.2, tail: 0.71, wind: 1.55, rt: 0.34, hood: 0.285, nose: 0.48 },
    '308': { wh: 'multi', t: 'hatch', L: 4.25, H: 1.46, wb: 2.62, r: 7.2, head: 'claw', lite: 'claw', doors: 4, tail: 0.67, wind: 1.75, rt: 0.215, hood: 0.29, nose: 0.47 },
    megane: { wh: 'ten', t: 'hatch', L: 4.36, H: 1.44, wb: 2.67, r: 7.2, head: 'led', lite: 'bar', doors: 4, tail: 0.69, wind: 1.65, rt: 0.225, trunk: 0.045, hood: 0.27 },
    ranger: { wh: 'off', t: 'pickup', L: 5.35, H: 1.85, wb: 3.22, r: 8.6, gc: 4.8, head: 'slit', grille: 'bar', doors: 4, bed: true },
    hilux: { wh: 'off', t: 'pickup', L: 5.33, H: 1.81, wb: 3.09, r: 8.6, gc: 4.8, head: 'slit', grille: 'bar', doors: 4, bed: true, rack: true },
    sprinter: { wh: 'steel', t: 'van', L: 5.93, H: 2.4, wb: 3.66, r: 8.2, gc: 4.5, head: 'rect', stripe2: true, doors: 2, rs: 0.46 },
    mx5: { wh: 'gun', t: 'open', L: 3.92, H: 1.23, wb: 2.31, r: 6.9, head: 'slit', doors: 2 },
    ep3: { wh: 'five', t: 'hatch', L: 4.07, H: 1.46, wb: 2.57, r: 7, head: 'slit', lite: 'bar', wing: 2, doors: 2, rt: 0.15, tail: 0.74, wind: 1.45, trunk: 0.0, hood: 0.22 },
    e46m3: { wh: 'five', t: 'fast', L: 4.49, H: 1.37, wb: 2.73, r: 7.5, head: 'round2', grille: 'kidney', scoop: true, doors: 2, trunk: 0.15, rt: 0.31, hood: 0.28, rs: 0.5 },
    '997': { wh: 'multi', t: 'fast', L: 4.43, H: 1.3, wb: 2.35, r: 7.7, head: 'round', doors: 2, trunk: 0.02, rt: 0.12, hood: 0.235, wind: 1.7, rs: 0.43 },
    clio: { wh: 'blackten', t: 'hatch', L: 4.09, H: 1.44, wb: 2.59, r: 7, head: 'slit', stripe: true, doors: 2, lite: 'bar', tail: 0.71, wind: 1.55, rt: 0.2, hood: 0.245 },
    s2000: { wh: 'ten', t: 'open', L: 4.12, H: 1.29, wb: 2.4, r: 7.1, head: 'slit', wing: 1, doors: 2, hood: 0.33 },
    gt86: { wh: 'gun', t: 'fast', L: 4.24, H: 1.29, wb: 2.57, r: 7.4, head: 'slit', wing: 1, doors: 2, rt: 0.26, trunk: 0.06 },
    '350z': { wh: 'multi', t: 'fast', L: 4.31, H: 1.32, wb: 2.65, r: 7.6, head: 'slit', doors: 2, rt: 0.25, trunk: 0.07, hood: 0.3 },
    gti: { wh: 'mesh', t: 'hatch', L: 4.27, H: 1.45, wb: 2.63, r: 7.5, head: 'led', lite: 'bar', wing: 1, stripe: true, doors: 4, tail: 0.7, wind: 1.5, rt: 0.19, hood: 0.265 },
    rs280: { wh: 'blackmulti', t: 'hatch', L: 4.36, H: 1.44, wb: 2.67, r: 7.6, head: 'led', lite: 'bar', wing: 1, diffuser: true, doors: 4, tail: 0.69, wind: 1.7, rt: 0.215, hood: 0.275, nose: 0.46 },
    a3tdi: { wh: 'multi', t: 'hatch', L: 4.31, H: 1.43, wb: 2.63, r: 7.2, head: 'led', grille: 'single', lite: 'bar', doors: 4, tail: 0.7, wind: 1.5, rt: 0.19, hood: 0.265 },
    s3: { wh: 'blackmulti', t: 'hatch', L: 4.31, H: 1.42, wb: 2.63, r: 7.4, head: 'led', grille: 'single', lite: 'bar', wing: 1, doors: 4, tail: 0.7, wind: 1.55, rt: 0.19, hood: 0.27 },
    rs3: { wh: 'blackmulti', t: 'hatch', L: 4.35, H: 1.41, wb: 2.63, r: 7.6, head: 'led', grille: 'single', lite: 'bar', wing: 1, diffuser: true, doors: 4, tail: 0.69, wind: 1.6, rt: 0.2, hood: 0.27, nose: 0.46 },
    rs3b: { wh: 'blackmulti', t: 'sedan', L: 4.54, H: 1.41, wb: 2.63, r: 7.6, head: 'led', grille: 'single', lite: 'bar', wing: 1, diffuser: true, doors: 4, tail: 0.7, wind: 1.6, rt: 0.34, trunk: 0.19, hood: 0.28, nose: 0.46 },
    ttrs: { wh: 'blackmulti', t: 'fast', L: 4.19, H: 1.34, wb: 2.51, r: 7.7, head: 'led', grille: 'single', lite: 'bar', wing: 1, doors: 2, rt: 0.25, trunk: 0.06, hood: 0.28, tail: 0.68, wind: 1.7 },
    rs4: { wh: 'blackmulti', t: 'wagon', L: 4.78, H: 1.43, wb: 2.83, r: 7.6, head: 'led', grille: 'single', lite: 'bar', diffuser: true, doors: 4, hood: 0.27, nose: 0.47 },
    rs6: { wh: 'blackmulti', t: 'wagon', L: 4.99, H: 1.46, wb: 2.93, r: 8.0, head: 'led', grille: 'single', lite: 'bar', diffuser: true, doors: 4, hood: 0.27, nose: 0.46 },
    r8: { wh: 'blackmulti', t: 'fast', L: 4.43, H: 1.24, wb: 2.65, r: 7.8, head: 'led', doors: 2, rt: 0.33, trunk: 0.05, hood: 0.2, tail: 0.6, wind: 2.0, nose: 0.4, rs: 0.46 },
    m3f80: { wh: 'blackmulti', t: 'sedan', L: 4.67, H: 1.43, wb: 2.81, r: 7.6, head: 'led', grille: 'kidney', lite: 'bar', wing: 1, doors: 4, tail: 0.71, wind: 1.65, rt: 0.36, trunk: 0.2, hood: 0.3, nose: 0.46 },
    m340i: { wh: 'multi', t: 'sedan', L: 4.71, H: 1.44, wb: 2.85, r: 7.5, head: 'led', grille: 'kidney', lite: 'bar', doors: 4, tail: 0.71, wind: 1.65, rt: 0.36, trunk: 0.2, hood: 0.3, nose: 0.47 },
    m2: { wh: 'blackmulti', t: 'fast', L: 4.46, H: 1.41, wb: 2.69, r: 7.6, head: 'led', grille: 'kidney', lite: 'bar', doors: 2, rt: 0.31, trunk: 0.13, hood: 0.28, tail: 0.7, wind: 1.7 },
    m3g80: { wh: 'blackmulti', t: 'sedan', L: 4.79, H: 1.43, wb: 2.86, r: 7.8, head: 'led', grille: 'kidney', lite: 'bar', wing: 1, diffuser: true, doors: 4, tail: 0.71, wind: 1.65, rt: 0.36, trunk: 0.2, hood: 0.3, nose: 0.46 },
    m5f90: { wh: 'blackmulti', t: 'sedan', L: 4.97, H: 1.47, wb: 2.98, r: 7.8, head: 'led', grille: 'kidney', lite: 'bar', diffuser: true, doors: 4, tail: 0.72, wind: 1.65, rt: 0.36, trunk: 0.2, hood: 0.3, nose: 0.47 },
    e63s: { wh: 'blackmulti', t: 'sedan', L: 4.99, H: 1.45, wb: 2.94, r: 7.9, head: 'led', grille: 'single', lite: 'bar', diffuser: true, doors: 4, tail: 0.72, wind: 1.6, rt: 0.35, trunk: 0.2, hood: 0.3, nose: 0.47 },
    a45: { wh: 'blackmulti', t: 'hatch', L: 4.45, H: 1.43, wb: 2.73, r: 7.7, head: 'led', grille: 'single', lite: 'bar', wing: 2, diffuser: true, doors: 4, tail: 0.69, wind: 1.65, rt: 0.2, hood: 0.27 },
    c63: { wh: 'blackmulti', t: 'sedan', L: 4.76, H: 1.43, wb: 2.84, r: 7.8, head: 'led', grille: 'single', lite: 'bar', diffuser: true, doors: 4, tail: 0.71, wind: 1.6, rt: 0.35, trunk: 0.2, hood: 0.3, nose: 0.47 },
    gtr: { wh: 'blackmulti', t: 'fast', L: 4.71, H: 1.37, wb: 2.78, r: 7.8, head: 'led', grille: 'single', wing: 1, diffuser: true, doors: 2, rt: 0.3, trunk: 0.06, hood: 0.27, tail: 0.69, wind: 1.6 },
    focusrs: { wh: 'blackmulti', t: 'hatch', L: 4.39, H: 1.47, wb: 2.7, r: 7.6, head: 'led', grille: 'single', lite: 'bar', wing: 1, diffuser: true, doors: 4, tail: 0.7, wind: 1.55, rt: 0.2, hood: 0.27 },
    fk8: { wh: 'blackmulti', t: 'hatch', L: 4.56, H: 1.43, wb: 2.7, r: 7.6, head: 'slit', lite: 'bar', wing: 2, diffuser: true, doors: 4, tail: 0.7, wind: 1.6, rt: 0.2, hood: 0.28 },
    t992: { wh: 'blackmulti', t: 'fast', L: 4.54, H: 1.3, wb: 2.45, r: 7.9, head: 'round', wing: 1, doors: 2, trunk: 0.02, rt: 0.12, hood: 0.235, wind: 1.7, rs: 0.43 },
    supra: { wh: 'blackmulti', t: 'fast', L: 4.38, H: 1.29, wb: 2.47, r: 7.8, head: 'slit', wing: 1, scoop: true, doors: 2, rt: 0.24, trunk: 0.06, hood: 0.3, wind: 2.0 },
    r32: { wh: 'multi', t: 'hatch', L: 4.18, H: 1.44, wb: 2.53, r: 7.3, head: 'round2', doors: 2, wing: 1, tail: 0.7, wind: 1.5, rt: 0.19, hood: 0.26 },
    golf4gti: { wh: 'five', t: 'hatch', L: 4.15, H: 1.43, wb: 2.52, r: 7.1, head: 'round2', doors: 2, tail: 0.7, wind: 1.5, rt: 0.19, hood: 0.26 },
    evo9: { wh: 'blackten', t: 'sedan', L: 4.49, H: 1.45, wb: 2.63, r: 7.5, head: 'slit', wing: 2, scoop: true, doors: 4, tail: 0.7, wind: 1.55, rt: 0.34, trunk: 0.19, hood: 0.28 },
    sti: { wh: 'ten', t: 'hatch', L: 4.41, H: 1.47, wb: 2.62, r: 7.5, head: 'slit', wing: 2, scoop: true, doors: 4, tail: 0.7, wind: 1.55, rt: 0.2, hood: 0.27 },
    r34: { wh: 'ten', t: 'fast', L: 4.6, H: 1.36, wb: 2.66, r: 7.7, head: 'round2', wing: 1, doors: 2, rt: 0.28, trunk: 0.07, hood: 0.28 },
    a80: { wh: 'ten', t: 'fast', L: 4.51, H: 1.27, wb: 2.55, r: 7.7, head: 'slit', wing: 2, doors: 2, rt: 0.27, trunk: 0.07, hood: 0.3 },
    s14: { wh: 'ten', t: 'fast', L: 4.5, H: 1.31, wb: 2.52, r: 7.2, head: 'slit', wing: 1, doors: 2, rt: 0.26, trunk: 0.1, hood: 0.28 },
    dc2: { wh: 'five', t: 'fast', L: 4.38, H: 1.32, wb: 2.62, r: 7.2, head: 'slit', wing: 2, doors: 2, rt: 0.24, trunk: 0.08, hood: 0.27 },
    mustang: { wh: 'blackmulti', t: 'fast', L: 4.78, H: 1.38, wb: 2.72, r: 7.9, head: 'led', grille: 'single', doors: 2, rt: 0.3, trunk: 0.1, hood: 0.3, nose: 0.45 },
    c6: { wh: 'multi', t: 'fast', L: 4.43, H: 1.25, wb: 2.68, r: 7.8, head: 'round2', doors: 2, rt: 0.2, trunk: 0.06, hood: 0.34, nose: 0.42 },
    yaris: { wh: 'blackmulti', t: 'hatch', L: 3.99, H: 1.46, wb: 2.56, r: 7.5, head: 'led', lite: 'bar', wing: 1, diffuser: true, doors: 2, tail: 0.7, wind: 1.55, rt: 0.18, hood: 0.25 },
    '4c': { wh: 'blackmulti', t: 'fast', L: 3.99, H: 1.18, wb: 2.38, r: 7.5, head: 'slit', doors: 2, rt: 0.3, trunk: 0.04, hood: 0.25, tail: 0.62, wind: 1.9, rs: 0.46 },
    '335i': { wh: 'multi', t: 'fast', L: 4.58, H: 1.38, wb: 2.76, r: 7.5, head: 'round2', grille: 'kidney', doors: 2, rt: 0.3, trunk: 0.15, hood: 0.3, nose: 0.47 },
    c63w204: { wh: 'blackmulti', t: 'sedan', L: 4.73, H: 1.45, wb: 2.76, r: 7.7, head: 'led', grille: 'single', doors: 4, tail: 0.7, wind: 1.55, rt: 0.33, trunk: 0.2, hood: 0.3, nose: 0.47 },
    gt3: { wh: 'blackmulti', t: 'fast', L: 4.57, H: 1.28, wb: 2.46, r: 7.9, head: 'round', wing: 2, doors: 2, trunk: 0.02, rt: 0.12, hood: 0.235, wind: 1.7, rs: 0.43 },
    e350: { wh: 'multi', t: 'sedan', L: 4.88, H: 1.47, wb: 2.88, r: 7.6, head: 'led', grille: 'single', doors: 4, tail: 0.71, wind: 1.6, rt: 0.35, trunk: 0.2, hood: 0.3, nose: 0.47 },
  };
  const cache = {};

  function profile(car) {
    if (cache[car.id]) return cache[car.id];
    const raw = PR[car.id] || PR.golf7, p = Object.assign({ gc: 3.4 }, T[raw.t], raw);
    const L = p.L * PXM, H = p.H * PXM, wb = p.wb * PXM, gc = p.gc;
    p.L = L; p.H = H;
    p.rw = (L - wb) * p.rs; p.fw = p.rw + wb;
    p.roofH = H; p.tailH = H * p.tail; p.hoodTop = H * p.hoodH; p.noseH = H * p.nose; p.beltH = H * p.belt;
    let pts, glass;
    const x5 = L - p.hood * L, hoodH = p.hoodTop, roofH = p.roofH;
    if (raw.t === 'open') {
      const xWb = x5, xWt = xWb - (roofH - hoodH) * p.wind * 0.45, xt = L * p.trunk * 0.9, bh = p.beltH;
      pts = [[0, -gc], [0, -(p.tailH - 3)], [2, -p.tailH], [xt, -p.tailH], [xt + 4, -bh], [xt + 6, -(bh - 3)], [xWb - 9, -(bh - 3)], [xWb - 6, -bh], [xWb, -hoodH], [L - 3, -p.noseH], [L, -p.noseH + 2.5], [L, -gc]];
      glass = [[[xWt, -roofH], [xWt + 2.2, -roofH], [xWb, -hoodH - 0.2], [xWb - 3.6, -hoodH - 0.2]]];
      p.xa = (xt + 6 + xWb - 9) / 2 + 11.9; p.bx0 = xt + 6; p.bx1 = xWb - 8; p.belt = bh; p.cock = [xt + 4, xWb - 6, bh];
    } else {
      const x2 = L * p.trunk, x3 = L * p.rt, xWt = x5 - (roofH - hoodH) * p.wind;
      const deckH = p.tailH + 0.8;
      pts = [[0, -gc], [0, -(p.tailH - 3)], [1.8, -p.tailH], [x2, -deckH], [x3, -roofH], [xWt, -roofH], [x5, -hoodH], [L - 3.5, -p.noseH], [L, -p.noseH + 3], [L, -gc]];
      const belt = p.beltH;
      const t1 = (roofH - belt) / (roofH - hoodH), xC = xWt + t1 * (x5 - xWt);
      const t2 = (roofH - belt) / Math.max(1, roofH - deckH), xD = Math.max(L * 0.045, x3 - t2 * (x3 - x2));
      glass = [[[xD + 1.4, -belt], [x3 + 1.6, -roofH + 2.2], [xWt - 0.6, -roofH + 2.2], [xC - 1.2, -belt]]];
      p.belt = belt; p.bx0 = xD; p.bx1 = xC; p.xC = xC; p.xD = xD; p.x3 = x3; p.xWt = xWt;
      if (raw.t === 'van') {
        const at = h => xWt + (roofH - h) / (roofH - hoodH) * (x5 - xWt), wt = belt + 12.5;
        glass = [[[xC - 15, -belt - 0.2], [xC - 15, -wt], [at(wt) - 1.4, -wt], [xC - 1.2, -belt - 0.2]]];
        p.vanGlass = true; p.bx0 = 4; p.bx1 = x5;
      }
    }
    p.pts = pts; p.glass = glass;
    return (cache[car.id] = p);
  }

  /* ------------------------------------------------------------ rendu haute definition (vectoriel lisse, a dessiner sur un canvas agrandi) */
  const hex2 = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };

  function rpath(g, pts, rad) {   // polygone a coins arrondis (arcTo)
    const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const m0 = mid(pts[n - 1], pts[0]);
    g.beginPath(); g.moveTo(m0[0], m0[1]);
    for (let i = 0; i < n; i++) { const p = pts[i], m = mid(p, pts[(i + 1) % n]); g.arcTo(p[0], p[1], m[0], m[1], rad[i] === undefined ? 2 : rad[i]); }
    g.closePath();
  }
  function lin(g, x0, y0, x1, y1, stops) { const gr = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(s => gr.addColorStop(s[0], s[1])); return gr; }

  /* styles de jantes : sp = nombre de branches, dbl = branches doubles, w = epaisseur, tyre = hauteur de flanc, rim = [clair, moyen, sombre] */
  const SILVER = ['#f1f4fa', '#aab2c6', '#6a7390'], DARK = ['#59607a', '#2b3042', '#10131c'], GOLD = ['#fff0b0', '#d9a93a', '#7a5a14'], GUN = ['#8d94a8', '#4a5068', '#232738'];
  const WH = {
    five: { sp: 5, dbl: 1, rim: SILVER }, ten: { sp: 10, dbl: 0, w: 0.6, rim: SILVER }, multi: { sp: 7, dbl: 0, w: 1.0, rim: SILVER }, mesh: { sp: 16, dbl: 0, w: 0.4, ring: 1, rim: SILVER },
    steel: { sp: 0, steel: 1, rim: ['#e9edf5', '#b9c0d1', '#7b8399'], tyre: 2.4 }, off: { sp: 6, dbl: 0, w: 1.2, tyre: 3.3, rim: GUN }, black: { sp: 5, dbl: 1, rim: DARK }, gun: { sp: 5, dbl: 1, rim: GUN },
    blackmulti: { sp: 7, dbl: 0, w: 1.0, rim: DARK }, blackten: { sp: 10, dbl: 0, w: 0.6, rim: DARK }, gold: { sp: 5, dbl: 1, rim: GOLD }, gunten: { sp: 10, dbl: 0, w: 0.6, rim: GUN },
  };

  function wheel(g, wx, r, a, speed, wk) {
    const st = WH[wk] || WH.five, tyre = st.tyre || 2.1, rm = st.rim;
    const ar = g.createRadialGradient(wx, -r, r * 0.5, wx, -r, r + 1.8); ar.addColorStop(0, '#0a0c14'); ar.addColorStop(1, '#000');
    g.fillStyle = ar; g.beginPath(); g.arc(wx, -r, r + 1.5, 0, 6.3); g.fill();
    const tg = g.createRadialGradient(wx - r * 0.2, -r - r * 0.2, r * 0.3, wx, -r, r);
    tg.addColorStop(0, '#2b303f'); tg.addColorStop(0.8, '#151821'); tg.addColorStop(1, '#07080c');
    g.fillStyle = tg; g.beginPath(); g.arc(wx, -r, r, 0, 6.3); g.fill();
    g.strokeStyle = '#3c4256'; g.lineWidth = 0.35; g.beginPath(); g.arc(wx, -r, r - 1.1, 0, 6.3); g.stroke();
    if (st.tyre > 3) { g.strokeStyle = '#0a0b10'; g.lineWidth = 0.7; for (let k = 0; k < 28; k++) { const an = k * 0.2244 + a * 0.2; g.beginPath(); g.moveTo(wx + Math.cos(an) * (r - 0.15), -r + Math.sin(an) * (r - 0.15)); g.lineTo(wx + Math.cos(an) * (r + 0.35), -r + Math.sin(an) * (r + 0.35)); g.stroke(); } }
    const rr = r - tyre;
    const rg = g.createRadialGradient(wx - rr * 0.3, -r - rr * 0.3, 0.5, wx, -r, rr); rg.addColorStop(0, rm[0]); rg.addColorStop(0.7, rm[1]); rg.addColorStop(1, rm[2]);
    g.fillStyle = rg; g.beginPath(); g.arc(wx, -r, rr, 0, 6.3); g.fill();
    g.strokeStyle = rm[2]; g.lineWidth = 0.4; g.beginPath(); g.arc(wx, -r, rr, 0, 6.3); g.stroke();
    g.fillStyle = '#585f74'; g.beginPath(); g.arc(wx, -r, rr * 0.72, 0, 6.3); g.fill();
    g.fillStyle = '#d9333f'; g.beginPath(); g.arc(wx, -r, rr * 0.72, -0.9, 0.25); g.arc(wx, -r, rr * 0.5, 0.25, -0.9, true); g.closePath(); g.fill();
    g.lineCap = 'round';
    if (st.steel) {
      g.fillStyle = rm[1]; g.beginPath(); g.arc(wx, -r, rr * 0.86, 0, 6.3); g.fill();
      for (let k = 0; k < 6; k++) { const an = a + k * 1.0472; g.fillStyle = '#4a5068'; g.beginPath(); g.arc(wx + Math.cos(an) * rr * 0.55, -r + Math.sin(an) * rr * 0.55, 0.7, 0, 6.3); g.fill(); }
      g.strokeStyle = rm[2]; g.lineWidth = 0.4; g.beginPath(); g.arc(wx, -r, rr * 0.86, 0, 6.3); g.stroke();
    } else {
      const dk = rm === DARK || rm === GUN;
      for (let k = 0; k < st.sp; k++) {
        const an = a + k * (6.2832 / st.sp), hw = st.w || 0.75;
        if (st.dbl) [-0.11, 0.11].forEach(d => { g.strokeStyle = dk ? '#6d7590' : '#c8cfdf'; g.lineWidth = hw; g.beginPath(); g.moveTo(wx + Math.cos(an) * 1.5, -r + Math.sin(an) * 1.5); g.lineTo(wx + Math.cos(an + d) * (rr - 0.3), -r + Math.sin(an + d) * (rr - 0.3)); g.stroke(); });
        else { g.strokeStyle = dk ? '#6d7590' : '#c8cfdf'; g.lineWidth = hw; g.beginPath(); g.moveTo(wx + Math.cos(an) * 1.5, -r + Math.sin(an) * 1.5); g.lineTo(wx + Math.cos(an) * (rr - 0.3), -r + Math.sin(an) * (rr - 0.3)); g.stroke(); }
      }
      if (st.ring) { g.strokeStyle = '#8a93a8'; g.lineWidth = 0.35; g.beginPath(); g.arc(wx, -r, rr * 0.62, 0, 6.3); g.stroke(); }
    }
    g.lineCap = 'butt';
    g.fillStyle = '#20242f'; g.beginPath(); g.arc(wx, -r, 1.5, 0, 6.3); g.fill();
    g.fillStyle = '#9aa3b8'; g.beginPath(); g.arc(wx - 0.3, -r - 0.3, 0.55, 0, 6.3); g.fill();
    if (speed > 0.35) { g.fillStyle = 'rgba(190,200,225,' + Math.min(0.22, speed * 0.22) + ')'; g.beginPath(); g.arc(wx, -r, rr, 0, 6.3); g.fill(); }
  }

  /* details propres a chaque modele. stage 'pre' : avant roues/phares ; 'post' : apres tout (echappements, badges) */
  const U = {
    pillar(g, p, c, w) { if (p.t === 'open' || p.vanGlass) return; g.strokeStyle = c || '#0b0d14'; g.lineWidth = w || 1.5; g.beginPath(); g.moveTo(p.xD + 1.4, -p.belt); g.lineTo(p.x3 + 1.6, -p.roofH + 2.2); g.stroke(); },
    fin(g, p, f) { const x = p.x3 + (p.xWt - p.x3) * (f || 0.4); g.fillStyle = '#0b0d14'; g.beginPath(); g.moveTo(x, -p.roofH + 0.2); g.lineTo(x + 3.4, -p.roofH + 0.2); g.lineTo(x + 2.4, -p.roofH - 1.1); g.lineTo(x + 0.8, -p.roofH - 1.3); g.closePath(); g.fill(); },
    roofGlass(g, p) { g.fillStyle = 'rgba(8,12,24,.9)'; g.fillRect(p.x3 + 3, -p.roofH - 0.05, p.xWt - p.x3 - 6, 1.1); },
    crease(g, p, y, a) { g.strokeStyle = 'rgba(0,0,0,' + (a || 0.25) + ')'; g.lineWidth = 0.45; g.beginPath(); g.moveTo(6, -y); g.lineTo(p.L - 10, -y); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 0.35; g.beginPath(); g.moveTo(6, -y - 0.55); g.lineTo(p.L - 10, -y - 0.55); g.stroke(); },
    vent(g, x, y, w, h, n, vert) { g.fillStyle = '#06070b'; g.fillRect(x, y, w, h); g.fillStyle = '#3a4058'; for (let i = 1; i < n; i++) { if (vert) g.fillRect(x + i * w / n, y, 0.35, h); else g.fillRect(x, y + i * h / n, w, 0.35); } },
    flare(g, p, col, wx) { g.strokeStyle = U.sh(col, 0.4); g.lineWidth = 1.5; g.beginPath(); g.arc(wx, -p.r, p.r + 2.4, Math.PI * 1.04, Math.PI * 1.96); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 0.3; g.beginPath(); g.arc(wx, -p.r, p.r + 3.1, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); },
    step(g, p) { g.fillStyle = '#10131c'; g.fillRect(p.rw + p.r + 1.5, -p.gc - 3.8, p.fw - p.rw - 2 * p.r - 3, 2.2); g.fillStyle = '#3a4058'; g.fillRect(p.rw + p.r + 1.5, -p.gc - 3.8, p.fw - p.rw - 2 * p.r - 3, 0.4); },
    badge(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 0.25; g.stroke(); },
    tips(g, p, n, sp) { for (let i = 0; i < n; i++) { const y = -p.gc - 1.1 - i * (sp || 2.2); g.fillStyle = 'linear'; const gr = g.createLinearGradient(0, y - 1, 0, y + 1); gr.addColorStop(0, '#f6f8fc'); gr.addColorStop(1, '#6e7690'); g.fillStyle = gr; g.beginPath(); g.ellipse(-0.6, y, 1.1, 0.8, 0, 0, 6.3); g.fill(); g.fillStyle = '#05060a'; g.beginPath(); g.ellipse(-0.9, y, 0.5, 0.45, 0, 0, 6.3); g.fill(); } },
    sh: (c, k) => shade(c, k),
  };
  const DET = {
    golf7: { pre(g, p, c) { U.pillar(g, p); U.fin(g, p, 0.45); U.crease(g, p, p.belt - 8); }, post(g, p) { U.tips(g, p, 1); } },
    '320d': { pre(g, p, c) { U.pillar(g, p, '#0b0d14', 1.2); U.crease(g, p, p.belt - 7.5); g.fillStyle = 'rgba(8,12,24,.95)'; g.beginPath(); g.moveTo(p.xD + 5, -p.belt + 0.1); g.lineTo(p.xD + 9, -p.belt + 0.1); g.lineTo(p.xD + 5.5, -p.belt - 3.2); g.closePath(); g.fill(); U.fin(g, p, 0.7); }, post(g, p) { U.tips(g, p, 2, 3.2); } },
    a4tdi: { pre(g, p, c) { p.glass.forEach(gl => { g.strokeStyle = '#d6dcea'; g.lineWidth = 0.5; g.beginPath(); gl.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]))); g.closePath(); g.stroke(); }); U.crease(g, p, p.belt - 8.5, 0.32); g.fillStyle = '#ff2a2a'; g.fillRect(0.2, -p.tailH + 0.6, 6, 0.7); }, post(g, p) { U.tips(g, p, 2, 3.2); } },
    '308': { pre(g, p, c) { U.pillar(g, p, '#0b0d14', 1.2); U.roofGlass(g, p); U.crease(g, p, p.belt - 7); }, post(g, p) { U.badge(g, p.L - 1.2, -p.noseH + 5.4, 0.9, '#c9ced8'); U.tips(g, p, 1); } },
    megane: { pre(g, p, c) { U.pillar(g, p, '#0b0d14', 1.2); U.roofGlass(g, p); U.crease(g, p, p.belt - 7.5); g.strokeStyle = '#d63a3a'; g.lineWidth = 0.6; g.beginPath(); g.moveTo(0.3, -p.tailH + 0.8); g.lineTo(0.3, -p.tailH + 3.5); g.stroke(); }, post(g, p) { g.strokeStyle = '#bfe8ff'; g.lineWidth = 0.45; g.beginPath(); g.arc(p.L - 3.4, -p.noseH + 3.2, 1.8, Math.PI * 0.5, Math.PI * 1.5); g.stroke(); U.badge(g, p.L - 1.2, -p.noseH + 6.2, 1.0, '#e8c53a'); } },
    ranger: { pre(g, p, c) { U.flare(g, p, c, p.rw); U.flare(g, p, c, p.fw); U.step(g, p); g.fillStyle = '#d4dae8'; g.fillRect(0.4, -p.gc - 5.6, 3.5, 1.6); U.vent(g, p.xC - 12, -p.belt + 1.2, 1.6, 0.0, 1); }, post(g, p) { g.fillStyle = '#0c0e16'; g.fillRect(p.L - 1.4, -p.gc - 2.4, 1.6, 1.2); g.fillStyle = '#f2f5fb'; g.fillRect(0, -p.gc - 2.6, 5, 1); } },
    hilux: { pre(g, p, c) { U.flare(g, p, c, p.rw); U.flare(g, p, c, p.fw); U.step(g, p); g.strokeStyle = '#0b0d14'; g.lineWidth = 1; g.beginPath(); g.moveTo(p.xWt + 4, -p.hoodTop - 0.5); g.lineTo(p.xWt + 3.5, -p.roofH + 4); g.stroke(); g.fillStyle = '#0b0d14'; g.fillRect(p.xWt + 2.8, -p.roofH + 3.2, 1.8, 1.4); }, post(g, p) { g.strokeStyle = '#c9ced8'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(p.L - 0.5, -p.gc - 7); g.lineTo(p.L + 0.6, -p.gc - 7); g.lineTo(p.L + 0.6, -p.gc - 2.2); g.lineTo(p.L - 0.5, -p.gc - 2.2); g.stroke(); } },
    sprinter: { pre(g, p, c) { g.fillStyle = '#e9edf5'; g.fillRect(p.L * 0.42, -p.roofH - 1.5, 9, 1.6); g.fillStyle = '#9aa3b8'; g.fillRect(p.L * 0.42 + 1, -p.roofH - 1.2, 7, 0.4); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 0.5; g.beginPath(); g.moveTo(p.L * 0.18, -p.belt + 10); g.lineTo(p.L * 0.72, -p.belt + 10); g.stroke(); g.fillStyle = '#10131c'; g.fillRect(p.L * 0.2, -p.belt + 10.2, p.L * 0.5, 0.5); g.fillStyle = '#10131c'; g.fillRect(p.L - 2.2, -p.gc - 7, 3, 2.4); }, post(g, p) { g.fillStyle = '#10131c'; g.fillRect(p.L - 9, -p.gc - 2.8, 9.4, 2.2); g.fillStyle = '#d4dae8'; g.fillRect(p.L - 8, -p.gc - 2.8, 7, 0.4); g.fillStyle = '#10131c'; g.fillRect(p.L * 0.5 - 1, -p.belt - 4.4, 1.2, 4.4); g.fillStyle = '#c8cfe0'; g.fillRect(p.L - 1.7, -p.hoodTop + 2, 1.4, 0.6); } },
    mx5: { pre(g, p, c) { U.vent(g, p.fw - p.r - 8, -p.belt + 3.6, 5, 2.2, 3); g.fillStyle = '#d4dae8'; g.fillRect(p.bx0 + 0.2, -p.belt - 0.3, 1.1, 0.6); g.fillStyle = shade(c, 0.45); g.beginPath(); g.moveTo(p.bx0 + 12.5, -p.belt - 0.1); g.quadraticCurveTo(p.bx0 + 15.5, -p.belt - 3.2, p.bx0 + 19, -p.belt - 0.1); g.closePath(); g.fill(); }, post(g, p) { U.tips(g, p, 2, 2.6); } },
    ep3: { pre(g, p, c) { U.pillar(g, p, '#0b0d14', 1.2); g.fillStyle = shade(c, 0.9); g.fillRect(p.x3 - 1.5, -p.roofH - 1.2, 4, 1.4); U.crease(g, p, p.belt - 7.5); g.fillStyle = '#c4162a'; g.fillRect(p.L - 12, -p.gc - 4.3, 10, 0.6); U.vent(g, p.fw - p.r - 9, -p.belt + 4.6, 5, 1.8, 3); }, post(g, p) { U.badge(g, p.L - 2, -p.noseH + 5.8, 1.15, '#d21f2e'); U.tips(g, p, 1); } },
    e46m3: { pre(g, p, c) { U.vent(g, p.fw - p.r - 9.5, -p.belt + 3.2, 4.5, 3.2, 4); g.fillStyle = '#2b4cff'; g.fillRect(p.fw - p.r - 9.5, -p.belt + 6.6, 1.5, 0.5); g.fillStyle = '#6a2cff'; g.fillRect(p.fw - p.r - 8, -p.belt + 6.6, 1.5, 0.5); g.fillStyle = '#e02a3a'; g.fillRect(p.fw - p.r - 6.5, -p.belt + 6.6, 1.5, 0.5); U.pillar(g, p, '#0b0d14', 1.2); U.fin(g, p, 0.3); U.crease(g, p, p.belt - 7); }, post(g, p) { U.tips(g, p, 2, 2.4); g.fillStyle = shade('#808898', 1); [[0, 0], [1, 0]].forEach(() => 0); } },
    '997': { pre(g, p, c) { U.vent(g, p.rw + p.r + 2.4, -p.belt + 1.2, 4.5, 4, 5, 1); [p.rw].forEach(w => U.flare(g, p, c, w)); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 0.35; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(1 + i * 2.2, -p.tailH - 0.3); g.lineTo(2 + i * 2.2, -p.tailH + 2.4); g.stroke(); } g.fillStyle = shade(c, 0.5); g.fillRect(0, -p.tailH - 1.4, 7, 1.2); U.crease(g, p, p.belt - 8); }, post(g, p) { U.tips(g, p, 2, 2.6); } },
    clio: { pre(g, p, c) { U.pillar(g, p, '#0b0d14', 1.2); U.roofGlass(g, p); g.fillStyle = '#d6a900'; g.fillRect(p.L - 10, -p.gc - 4.4, 9, 0.7); g.fillStyle = '#0b0d14'; g.fillRect(p.L - 11, -p.gc - 3.7, 10, 0.8); }, post(g, p) { U.badge(g, p.L - 1.1, -p.noseH + 6, 1.0, '#e9edf5'); g.strokeStyle = '#bfe8ff'; g.lineWidth = 0.45; g.beginPath(); g.arc(p.L - 3.8, -p.noseH + 3, 1.7, Math.PI * 0.5, Math.PI * 1.5); g.stroke(); U.tips(g, p, 1); } },
    s2000: { pre(g, p, c) { U.vent(g, p.fw - p.r - 8.5, -p.belt + 3.4, 5, 2.4, 5, 1); g.fillStyle = shade(c, 0.45); g.beginPath(); g.moveTo(p.bx0 + 3, -p.belt - 0.1); g.quadraticCurveTo(p.bx0 + 9, -p.belt - 4.6, p.bx0 + 15, -p.belt - 0.1); g.closePath(); g.fill(); }, post(g, p) { U.tips(g, p, 2, 2.2); g.fillStyle = '#ff3b3b'; g.beginPath(); g.ellipse(1.1, -p.tailH + 2.4, 1.1, 1.5, 0, 0, 6.3); g.fill(); } },
    gt86: { pre(g, p, c) { U.pillar(g, p, '#0b0d14', 1.3); U.vent(g, p.fw - p.r - 9, -p.belt + 3.4, 5, 2.2, 3); g.fillStyle = '#e9edf5'; g.fillRect(p.fw - p.r - 4.2, -p.belt + 1.6, 1.8, 1.0); g.fillStyle = shade(c, 0.5); g.fillRect(0, -p.tailH - 1.4, 5, 1.2); U.crease(g, p, p.belt - 7.5); g.fillStyle = '#c4162a'; g.fillRect(p.L - 11, -p.gc - 4.3, 9.5, 0.5); }, post(g, p) { U.tips(g, p, 2, 2.6); } },
    '350z': { pre(g, p, c) { U.pillar(g, p, '#0b0d14', 1.3); U.vent(g, p.fw - p.r - 9, -p.belt + 3.6, 4, 1.8, 3); g.fillStyle = '#ffa31a'; g.fillRect(p.fw - p.r - 4, -p.belt + 3, 0.9, 0.6); g.fillStyle = '#10131c'; g.fillRect(p.rw + p.r + 1.5, -p.gc - 3.6, p.fw - p.rw - 2 * p.r - 3, 1.8); U.crease(g, p, p.belt - 7.5); }, post(g, p) { U.tips(g, p, 2, 2.5); g.fillStyle = '#ff3b3b'; g.beginPath(); g.moveTo(0, -p.tailH + 0.8); g.lineTo(3.8, -p.tailH + 1.6); g.lineTo(0, -p.tailH + 3.6); g.closePath(); g.fill(); } },
    gti: { pre(g, p, c) { U.pillar(g, p, '#0b0d14', 1.2); U.fin(g, p, 0.5); g.fillStyle = shade('#14161d', 1); g.fillRect(p.x3 - 1.5, -p.roofH - 1.1, 4.5, 1.3); U.crease(g, p, p.belt - 8); }, post(g, p) { g.fillStyle = '#e2202e'; g.fillRect(p.L - 6.4, -p.noseH + 4.1, 5.2, 0.7); g.fillStyle = '#2a2f40'; for (let i = 0; i < 5; i++) g.fillRect(p.L - 8 + i * 1.6, -p.gc - 3.6, 0.4, 1.6); U.tips(g, p, 2, 2.8); } },
    rs280: { pre(g, p, c) { U.pillar(g, p, '#0b0d14', 1.2); g.fillStyle = '#14161d'; g.fillRect(p.x3 - 1.5, -p.roofH - 1.1, 4.5, 1.3); U.crease(g, p, p.belt - 8); g.fillStyle = '#10131c'; g.fillRect(p.L - 11, -p.gc - 4.4, 10, 1.1); g.fillStyle = '#e8ecf5'; g.fillRect(p.L - 11, -p.gc - 4.6, 10, 0.3); }, post(g, p) { g.strokeStyle = '#bfe8ff'; g.lineWidth = 0.45; g.beginPath(); g.arc(p.L - 3.6, -p.noseH + 3.2, 1.8, Math.PI * 0.5, Math.PI * 1.5); g.stroke(); U.tips(g, p, 1, 2); g.fillStyle = '#c4162a'; g.fillRect(2.4, -p.gc - 3.6, 4, 0.6); } },
    supra: { pre(g, p, c) { U.pillar(g, p, '#0b0d14', 1.3); g.fillStyle = 'rgba(255,255,255,.28)'; [0.3, 0.62].forEach(f => { g.beginPath(); g.ellipse(p.x3 + (p.xWt - p.x3) * f, -p.roofH + 0.7, 3.2, 0.5, 0, 0, 6.3); g.fill(); }); U.vent(g, p.fw - p.r - 11, -p.belt + 3.2, 7, 3.4, 4, 1); g.fillStyle = '#06070b'; g.beginPath(); g.moveTo(p.rw + p.r + 2, -p.belt + 3); g.lineTo(p.rw + p.r + 9, -p.belt + 6); g.lineTo(p.rw + p.r + 2, -p.belt + 7.4); g.closePath(); g.fill(); g.fillStyle = shade(c, 0.5); g.fillRect(0, -p.tailH - 1.7, 6, 1.4); U.crease(g, p, p.belt - 8); }, post(g, p) { U.tips(g, p, 2, 2.8); g.fillStyle = '#ff3b3b'; g.fillRect(0, -p.tailH + 0.8, 4.6, 0.9); } },
  };

  DET._sport = { pre(g, p, c) { U.pillar(g, p, '#0b0d14', 1.25); U.crease(g, p, p.belt - 8); if (p.t === 'wagon') { g.fillStyle = '#c8cfe0'; g.fillRect(p.x3 + 1, -p.roofH - 1.1, p.xWt - p.x3 - 2, 0.8); } }, post(g, p) { U.tips(g, p, 2, 2.8); } };
  DET.rs6 = { pre(g, p, c) { U.flare(g, p, c, p.rw); U.flare(g, p, c, p.fw); DET._sport.pre(g, p, c); }, post(g, p) { U.tips(g, p, 2, 3); } };
  DET.r8 = { pre(g, p, c) { U.pillar(g, p, '#0b0d14', 1.2); U.vent(g, p.rw + p.r + 1.6, -p.belt + 3, 8, 5.5, 5, 1); U.crease(g, p, p.belt - 7); }, post(g, p) { U.tips(g, p, 2, 2.6); g.fillStyle = '#ff3b3b'; g.fillRect(0, -p.tailH + 1.2, 4.2, 0.8); } };
  DET.gtr = { pre(g, p, c) { DET._sport.pre(g, p, c); U.vent(g, p.fw - p.r - 9, -p.belt + 3.2, 5, 2.4, 4); }, post(g, p) { U.tips(g, p, 2, 2.6); [0, 1].forEach(i => { g.fillStyle = '#ff2a2a'; g.beginPath(); g.arc(1.4, -p.tailH + 2.2 + i * 3.6, 1.35, 0, 6.3); g.fill(); }); } };
  DET.t992 = { pre(g, p, c) { U.pillar(g, p, '#0b0d14', 1.3); U.vent(g, p.rw + p.r + 2.4, -p.belt + 1.2, 4.5, 4, 5, 1); U.flare(g, p, c, p.rw); U.crease(g, p, p.belt - 8); }, post(g, p) { U.tips(g, p, 2, 2.6); g.fillStyle = '#ff3b3b'; g.fillRect(0, -p.tailH + 1.6, 6, 0.9); } };
  ['m3f80', 'm340i', 'm2', 'm3g80', 'm5f90'].forEach(id => { DET[id] = { pre(g, p, c) { DET._sport.pre(g, p, c); U.vent(g, p.fw - p.r - 9.5, -p.belt + 3.2, 4.5, 3.2, 4); if (id !== 'm340i') { g.fillStyle = '#2b4cff'; g.fillRect(p.fw - p.r - 9.5, -p.belt + 6.6, 1.5, 0.5); g.fillStyle = '#6a2cff'; g.fillRect(p.fw - p.r - 8, -p.belt + 6.6, 1.5, 0.5); g.fillStyle = '#e02a3a'; g.fillRect(p.fw - p.r - 6.5, -p.belt + 6.6, 1.5, 0.5); } }, post(g, p) { U.tips(g, p, id === 'm340i' ? 2 : 4 > 2 ? 2 : 2, 2.8); } }; });

  /* o : { wheelA, running, speed } ; dessine en unites voiture (22 par metre), origine au sol a l'arriere */
  function draw(g, car, o) {
    const p = profile(car), pts = p.pts, col = car.color, r = p.r, gc = p.gc, L = p.L, open = p.t === 'open';
    const lineJoin = g.lineJoin; g.lineJoin = 'round';
    const rad = open ? [1.6, 2, 3, 2, 3, 2, 2, 3, 5, 3.5, 3, 1.5] : p.t === 'van' ? [1.5, 2, 3, 3, 4, 7, 4, 3, 3, 1.5] : [1.5, 2, 3.5, 5, 7, 7, 5, 3.5, 3, 1.5];
    const top = -p.H;
    // --- carrosserie : degrade vertical
    rpath(g, pts, rad);
    g.fillStyle = lin(g, 0, top, 0, -gc, [[0, shade(col, 1.45)], [0.28, shade(col, 1.18)], [0.55, col], [0.78, shade(col, 0.8)], [1, shade(col, 0.5)]]); g.fill();
    g.save(); rpath(g, pts, rad); g.clip();
    // epaule lumineuse + creux de porte
    const bl = -p.belt, by = bl + (open ? 2.2 : 5.2);
    g.fillStyle = lin(g, 0, 0, L, 0, [[0, 'rgba(255,255,255,0)'], [0.12, 'rgba(255,255,255,.34)'], [0.8, 'rgba(255,255,255,.28)'], [1, 'rgba(255,255,255,0)']]); g.fillRect(0, by, L, 0.9);
    g.fillStyle = lin(g, 0, by + 1, 0, by + 8, [[0, 'rgba(0,0,0,.28)'], [1, 'rgba(0,0,0,0)']]); g.fillRect(2, by + 0.9, L - 4, 7);
    // reflet glossy diagonal
    g.fillStyle = 'rgba(255,255,255,.10)'; g.beginPath(); g.moveTo(L * 0.28, top); g.lineTo(L * 0.4, top); g.lineTo(L * 0.22, -gc); g.lineTo(L * 0.1, -gc); g.closePath(); g.fill();
    // jupe laterale
    g.fillStyle = lin(g, 0, -gc - 3, 0, -gc, [[0, shade(col, 0.45)], [1, '#06070b']]); g.fillRect(0, -gc - 3, L, 3);
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(4, -gc - 3, L - 8, 0.4);
    // pare-chocs (plastique)
    g.fillStyle = lin(g, 0, -gc - 6, 0, -gc, [[0, shade(col, 0.7)], [1, shade(col, 0.4)]]); g.fillRect(L - 9, -gc - 6, 9, 6); g.fillRect(0, -gc - 5.5, 7, 5.5);
    // decors
    if (p.stripe) { g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(4, -gc - 8.4, L - 8, 1.1); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(4, -gc - 7.3, L - 8, 0.35); }
    if (p.stripe2) { g.fillStyle = '#d63a3a'; g.fillRect(4, -gc - 8, L - 8, 1.6); g.fillStyle = '#1b2a6b'; g.fillRect(4, -gc - 10.4, L - 8, 1); }
    g.restore();
    // contour fin
    rpath(g, pts, rad); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 0.35; g.stroke();
    // toit : liseret clair
    if (!open && !p.vanGlass) { g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 0.55; g.beginPath(); g.moveTo(p.x3 + 4, -p.roofH + 0.4); g.lineTo(p.xWt - 3, -p.roofH + 0.4); g.stroke(); }
    // capot : pli + ouverture
    const hp = pts[open ? 8 : 6], np = pts[open ? 9 : 7];
    g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(hp[0] + 2, hp[1] + 1.3); g.lineTo(np[0] - 2, np[1] + 1.6); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 0.4; g.beginPath(); g.moveTo(hp[0] + 3, hp[1] + 0.5); g.lineTo(np[0] - 3, np[1] + 0.8); g.stroke();
    if (p.scoop) { g.fillStyle = '#080a11'; g.beginPath(); g.moveTo(hp[0] + (np[0] - hp[0]) * 0.3, hp[1] + (np[1] - hp[1]) * 0.3 + 0.2); g.lineTo(hp[0] + (np[0] - hp[0]) * 0.3 + 9, hp[1] + (np[1] - hp[1]) * 0.3 + 1.1); g.lineTo(hp[0] + (np[0] - hp[0]) * 0.3 + 8, hp[1] + (np[1] - hp[1]) * 0.3 + 2); g.lineTo(hp[0] + (np[0] - hp[0]) * 0.3 - 0.5, hp[1] + (np[1] - hp[1]) * 0.3 + 1.4); g.closePath(); g.fill(); }
    // --- vitres
    p.glass.forEach(gl => {
      rpath(g, gl, [1.4, 2.2, 2.2, 1.4]);
      g.fillStyle = lin(g, 0, Math.min(...gl.map(q => q[1])), 0, Math.max(...gl.map(q => q[1])), [[0, '#e3f4ff'], [0.45, '#8fbfe6'], [1, '#2d4666']]); g.fill();
      g.save(); rpath(g, gl, [1.4, 2.2, 2.2, 1.4]); g.clip();
      const gx = Math.min(...gl.map(q => q[0])), gw = Math.max(...gl.map(q => q[0])) - gx, gy = Math.min(...gl.map(q => q[1])), gh = Math.max(...gl.map(q => q[1])) - gy;
      g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(gx + gw * 0.25, gy); g.lineTo(gx + gw * 0.42, gy); g.lineTo(gx + gw * 0.2, gy + gh); g.lineTo(gx + gw * 0.05, gy + gh); g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(gx + gw * 0.5, gy); g.lineTo(gx + gw * 0.56, gy); g.lineTo(gx + gw * 0.36, gy + gh); g.lineTo(gx + gw * 0.3, gy + gh); g.closePath(); g.fill();
      g.restore();
      rpath(g, gl, [1.4, 2.2, 2.2, 1.4]); g.strokeStyle = '#06080e'; g.lineWidth = 0.6; g.stroke();
    });
    // joint chrome sous la vitre
    if (!open) { g.strokeStyle = '#d6dcea'; g.lineWidth = 0.45; g.beginPath(); g.moveTo(p.bx0 + 1.4, -p.belt + 0.55); g.lineTo(p.bx1 - 1.2, -p.belt + 0.55); g.stroke(); }
    // --- montants, portieres, poignees
    const y0 = -p.belt, yb = -gc - 3;
    if (!open && !p.vanGlass) {
      const g4 = p.glass[0], xs = p.doors === 4 ? [(g4[0][0] + g4[3][0]) / 2 - 1, p.xC - 4, p.xD + 3] : [p.xC - 3, p.xD + 4];
      g.strokeStyle = '#06080e'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(xs[0] + 2, -p.roofH + 2.4); g.lineTo(xs[0] + 2.4, y0 + 0.2); g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 0.35;
      xs.forEach(x => { g.beginPath(); g.moveTo(x + 1.6, y0 + 0.4); g.quadraticCurveTo(x + 1.1, (y0 + yb) / 2, x + 1.3, yb); g.stroke(); });
      xs.forEach((x, i) => { if (i < xs.length - 1) { g.fillStyle = '#e4e9f4'; g.fillRect(x + 4.6, y0 + 3.4, 3, 0.8); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + 4.6, y0 + 4.2, 3, 0.35); } });
    }
    if (p.vanGlass) {
      g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 0.4; [L * 0.72, L * 0.35, L * 0.1].forEach(x => { g.beginPath(); g.moveTo(x, y0); g.lineTo(x - 0.5, yb); g.stroke(); });
      g.fillStyle = '#e4e9f4'; g.fillRect(L * 0.76, y0 + 6.4, 3, 0.8);
    }
    // retroviseur
    const mx = open ? p.bx1 - 4 : p.xC - 1.8;
    g.fillStyle = lin(g, 0, -p.belt - 1, 0, -p.belt + 2, [[0, shade(col, 1.2)], [1, shade(col, 0.6)]]); rpath(g, [[mx, -p.belt - 0.9], [mx + 3.4, -p.belt - 0.6], [mx + 3.2, -p.belt + 1.8], [mx + 0.3, -p.belt + 1.6]], [1, 1, 1, 1]); g.fill();
    if (open) {
      // siege, volant, pilote
      g.fillStyle = lin(g, 0, -p.belt, 0, -p.belt + 3, [[0, '#1a1e2b'], [1, '#07080d']]); rpath(g, [[p.cock[0], -p.belt - 0.1], [p.cock[1], -p.belt - 0.1], [p.cock[1] - 3, -p.belt + 3], [p.cock[0] + 2, -p.belt + 3]], [0.3, 0.3, 0.3, 0.3]); g.fill();
      g.fillStyle = lin(g, 0, -p.belt - 6, 0, -p.belt, [[0, '#3a4058'], [1, '#161a26']]); rpath(g, [[p.xa - 14.2, -p.belt - 6], [p.xa - 10.4, -p.belt - 6], [p.xa - 10.4, -p.belt], [p.xa - 14.2, -p.belt]], [1.2, 1.2, 0.3, 0.3]); g.fill();
      g.fillStyle = '#e9b78e'; g.beginPath(); g.arc(p.xa - 11.9, -p.belt - 8, 2.4, 0, 6.3); g.fill();
      g.fillStyle = '#3b2a1e'; g.beginPath(); g.arc(p.xa - 12.4, -p.belt - 8.7, 2.5, Math.PI * 0.95, Math.PI * 1.95); g.fill();
      g.strokeStyle = '#e9b78e'; g.lineWidth = 0.9; g.lineCap = 'round'; g.beginPath(); g.moveTo(p.xa - 10.6, -p.belt - 4.4); g.lineTo(p.xa - 6.4, -p.belt - 3.6); g.stroke(); g.lineCap = 'butt';
      g.strokeStyle = '#0b0d14'; g.lineWidth = 0.9; g.beginPath(); g.moveTo(p.xa - 6.2, -p.belt - 5.6); g.lineTo(p.xa - 5.3, -p.belt - 2.4); g.stroke();
      g.fillStyle = lin(g, 0, -p.belt - 3, 0, -p.belt, [[0, shade(col, 1.1)], [1, shade(col, 0.6)]]); rpath(g, [[p.bx0 + 1.4, -p.belt - 3.2], [p.bx0 + 6, -p.belt - 3.2], [p.bx0 + 6, -p.belt], [p.bx0 + 1.4, -p.belt]], [1.8, 1.8, 0.2, 0.2]); g.fill();
      g.fillStyle = lin(g, 0, -p.belt - 2.4, 0, -p.belt, [[0, shade(col, 1.1)], [1, shade(col, 0.6)]]); rpath(g, [[p.bx0 + 8, -p.belt - 2.6], [p.bx0 + 12, -p.belt - 2.6], [p.bx0 + 12, -p.belt], [p.bx0 + 8, -p.belt]], [1.5, 1.5, 0.2, 0.2]); g.fill();
    }
    // benne, galerie
    if (p.bed) { const bx = (p.x3 || 0) + 4; g.fillStyle = lin(g, 0, -p.tailH - 1, 0, -p.tailH + 3, [[0, shade(col, 0.7)], [1, '#080a10']]); g.fillRect(1.6, -p.tailH - 0.5, bx - 3, 3); g.fillStyle = '#d4dae8'; g.fillRect(bx - 0.6, -p.tailH - 0.6, 1.1, 2.4); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(1.8, -p.tailH - 0.5, bx - 3.4, 0.4); }
    if (p.rack) { g.fillStyle = '#1a1e2c'; g.fillRect(p.x3 + 1, -p.roofH - 2.1, p.xWt - p.x3 - 1, 1); g.fillRect(p.x3 + 3, -p.roofH - 2.1, 0.7, 2); g.fillRect(p.xWt - 4, -p.roofH - 2.1, 0.7, 2); }
    // aileron, diffuseur
    if (p.wing === 1) { g.fillStyle = lin(g, 0, -p.tailH - 3, 0, -p.tailH, [[0, shade(col, 0.9)], [1, shade(col, 0.4)]]); rpath(g, [[-0.8, -p.tailH - 2.8], [7, -p.tailH - 2.3], [7, -p.tailH - 0.9], [-0.8, -p.tailH - 0.9]], [0.8, 0.8, 0.4, 0.4]); g.fill(); }
    if (p.wing === 2) { g.fillStyle = '#10131f'; g.fillRect(2, -p.tailH - 5.6, 1.1, 5); g.fillRect(9, -p.tailH - 5.6, 1.1, 5); g.fillStyle = lin(g, 0, -p.tailH - 8, 0, -p.tailH - 6, [[0, shade(col, 1.1)], [1, shade(col, 0.5)]]); rpath(g, [[-0.8, -p.tailH - 7.8], [12.5, -p.tailH - 7.8], [12.5, -p.tailH - 5.9], [-0.8, -p.tailH - 5.9]], [1, 1, 0.5, 0.5]); g.fill(); }
    if (p.diffuser) { g.fillStyle = '#06070b'; g.fillRect(1.2, -gc - 4.2, 10, 2.6); g.fillStyle = '#2a2f40'; for (let i = 0; i < 4; i++) g.fillRect(2.4 + i * 2.4, -gc - 4.2, 0.35, 2.6); }
    // lisere des ailes (arches)
    [p.rw, p.fw].forEach(wx => { g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 0.4; g.beginPath(); g.arc(wx, -r, r + 2.0, Math.PI * 1.04, Math.PI * 1.96); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 0.5; g.beginPath(); g.arc(wx, -r, r + 1.6, Math.PI * 1.0, Math.PI * 2.0); g.stroke(); });
    // roues
    const D = DET[car.id] || DET._sport; if (D && D.pre) D.pre(g, p, col, o);
    wheel(g, p.rw, r, o.wheelA || 0, o.speed || 0, p.wh); wheel(g, p.fw, r, o.wheelA || 0, o.speed || 0, p.wh);
    // --- phares
    const hy = -p.noseH + (p.head === 'round' ? 2.8 : 1.9), lensG = (x0, y0, w, h) => lin(g, x0, y0, x0 + w, y0 + h, [[0, '#ffffff'], [0.6, '#fff1b0'], [1, '#c9a93a']]);
    g.fillStyle = '#05060a';
    if (p.head === 'round' || p.head === 'round2') { g.beginPath(); g.arc(L - 3.8, hy + 0.9, 2.5, 0, 6.3); g.fill(); g.fillStyle = lensG(L - 6, hy - 1, 4, 4); g.beginPath(); g.arc(L - 3.8, hy + 0.9, 2, 0, 6.3); g.fill(); g.strokeStyle = '#8f98b0'; g.lineWidth = 0.3; g.beginPath(); g.arc(L - 3.8, hy + 0.9, 2.3, 0, 6.3); g.stroke(); }
    else if (p.head === 'claw') { rpath(g, [[L - 9, hy - 0.2], [L - 0.8, hy + 0.3], [L - 0.8, hy + 3.4], [L - 4, hy + 3.2], [L - 6.5, hy + 1.8]], [1, 1, 1, 1, 1]); g.fill(); g.fillStyle = lensG(L - 8.2, hy, 7, 3); rpath(g, [[L - 8.2, hy + 0.2], [L - 1.4, hy + 0.5], [L - 1.4, hy + 2.8], [L - 4.2, hy + 2.7], [L - 6.4, hy + 1.6]], [0.7, 0.7, 0.7, 0.7, 0.7]); g.fill(); g.fillStyle = '#a8d8ff'; g.fillRect(L - 8, hy - 0.1, 7, 0.4); }
    else if (p.head === 'rect') { rpath(g, [[L - 6, hy + 0.8], [L - 0.6, hy + 0.8], [L - 0.6, hy + 4.8], [L - 6, hy + 4.8]], [1, 1, 1, 1]); g.fill(); g.fillStyle = lensG(L - 5.4, hy + 1.2, 4, 3.4); g.fillRect(L - 5.4, hy + 1.2, 4.4, 3.2); }
    else if (p.head === 'led') { rpath(g, [[L - 9, hy - 0.2], [L - 0.6, hy + 0.3], [L - 0.6, hy + 3], [L - 9, hy + 2.4]], [1, 1, 1, 1]); g.fill(); g.fillStyle = lensG(L - 8.2, hy + 0.2, 7, 2); g.fillRect(L - 8.2, hy + 0.3, 7.2, 1.9); g.fillStyle = '#9fdcff'; g.fillRect(L - 8.4, hy - 0.05, 7.6, 0.5); }
    else { rpath(g, [[L - 8, hy], [L - 0.7, hy + 0.5], [L - 0.7, hy + 2.8], [L - 8, hy + 2]], [1, 1, 1, 1]); g.fill(); g.fillStyle = lensG(L - 7.4, hy + 0.3, 6, 2); g.fillRect(L - 7.2, hy + 0.4, 6.4, 1.7); }
    if (o.running) { const bm = g.createLinearGradient(L, 0, L + 20, 0); bm.addColorStop(0, 'rgba(255,246,194,.32)'); bm.addColorStop(1, 'rgba(255,246,194,0)'); g.fillStyle = bm; g.beginPath(); g.moveTo(L - 1, hy); g.lineTo(L + 20, hy - 6); g.lineTo(L + 20, hy + 11); g.lineTo(L - 1, hy + 2.4); g.closePath(); g.fill(); }
    // calandre et prises d'air
    const gy = -p.noseH + 4.2;
    if (p.grille === 'kidney') { [[L - 3.6, 1.8], [L - 6.2, 1.8]].forEach(k => { g.fillStyle = '#07080d'; rpath(g, [[k[0], gy], [k[0] + k[1], gy], [k[0] + k[1], gy + 3.2], [k[0], gy + 3.2]], [0.6, 0.6, 0.9, 0.9]); g.fill(); g.strokeStyle = '#c9d0e0'; g.lineWidth = 0.3; g.stroke(); }); }
    else if (p.grille === 'single') { g.fillStyle = '#07080d'; rpath(g, [[L - 6, gy - 0.4], [L - 0.9, gy - 0.4], [L - 1.2, gy + 3.8], [L - 5.8, gy + 3.8]], [0.8, 0.8, 1, 1]); g.fill(); g.strokeStyle = '#c9d0e0'; g.lineWidth = 0.35; g.stroke(); g.strokeStyle = '#6e7690'; g.lineWidth = 0.3; for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(L - 5.6, gy - 0.4 + i); g.lineTo(L - 1.3, gy - 0.4 + i); g.stroke(); } }
    else if (p.grille === 'bar') { g.fillStyle = '#0c0e16'; g.fillRect(L - 4, gy - 1.6, 3.2, 6.2); g.fillStyle = lin(g, 0, 0, 0, 1, [[0, '#f2f5fb'], [1, '#8d96ab']]); g.fillRect(L - 4, gy + 0.3, 3.2, 1.1); }
    g.fillStyle = '#06070b'; rpath(g, [[L - 9.4, -gc - 4.2], [L - 0.6, -gc - 4.2], [L - 0.9, -gc - 1.6], [L - 8.6, -gc - 1.6]], [0.6, 0.6, 0.6, 0.6]); g.fill();
    g.fillStyle = '#ffe28a'; g.fillRect(L - 1.9, -gc - 7.2, 1.3, 1.4);
    // feux arriere
    const ty = -p.tailH + (p.t === 'van' ? 4 : 1.2), tl = lin(g, 0, ty, 0, ty + 3, [[0, o.running ? '#ff6a5a' : '#c04040'], [1, o.running ? '#c20f1a' : '#6e1318']]);
    g.fillStyle = tl;
    if (p.lite === 'claw') { rpath(g, [[-0.4, ty], [2.4, ty], [3.8, ty + 1.2], [2.2, ty + 3.8], [-0.4, ty + 3.8]], [0.5, 0.5, 0.5, 0.5, 0.5]); g.fill(); }
    else if (p.lite === 'bar') { rpath(g, [[-0.4, ty + 0.2], [3.8, ty + 0.2], [3.8, ty + 1.4], [2.2, ty + 3], [-0.4, ty + 3]], [0.4, 0.4, 0.4, 0.4, 0.4]); g.fill(); }
    else { rpath(g, [[-0.4, ty], [2.6, ty], [2.6, ty + 3], [-0.4, ty + 3]], [0.5, 0.5, 0.5, 0.5]); g.fill(); }
    if (o.running) { g.fillStyle = 'rgba(255,70,60,.28)'; g.beginPath(); g.arc(1, ty + 1.6, 5, 0, 6.3); g.fill(); }
    // echappement
    g.fillStyle = lin(g, 0, -gc - 2.4, 0, -gc, [[0, '#f0f3fa'], [0.5, '#8f98ae'], [1, '#444a5e']]); rpath(g, [[-2.4, -gc - 2.3], [1.2, -gc - 2.3], [1.2, -gc - 0.2], [-2.4, -gc - 0.2]], [0.8, 0.3, 0.3, 0.8]); g.fill();
    g.fillStyle = '#05060a'; g.fillRect(-2.2, -gc - 1.9, 0.9, 1.5);
    if (D && D.post) D.post(g, p, col, o);
    g.lineJoin = lineJoin;
  }
  root.TLCars = { profile, draw, shade, PR, PXM };
})(typeof self !== 'undefined' ? self : this);
