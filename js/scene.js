/* TuneLab - dessin : scene pixel art du banc, jauges, courbes, vue 3D des cartes. Aucune logique de jeu. */
(function (root) {
  'use strict';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  /* ------------------------------------------------------------ scene pixel art (grille logique 512x224) */
  const LW = 512, LH = 224, GY = 176, X0 = 98;
  const BODY = {};
  const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) & 255;

  /* voiture -> sprite pixel-art : rendu vectoriel a l'echelle de la grille, alpha seuille, couleurs reduites, contour sombre */
  const spr = document.createElement('canvas'), sg = spr.getContext('2d', { willReadFrequently: true });
  function carSprite(car, s, o, levels) {
    const p = TLCars.profile(car), M = 6, w = Math.ceil(p.L * s) + 2 * M + 8, h = Math.ceil((p.H + 6) * s) + 2 * M;
    if (spr.width !== w || spr.height !== h) { spr.width = w; spr.height = h; }
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, w, h);
    sg.setTransform(s, 0, 0, s, M + 3, h - M);
    TLCars.draw(sg, car, o);
    sg.setTransform(1, 0, 0, 1, 0, 0);
    const id = sg.getImageData(0, 0, w, h), d = id.data, n = levels || 9, q = 255 / (n - 1), mask = new Uint8Array(w * h);
    for (let i = 0, k = 0; i < d.length; i += 4, k++) {
      if (d[i + 3] < 120) { d[i + 3] = 0; continue; }
      mask[k] = 1; d[i + 3] = 255;
      d[i] = Math.round(d[i] / q) * q; d[i + 1] = Math.round(d[i + 1] / q) * q; d[i + 2] = Math.round(d[i + 2] / q) * q;
    }
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const k = y * w + x; if (mask[k]) continue;
      if (mask[k - 1] || mask[k + 1] || mask[k - w] || mask[k + w]) { const i = k * 4; d[i] = 8; d[i + 1] = 10; d[i + 2] = 17; d[i + 3] = 255; }
    }
    sg.putImageData(id, 0, 0);
    return { cv: spr, ox: M + 3, oy: h - M, w, h };
  }

  function makeScene(canvas) {
    const off = document.createElement('canvas'); off.width = LW; off.height = LH;
    const g = off.getContext('2d'), ctx = canvas.getContext('2d');
    const parts = []; let wheelA = 0, rollA = 0;
    const bg = document.createElement('canvas'); bg.width = LW; bg.height = LH; const b = bg.getContext('2d');
    // mur de briques : bleu-vert a gauche, violet a droite
    b.fillStyle = '#060913'; b.fillRect(0, 0, LW, LH);
    for (let y = 0, row = 0; y < GY; y += 8, row++) for (let x = row % 2 ? -10 : 0; x < LW; x += 20) {
      const t = (x + 10) / LW, j = hash(x + 99, y) / 255 * 9 - 4;
      const r = 14 + t * 34 + j, gg = 40 - t * 20 + j, bb = 50 + t * 6 + j;
      b.fillStyle = `rgb(${r | 0},${gg | 0},${bb | 0})`; b.fillRect(x + 1, y + 1, 18, 6);
      b.fillStyle = 'rgba(255,255,255,.05)'; b.fillRect(x + 1, y + 1, 18, 1);
    }
    b.globalCompositeOperation = 'lighter';
    let gr = b.createRadialGradient(170, 54, 10, 170, 54, 230); gr.addColorStop(0, 'rgba(20,140,160,.38)'); gr.addColorStop(1, 'rgba(20,140,160,0)'); b.fillStyle = gr; b.fillRect(0, 0, LW, GY);
    gr = b.createRadialGradient(400, 54, 10, 400, 54, 220); gr.addColorStop(0, 'rgba(210,40,140,.40)'); gr.addColorStop(1, 'rgba(210,40,140,0)'); b.fillStyle = gr; b.fillRect(0, 0, LW, GY);
    b.globalCompositeOperation = 'source-over';
    gr = b.createLinearGradient(0, GY - 30, 0, GY); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.55)'); b.fillStyle = gr; b.fillRect(0, GY - 30, LW, 30);
    // tuyauterie
    gr = b.createLinearGradient(0, 4, 0, 14); gr.addColorStop(0, '#5a6074'); gr.addColorStop(0.45, '#2c3142'); gr.addColorStop(1, '#171a26'); b.fillStyle = gr; b.fillRect(0, 4, LW, 10);
    for (let x = 30; x < LW; x += 110) { b.fillStyle = '#7a3a1a'; b.fillRect(x, 2, 5, 14); b.fillStyle = '#c9731a'; b.fillRect(x, 2, 5, 2); }
    gr = b.createLinearGradient(290, 0, 304, 0); gr.addColorStop(0, '#2c3142'); gr.addColorStop(0.5, '#6a7088'); gr.addColorStop(1, '#1b1e2c'); b.fillStyle = gr; b.fillRect(290, 14, 14, 52); b.fillStyle = '#161923'; b.fillRect(288, 62, 18, 5);
    // panneau DYNO BAY
    b.fillStyle = '#2a2f45'; b.fillRect(16, 124, 3, GY - 124); b.fillRect(78, 124, 3, GY - 124);
    b.fillStyle = '#7a3c0a'; b.fillRect(8, 90, 80, 44); b.fillStyle = '#c9731a'; b.fillRect(10, 92, 76, 40); b.fillStyle = '#f08a24'; b.fillRect(12, 94, 72, 36);
    b.fillStyle = '#4a2208'; b.font = '800 15px "Saira Condensed","Arial Narrow",sans-serif'; b.textBaseline = 'alphabetic'; b.fillText('DYNO', 22, 114); b.font = '700 13px "Saira Condensed","Arial Narrow",sans-serif'; b.fillText('BAY 01', 22, 128);
    [[12, 94], [80, 94], [12, 126], [80, 126]].forEach(q => { b.fillStyle = '#4a2208'; b.fillRect(q[0], q[1], 2, 2); });
    // extincteur
    b.fillStyle = '#7a1414'; b.fillRect(24, 140, 12, 36); b.fillStyle = '#e03a3a'; b.fillRect(25, 141, 8, 34); b.fillStyle = '#ff8a8a'; b.fillRect(26, 143, 2, 30);
    b.fillStyle = '#141720'; b.fillRect(26, 134, 8, 6); b.fillStyle = '#9aa3b8'; b.fillRect(27, 131, 6, 3); b.fillRect(34, 133, 5, 2);
    b.fillStyle = '#e9edf5'; b.fillRect(26, 152, 6, 8);
    // ventilateur
    b.fillStyle = '#0a0d18'; b.fillRect(330, 66, 52, 52); b.strokeStyle = '#2a3150'; b.lineWidth = 2; b.strokeRect(331, 67, 50, 50);
    b.fillStyle = '#111628'; b.beginPath(); b.arc(356, 92, 21, 0, 6.3); b.fill();
    for (let k = 0; k < 4; k++) { b.save(); b.translate(356, 92); b.rotate(k * 1.5708 + 0.5); b.fillStyle = '#2a3150'; b.beginPath(); b.moveTo(0, 0); b.quadraticCurveTo(14, -17, 4, -20); b.quadraticCurveTo(-4, -8, 0, 0); b.fill(); b.fillStyle = '#3a4472'; b.fillRect(2, -16, 2, 8); b.restore(); }
    b.fillStyle = '#0a0d18'; b.beginPath(); b.arc(356, 92, 4, 0, 6.3); b.fill();
    // coffre a outils
    b.fillStyle = '#4a1010'; b.fillRect(420, 130, 92, 46); b.fillStyle = '#c42626'; b.fillRect(422, 132, 88, 42); b.fillStyle = '#e04646'; b.fillRect(422, 132, 88, 3);
    for (let i = 0; i < 4; i++) { b.fillStyle = '#7a1414'; b.fillRect(424, 139 + i * 9.5, 84, 1.5); b.fillStyle = '#d9dde8'; b.fillRect(458, 142 + i * 9.5, 16, 2); b.fillStyle = '#9a1a1a'; b.fillRect(424, 140 + i * 9.5, 84, 1); }
    b.fillStyle = '#242a45'; b.fillRect(418, 126, 96, 5); b.fillStyle = '#3a4472'; b.fillRect(418, 126, 96, 1);
    b.fillStyle = '#ffd24a'; b.fillRect(430, 118, 12, 8); b.fillStyle = '#b8c0d8'; b.fillRect(470, 112, 3, 14); b.fillRect(478, 116, 3, 10);
    // sol beton
    gr = b.createLinearGradient(0, GY, 0, LH); gr.addColorStop(0, '#10152a'); gr.addColorStop(1, '#05070e'); b.fillStyle = gr; b.fillRect(0, GY, LW, LH - GY);
    b.fillStyle = '#243066'; b.fillRect(0, GY, LW, 2); b.fillStyle = '#080b16'; b.fillRect(0, GY + 2, LW, 1);
    for (let x = 0; x < LW; x += 44) { b.fillStyle = 'rgba(60,80,170,.18)'; b.fillRect(x, GY + 6, 26, 1); b.fillRect(x + 12, GY + 22, 30, 1); }
    // bandes de securite au premier plan
    for (let x = -16; x < LW + 16; x += 16) { b.fillStyle = '#e9a400'; b.beginPath(); b.moveTo(x, LH); b.lineTo(x + 8, LH); b.lineTo(x + 16, LH - 8); b.lineTo(x + 8, LH - 8); b.closePath(); b.fill(); }
    b.fillStyle = '#05070e'; b.fillRect(0, LH - 10, LW, 2);

    function monitor(st, t) {
      const x = 440, y = 92, w = 60, h = 30;
      g.fillStyle = '#05070f'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = '#061418'; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(40,180,90,.18)'; for (let i = 1; i < 4; i++) g.fillRect(x, y + i * 7.5, w, 1); for (let i = 1; i < 6; i++) g.fillRect(x + i * 10, y, 1, h);
      const run = st.rpm > 0 ? Math.min(1, st.rpm / 5000) : 0.12; g.strokeStyle = '#33e07a'; g.lineWidth = 1.6; g.beginPath();
      for (let i = 0; i <= 46; i++) { const u = i / 46, v = Math.sin(u * 7 + t * 0.004 * (0.4 + run)) * 0.22 + Math.min(u * 1.5, 1) * run * 0.62; g.lineTo(x + 3 + u * (w - 6), y + h - 4 - clamp(v, 0, 1) * (h - 9)); }
      g.stroke(); g.fillStyle = '#05070f'; g.fillRect(x + 22, y + h + 2, 16, 3);
    }
    function render(car, st, t) {
      g.imageSmoothingEnabled = false;
      g.drawImage(bg, 0, 0);
      // neons (scintillement)
      const fl = 0.8 + 0.2 * Math.sin(t * 0.006), fl2 = 0.85 + 0.15 * Math.sin(t * 0.0047 + 1);
      g.fillStyle = `rgba(150,245,255,${fl})`; g.fillRect(110, 36, 190, 3); g.fillStyle = `rgba(30,227,255,${0.14 * fl})`; g.fillRect(104, 39, 202, 24);
      g.fillStyle = `rgba(255,130,200,${fl2})`; g.fillRect(330, 40, 124, 3); g.fillStyle = `rgba(255,45,149,${0.14 * fl2})`; g.fillRect(324, 43, 136, 26);
      monitor(st, t);
      const o = TLCars.profile(car), s = Math.min(3.2, 308 / o.L, 118 / o.H), rx = X0 + o.rw * s, fx = X0 + o.fw * s;
      const bob = st.rpm > 0 ? Math.sin(t * 0.04 * (1 + st.rpm / 4000)) * 0.6 * Math.min(1, st.rpm / 4000) : 0;
      // plateforme de banc : socle, bande de securite, sangles
      const px0 = X0 - 26, px1 = X0 + o.L * s + 26;
      g.fillStyle = '#0a0d17'; g.fillRect(px0, GY + 1, px1 - px0, 12); g.fillStyle = '#242c4a'; g.fillRect(px0, GY + 1, px1 - px0, 2);
      for (let x = px0 + 4; x < px1 - 6; x += 12) { g.fillStyle = '#e9a400'; g.fillRect(x, GY + 8, 6, 3); g.fillStyle = '#10131c'; g.fillRect(x + 6, GY + 8, 6, 3); }
      // fosse + rouleaux sous la roue arriere
      rollA += st.rpm / 30000 * 3;
      g.fillStyle = '#04060b'; g.fillRect(rx - 30, GY, 60, 14);
      [-12, 12].forEach(dx => { const gx = g.createLinearGradient(0, GY - 6, 0, GY + 14); gx.addColorStop(0, '#8a93b0'); gx.addColorStop(0.5, '#3a4262'); gx.addColorStop(1, '#161a2a'); g.fillStyle = gx; g.beginPath(); g.arc(rx + dx, GY + 6, 9, 0, 6.3); g.fill(); g.strokeStyle = '#c9d0e6'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(rx + dx, GY + 6); g.lineTo(rx + dx + Math.cos(rollA * (dx > 0 ? 1 : -1)) * 7, GY + 6 + Math.sin(rollA * (dx > 0 ? 1 : -1)) * 7); g.stroke(); });
      // sangles orange vers les extremites
      const strap = (wx, dir) => { g.strokeStyle = '#ff8a1c'; g.lineWidth = 2; g.beginPath(); g.moveTo(wx, GY - 8 * s / 3); g.lineTo(wx + dir * 40, GY + 9); g.stroke(); g.fillStyle = '#9aa3b8'; g.fillRect(wx + dir * 40 - 3, GY + 6, 6, 5); g.fillStyle = '#e9a400'; g.fillRect(wx - 2, GY - 8 * s / 3 - 2, 5, 5); };
      strap(rx - 4, -1); strap(fx + 4, 1);
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(X0 + 4, GY - 1, o.L * s - 8, 3);
      wheelA += st.rpm / 30000 * 3;
      // fumee
      const pipeX = X0 - 3, pipeY = GY - (o.gc + 1.5) * s;
      const rate = st.smoke > 3 ? st.smoke / 100 : (st.rpm > 0 ? 0.06 : 0);
      if (st.rpm > 0 && Math.random() < 0.3 + rate * 0.9) parts.push({ x: pipeX, y: pipeY, vx: -(0.5 + Math.random() * 1), vy: -0.15 - Math.random() * 0.4, a: 0.25 + rate * 0.65, s: 3 + (Math.random() * 3) | 0, dark: st.smoke > 3 ? 14 : 80 });
      for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.x += p.vx; p.y += p.vy; p.a -= 0.012; p.s += 0.06; if (p.a <= 0) { parts.splice(i, 1); continue; } g.fillStyle = `rgba(${p.dark},${p.dark},${p.dark + 6},${p.a})`; g.fillRect(p.x | 0, p.y | 0, Math.ceil(p.s), Math.ceil(p.s)); }
      if (parts.length > 200) parts.splice(0, 50);
      const hot = clamp((st.egt - 600) / 400, 0, 1);
      if (hot > 0.05) { g.fillStyle = `rgba(255,${120 - hot * 70},30,${hot * 0.85})`; g.fillRect(pipeX - 5, pipeY - 2, 6, 5); }
      // voiture (sprite pixel-art)
      const run = st.rpm > 0, sp = carSprite(car, s, { wheelA, running: run, speed: st.rpm / 6000 });
      if (run) { // faisceau et lueur des feux arriere
        const hy = GY - (o.noseH - 2.5) * s + bob, bx = X0 + o.L * s; const bm = g.createLinearGradient(bx, 0, bx + 70, 0); bm.addColorStop(0, 'rgba(255,246,194,.4)'); bm.addColorStop(1, 'rgba(255,246,194,0)');
        g.fillStyle = bm; g.beginPath(); g.moveTo(bx, hy); g.lineTo(bx + 70, hy - 16); g.lineTo(bx + 70, hy + 30); g.lineTo(bx, hy + 6); g.closePath(); g.fill();
        const tx = X0 - 2, ty = GY - (o.tailH - 1.5) * s + bob, tg = g.createRadialGradient(tx, ty, 1, tx, ty, 16); tg.addColorStop(0, 'rgba(255,60,50,.55)'); tg.addColorStop(1, 'rgba(255,60,50,0)'); g.fillStyle = tg; g.fillRect(tx - 16, ty - 16, 32, 32);
      }
      g.drawImage(sp.cv, Math.round(X0 - sp.ox), Math.round(GY - sp.oy + bob));
      // reflet de la voiture dans le sol (attenue)
      g.save(); g.globalAlpha = 0.14; g.translate(Math.round(X0 - sp.ox), Math.round(GY + 13 + bob)); g.scale(1, -0.22); g.drawImage(sp.cv, 0, -sp.oy); g.restore();
      const W = canvas.clientWidth || LW, H = canvas.clientHeight || LH, d = Math.min(2, root.devicePixelRatio || 1);
      if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) { canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); }
      ctx.imageSmoothingEnabled = false; ctx.drawImage(off, 0, 0, canvas.width, canvas.height);
    }
    return { render, reset() { parts.length = 0; } };
  }

  /* ------------------------------------------------------------ jauges */
  function drawGauges(canvas, st, cfg) {
    const W = canvas.clientWidth || 360, H = canvas.clientHeight || 160, d = Math.min(2, root.devicePixelRatio || 1);
    if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) { canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); }
    const g = canvas.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const r = Math.min(H / 2 - 14, W / 4 - 14), cy = H / 2;
    const dial = (cx, val, max, major, label, unit, fmt, redFrom) => {
      const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
      g.fillStyle = '#07080c'; g.beginPath(); g.arc(cx, cy, r + 9, 0, 6.3); g.fill(); g.strokeStyle = '#c9ced8'; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, r + 9, 0, 6.3); g.stroke();
      g.lineWidth = 5; g.strokeStyle = '#1b1e29'; g.beginPath(); g.arc(cx, cy, r, a0, a1); g.stroke();
      const k = clamp(val / max, 0, 1); g.strokeStyle = (redFrom && val >= redFrom) ? '#ff4433' : '#4c8dff'; g.beginPath(); g.arc(cx, cy, r, a0, a0 + (a1 - a0) * k); g.stroke();
      g.fillStyle = '#8fa0d6'; g.font = '600 9px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i <= major; i++) { const a = a0 + (a1 - a0) * i / major, x = cx + Math.cos(a) * (r - 11), y = cy + Math.sin(a) * (r - 11); g.fillText(fmt(max * i / major), x, y); g.strokeStyle = '#3a4b8f'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + Math.cos(a) * (r - 3), cy + Math.sin(a) * (r - 3)); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke(); }
      const an = a0 + (a1 - a0) * k; g.strokeStyle = '#ff8a1c'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(an) * (r - 6), cy + Math.sin(an) * (r - 6)); g.stroke();
      g.fillStyle = '#07080c'; g.beginPath(); g.arc(cx, cy, 5, 0, 6.3); g.fill();
      g.fillStyle = '#fff'; g.font = '700 ' + Math.round(r * 0.34) + 'px system-ui'; g.fillText(fmt(val, 1), cx, cy + r * 0.42);
      g.fillStyle = '#7f8fc7'; g.font = '600 9px system-ui'; g.fillText(unit, cx, cy + r * 0.42 + 13);
    };
    const redK = cfg ? cfg.eng.red : 6000, maxK = Math.ceil(redK / 1000);
    dial(W * 0.27, st.rpm / 1000, maxK, maxK, 'rpm', 'x1000 tr/min', (v, p) => (p ? Math.round(v * 1000) + '' : '' + Math.round(v)), redK / 1000 * 0.97);
    if (cfg && cfg.turbo) dial(W * 0.73, Math.max(0, st.b - 1), 2.5, 5, 'boost', 'bar de pression', (v, p) => v.toFixed(p ? 2 : 1), cfg.prMax ? cfg.prMax - 1 : 0);
    else { g.fillStyle = '#7f8fc7'; g.font = '600 12px system-ui'; g.textAlign = 'center'; g.fillText('Atmospherique', W * 0.73, cy - 6); g.font = '500 10px system-ui'; g.fillText('pas de turbo', W * 0.73, cy + 10); }
  }

  /* ------------------------------------------------------------ courbes */
  function niceMax(v) { const s = [50, 100, 150, 200, 250, 300, 400, 500, 600, 750, 900, 1000, 1200]; return s.find(x => x >= v) || Math.ceil(v / 100) * 100; }
  function drawGraph(canvas, d) {
    // d : { stock, cur, last, hist, upto, scrub, lo, hi }
    const W = canvas.clientWidth || 600, H = canvas.clientHeight || 260, dpr = Math.min(2, root.devicePixelRatio || 1);
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) { canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr); }
    const g = canvas.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    const L = 40, Rr = 40, T = 10, B = 26, pw = W - L - Rr, ph = H - T - B;
    const all = [d.stock, d.cur, d.last, d.hist].filter(Boolean);
    let mxh = 0, mxn = 0; all.forEach(s => { mxh = Math.max(mxh, ...s.hp); mxn = Math.max(mxn, ...s.nm); });
    const hMax = niceMax(mxh * 1.08), nMax = niceMax(mxn * 1.08);
    const x = r => L + (r - d.lo) / (d.hi - d.lo) * pw, yh = v => T + ph - v / hMax * ph, yn = v => T + ph - v / nMax * ph;
    g.font = '10px system-ui'; g.fillStyle = '#7f8fc7'; g.strokeStyle = '#18214d'; g.lineWidth = 1;
    for (let i = 0; i <= 4; i++) { const y = T + ph * i / 4; g.beginPath(); g.moveTo(L, y); g.lineTo(L + pw, y); g.stroke(); g.textAlign = 'right'; g.fillText(Math.round(nMax * (1 - i / 4)), L - 5, y + 3); g.textAlign = 'left'; g.fillText(Math.round(hMax * (1 - i / 4)), L + pw + 5, y + 3); }
    const step = (d.hi - d.lo) > 4000 ? 1000 : 500; g.textAlign = 'center';
    for (let r = Math.ceil(d.lo / step) * step; r <= d.hi; r += step) { g.beginPath(); g.moveTo(x(r), T); g.lineTo(x(r), T + ph); g.stroke(); g.fillText(r, x(r), H - 9); }
    g.save(); g.fillStyle = '#22d3ee'; g.textAlign = 'center'; g.translate(10, T + ph / 2); g.rotate(-Math.PI / 2); g.fillText('Nm', 0, 0); g.restore();
    g.save(); g.fillStyle = '#ff8a1c'; g.textAlign = 'center'; g.translate(W - 8, T + ph / 2); g.rotate(Math.PI / 2); g.fillText('ch', 0, 0); g.restore();
    const line = (s, key, col, w, dash, n, ymap) => {
      if (!s) return; const m = Math.min(n === undefined ? s.rpm.length : n, s.rpm.length); if (m < 2) return;
      g.strokeStyle = col; g.lineWidth = w; g.setLineDash(dash || []); g.beginPath();
      for (let i = 0; i < m; i++) { const px = x(s.rpm[i]), py = ymap(s[key][i]); i ? g.lineTo(px, py) : g.moveTo(px, py); }
      g.stroke(); g.setLineDash([]);
    };
    line(d.stock, 'nm', 'rgba(34,211,238,.45)', 1.5, [4, 4], undefined, yn); line(d.stock, 'hp', 'rgba(255,138,28,.45)', 1.5, [4, 4], undefined, yh);
    line(d.hist, 'nm', 'rgba(190,140,255,.8)', 1.6, [2, 3], undefined, yn); line(d.hist, 'hp', 'rgba(190,140,255,.8)', 1.6, [2, 3], undefined, yh);
    line(d.last, 'nm', 'rgba(34,211,238,.35)', 1.5, null, undefined, yn); line(d.last, 'hp', 'rgba(255,138,28,.35)', 1.5, null, undefined, yh);
    line(d.cur, 'nm', '#22d3ee', 2.4, null, d.upto, yn); line(d.cur, 'hp', '#ff8a1c', 2.4, null, d.upto, yh);
    if (d.scrub != null && d.cur) {
      const i = clamp(d.scrub, 0, d.cur.rpm.length - 1), px = x(d.cur.rpm[i]);
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(px, T); g.lineTo(px, T + ph); g.stroke();
      g.fillStyle = '#22d3ee'; g.beginPath(); g.arc(px, yn(d.cur.nm[i]), 3.5, 0, 6.3); g.fill(); g.fillStyle = '#ff8a1c'; g.beginPath(); g.arc(px, yh(d.cur.hp[i]), 3.5, 0, 6.3); g.fill();
    }
    return { x, L, pw, T, ph };
  }

  /* ------------------------------------------------------------ vue 3D d'une carte */
  function draw3D(canvas, def, data, sel, rot) {
    const W = canvas.clientWidth || 500, H = canvas.clientHeight || 260, d = Math.min(2, root.devicePixelRatio || 1);
    if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) { canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); }
    const g = canvas.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const R = data.length, C = data[0].length; let mn = 1e9, mx = -1e9; data.forEach(r => r.forEach(v => { mn = Math.min(mn, v); mx = Math.max(mx, v); }));
    if (mx - mn < 1e-9) mx = mn + 1;
    const az = rot.az, el = 0.9, sx = Math.min(W, H * 1.8) * 0.36, ca = Math.cos(az), sa = Math.sin(az);
    const pt = (i, j, v) => {
      const X = (j / Math.max(1, C - 1) - 0.5) * 2, Y = (i / Math.max(1, R - 1) - 0.5) * 2, Z = (v - mn) / (mx - mn);
      const rx = X * ca - Y * sa, ry = X * sa + Y * ca;
      return [W / 2 + rx * sx, H * 0.62 + (ry * Math.sin(el) * 0.55 - Z * 0.95 * Math.cos(el)) * sx * 0.9, ry];
    };
    const quads = [];
    for (let i = 0; i < R - 1; i++) for (let j = 0; j < C - 1; j++) {
      const p = [pt(i, j, data[i][j]), pt(i, j + 1, data[i][j + 1]), pt(i + 1, j + 1, data[i + 1][j + 1]), pt(i + 1, j, data[i + 1][j])];
      const v = (data[i][j] + data[i][j + 1] + data[i + 1][j] + data[i + 1][j + 1]) / 4;
      quads.push({ p, z: (p[0][2] + p[2][2]) / 2, v: (v - mn) / (mx - mn), sel: sel && i >= sel.r0 - 1 && i <= sel.r1 && j >= sel.c0 - 1 && j <= sel.c1 });
    }
    if (R === 1) { return; }
    quads.sort((a, b) => b.z - a.z);
    quads.forEach(q => {
      g.beginPath(); q.p.forEach((p, k) => (k ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath();
      g.fillStyle = `hsl(${220 - q.v * 200},75%,${28 + q.v * 28}%)`; g.fill();
      g.strokeStyle = q.sel ? '#fff' : 'rgba(10,15,40,.6)'; g.lineWidth = q.sel ? 1.4 : 0.6; g.stroke();
    });
    g.fillStyle = '#7f8fc7'; g.font = '10px system-ui'; g.textAlign = 'left'; g.fillText('Glisse pour tourner', 8, H - 8);
  }

  root.TLDraw = { makeScene, drawGauges, drawGraph, draw3D, BODY };
  /* miniature d'une voiture (garage) : meme pipeline pixel-art que la scene */
  function thumb(canvas, car) {
    const p = TLCars.profile(car), w = 200, h = 76, s = Math.min(1.75, 178 / p.L, (h - 14) / (p.H + 4)); canvas.width = w; canvas.height = h;
    const g = canvas.getContext('2d'); g.clearRect(0, 0, w, h); g.imageSmoothingEnabled = false;
    const sp = carSprite(car, s, { wheelA: 0.4, running: false, speed: 0 }), ox = Math.round((w - p.L * s) / 2 - sp.ox + 3), oy = Math.round(h - 7 - sp.oy);
    const sh = g.createRadialGradient(w / 2, h - 7, 2, w / 2, h - 7, p.L * s * 0.58); sh.addColorStop(0, 'rgba(0,0,0,.6)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    g.save(); g.scale(1, 0.14); g.fillStyle = sh; g.beginPath(); g.arc(w / 2, (h - 7) / 0.14, p.L * s * 0.58, 0, 6.3); g.fill(); g.restore();
    g.drawImage(sp.cv, ox, oy);
  }
  root.TLDraw.thumb = thumb;

})(typeof self !== 'undefined' ? self : this);
