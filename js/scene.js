/* TuneLab - dessin : scene pixel art du banc, jauges, courbes, vue 3D des cartes. Aucune logique de jeu. */
(function (root) {
  'use strict';
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const css = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();

  /* ------------------------------------------------------------ scene pixel art (grille logique 512x224) */
  const LW = 512, LH = 224, GY = 176, X0 = 98;
  const BODY = {};
  const hash = (x, y) => ((x * 73856093) ^ (y * 19349663)) & 255;

  /* voiture -> sprite pixel-art : rendu vectoriel a l'echelle de la grille, puis chaque pixel est ramene a une palette fixe
     (rampe de la couleur de carrosserie + verre, chrome, plastiques, feux) avec un léger tramage ordonne : aplats propres, contour sombre */
  const spr = document.createElement('canvas'), sg = spr.getContext('2d', { willReadFrequently: true });
  const hexRgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
  const FIXED = ['#ffffff', '#e3f4ff', '#b9dcf5', '#8fbfe6', '#5f8dba', '#3a5f8a', '#2d4666', '#1a2a44', '#06080e', '#0b0d14', '#10131c', '#1b1e29', '#2a2f40', '#3a4058', '#585f74', '#f6f8fc', '#d6dcea', '#aab2c6', '#8f98ae', '#6a7390',
    '#fff0b0', '#d9a93a', '#7a5a14', '#8d94a8', '#4a5068', '#232738', '#d9333f', '#a8222c', '#ff6a5a', '#c20f1a', '#6e1318', '#c04040', '#fff1b0', '#c9a93a', '#ffe28a', '#ff2a2a', '#ffa31a', '#2b4cff', '#6a2cff', '#e02a3a', '#e9b78e', '#3b2a1e', '#1a1e2b', '#c8cfdf', '#e4e9f4', '#bfe8ff', '#d4dae8', '#f2f5fb', '#0c0e16', '#e9edf5', '#b9c0d1', '#7b8399'].map(hexRgb);
  const palCache = {};
  function paletteOf(color) {
    if (palCache[color]) return palCache[color];
    const base = hexRgb(color), ramp = [0.38, 0.5, 0.64, 0.78, 0.9, 1, 1.12, 1.28, 1.5, 1.8].map(k => base.map(v => Math.max(0, Math.min(255, Math.round(v * k)))));
    return (palCache[color] = { cols: ramp.concat(FIXED), lut: new Int16Array(32768).fill(-1) });
  }
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function carSprite(car, s, o, levels) {
    const p = TLCars.profile(car), M = 6, w = Math.ceil(p.L * s) + 2 * M + 8, h = Math.ceil((p.H + 6) * s) + 2 * M;
    if (spr.width !== w || spr.height !== h) { spr.width = w; spr.height = h; }
    sg.setTransform(1, 0, 0, 1, 0, 0); sg.clearRect(0, 0, w, h);
    sg.setTransform(s, 0, 0, s, M + 3, h - M);
    TLCars.draw(sg, car, o);
    sg.setTransform(1, 0, 0, 1, 0, 0);
    const id = sg.getImageData(0, 0, w, h), d = id.data, mask = new Uint8Array(w * h), pal = paletteOf(car.color), cols = pal.cols, lut = pal.lut;
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k++) {
      const i = k * 4;
      if (d[i + 3] < 120) { d[i + 3] = 0; continue; }
      mask[k] = 1; d[i + 3] = 255;
      const dv = (BAYER[(y & 3) * 4 + (x & 3)] - 7.5) * 1.1;
      const r = Math.max(0, Math.min(255, d[i] + dv)), g2 = Math.max(0, Math.min(255, d[i + 1] + dv)), b2 = Math.max(0, Math.min(255, d[i + 2] + dv));
      const key = ((r >> 3) << 10) | ((g2 >> 3) << 5) | (b2 >> 3);
      let ci = lut[key];
      if (ci < 0) { let best = 1e9; for (let c = 0; c < cols.length; c++) { const q = cols[c], e = 2 * (q[0] - r) * (q[0] - r) + 4 * (q[1] - g2) * (q[1] - g2) + 3 * (q[2] - b2) * (q[2] - b2); if (e < best) { best = e; ci = c; } } lut[key] = ci; }
      const q = cols[ci]; d[i] = q[0]; d[i + 1] = q[1]; d[i + 2] = q[2];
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
    const rect = (x, y, w, h, c) => { b.fillStyle = c; b.fillRect(x, y, w, h); };
    const lg = (x0, y0, x1, y1, st) => { const q = b.createLinearGradient(x0, y0, x1, y1); st.forEach(a => q.addColorStop(a[0], a[1])); return q; };
    // --- mur beton : panneaux, soubassement peint
    b.fillStyle = lg(0, 0, 0, GY, [[0, '#080b17'], [0.6, '#0e1426'], [1, '#121a30']]); b.fillRect(0, 0, LW, GY);
    for (let x = 0; x < LW; x += 64) { rect(x, 14, 1, GY - 14, 'rgba(0,0,0,.45)'); rect(x + 1, 14, 1, GY - 14, 'rgba(120,150,255,.06)'); }
    for (let y = 18; y < 120; y += 3) for (let x = 0; x < LW; x += 3) { const h = hash(x, y); if (h > 238) rect(x, y, 1, 1, 'rgba(160,190,255,.07)'); else if (h < 14) rect(x, y, 1, 1, 'rgba(0,0,0,.25)'); }
    rect(0, 118, LW, GY - 118, '#142238'); rect(0, 118, LW, 2, '#2a4468'); rect(0, 120, LW, 1, '#0a1220');
    for (let x = 0; x < LW; x += 32) rect(x, 121, 1, GY - 121, 'rgba(0,0,0,.35)');
    b.fillStyle = lg(0, 121, 0, GY, [[0, 'rgba(255,255,255,.06)'], [1, 'rgba(0,0,0,.4)']]); b.fillRect(0, 121, LW, GY - 121);
    rect(0, 150, LW, 2, '#d9a93a'); rect(0, 152, LW, 1, '#6a5316');
    // lueurs de neons sur le mur
    b.globalCompositeOperation = 'lighter';
    let gr = b.createRadialGradient(150, 40, 8, 150, 40, 210); gr.addColorStop(0, 'rgba(20,150,170,.34)'); gr.addColorStop(1, 'rgba(20,150,170,0)'); b.fillStyle = gr; b.fillRect(0, 0, LW, GY);
    gr = b.createRadialGradient(360, 44, 8, 360, 44, 200); gr.addColorStop(0, 'rgba(220,40,150,.36)'); gr.addColorStop(1, 'rgba(220,40,150,0)'); b.fillStyle = gr; b.fillRect(0, 0, LW, GY);
    b.globalCompositeOperation = 'source-over';
    // --- plafond : poutres, tuyaux
    rect(0, 0, LW, 18, '#070a14'); rect(0, 16, LW, 2, '#1d2640');
    for (let x = 0; x < LW; x += 96) { rect(x, 0, 6, 18, '#10162a'); rect(x + 1, 0, 1, 18, '#2a3560'); }
    b.fillStyle = lg(0, 4, 0, 12, [[0, '#7a8098'], [0.45, '#343a50'], [1, '#14172a']]); b.fillRect(0, 4, LW, 8);
    for (let x = 22; x < LW; x += 96) { rect(x, 2, 5, 12, '#7a3a1a'); rect(x, 2, 5, 2, '#d9801a'); rect(x + 1, 4, 1, 10, 'rgba(255,255,255,.18)'); }
    // --- porte roulante a gauche (a moitie ouverte sur la nuit)
    rect(0, 20, 76, 100, '#05070e'); rect(0, 20, 76, 2, '#2a3150');
    b.fillStyle = lg(0, 62, 0, 118, [[0, '#1a1040'], [0.55, '#401a5a'], [1, '#e0407a']]); b.fillRect(2, 62, 72, 56);
    for (let i = 0; i < 9; i++) { const hx = 4 + i * 8 + (hash(i, 3) % 4), hh = 10 + hash(i, 9) % 26; rect(hx, 118 - hh, 7, hh, '#0a0618'); for (let k = 0; k < 3; k++) if (hash(i, k + 20) > 120) rect(hx + 1 + (k % 2) * 3, 118 - hh + 3 + k * 5, 2, 2, '#ffd24a'); }
    b.fillStyle = lg(0, 22, 0, 62, [[0, '#8a93ac'], [0.5, '#4a5470'], [1, '#2a3048']]); b.fillRect(2, 22, 72, 40);
    for (let y = 24; y < 62; y += 4) { rect(2, y, 72, 1, 'rgba(0,0,0,.45)'); rect(2, y + 1, 72, 1, 'rgba(255,255,255,.12)'); }
    rect(2, 60, 72, 3, '#10131f'); rect(2, 62, 72, 1, '#6a7490'); rect(0, 20, 3, 100, '#161a2c'); rect(74, 20, 3, 100, '#161a2c');
    rect(33, 100, 10, 2, '#9aa3b8'); rect(36, 102, 4, 6, '#9aa3b8');
    // --- panneau DYNO BAY (suspendu par des chaines)
    rect(24, 14, 1, 14, '#7a8098'); rect(66, 14, 1, 14, '#7a8098');
    rect(12, 28, 66, 38, '#5a2808'); rect(14, 30, 62, 34, '#c9731a'); rect(16, 32, 58, 30, '#f08a24'); rect(16, 32, 58, 2, '#ffb25a');
    b.fillStyle = '#4a2208'; b.textBaseline = 'alphabetic'; b.font = '700 17px "Teko","Rajdhani",sans-serif'; b.fillText('DYNO', 22, 47); b.font = '600 15px "Teko","Rajdhani",sans-serif'; b.fillText('BAY 01', 22, 60);
    [[15, 31], [72, 31], [15, 60], [72, 60]].forEach(q => rect(q[0], q[1], 2, 2, '#4a2208'));
    // --- extincteur et tuyau d'air
    rect(80, 100, 11, 36, '#7a1414'); rect(81, 101, 8, 34, '#e03a3a'); rect(82, 103, 2, 30, '#ff8a8a'); rect(82, 94, 7, 6, '#141720'); rect(83, 91, 5, 3, '#9aa3b8'); rect(89, 93, 5, 2, '#9aa3b8'); rect(82, 116, 6, 8, '#e9edf5');
    // --- poster banc : courbes de puissance encadrees
    rect(206, 22, 70, 46, '#05070e'); rect(207, 23, 68, 44, '#0a1020'); rect(207, 23, 68, 2, '#2a4468');
    b.strokeStyle = 'rgba(70,110,230,.35)'; b.lineWidth = 1; for (let i = 1; i < 5; i++) { b.beginPath(); b.moveTo(209, 25 + i * 8); b.lineTo(273, 25 + i * 8); b.stroke(); }
    b.lineWidth = 1.6; b.strokeStyle = '#ff8a1c'; b.beginPath(); for (let i = 0; i <= 32; i++) { const u = i / 32; b.lineTo(210 + u * 60, 68 - (Math.sin(u * 2.4) * 0.8 + u * 0.4) * 22); } b.stroke();
    b.strokeStyle = '#4c8dff'; b.beginPath(); for (let i = 0; i <= 32; i++) { const u = i / 32; b.lineTo(210 + u * 60, 68 - (0.55 + Math.sin(u * 3.2) * 0.45) * 26); } b.stroke();
    b.fillStyle = '#b8c0d8'; b.font = '700 8px "Rajdhani",sans-serif'; b.fillText('POWER / TORQUE', 211, 33);
    // --- horloge
    b.fillStyle = '#05070e'; b.beginPath(); b.arc(300, 44, 13, 0, 6.3); b.fill(); b.fillStyle = '#d9dde8'; b.beginPath(); b.arc(300, 44, 11, 0, 6.3); b.fill(); b.fillStyle = '#10131f'; b.beginPath(); b.arc(300, 44, 9.5, 0, 6.3); b.fill();
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; rect(300 + Math.cos(a) * 8 - 0.5, 44 + Math.sin(a) * 8 - 0.5, 1, 1, '#d9dde8'); }
    b.strokeStyle = '#ff8a1c'; b.lineWidth = 1.2; b.beginPath(); b.moveTo(300, 44); b.lineTo(300, 37); b.moveTo(300, 44); b.lineTo(305, 46); b.stroke();
    // --- etageres a droite : bidons, cartons, pneus
    rect(424, 26, 88, 3, '#4a5470'); rect(424, 29, 88, 1, '#10131f'); rect(424, 58, 88, 3, '#4a5470'); rect(424, 61, 88, 1, '#10131f'); rect(424, 26, 2, 66, '#2a3050'); rect(508, 26, 2, 66, '#2a3050');
    [[430, '#c42626'], [442, '#1846d6'], [454, '#e9a400'], [466, '#e9edf5']].forEach(q => { rect(q[0], 14, 9, 12, q[1]); rect(q[0] + 1, 14, 2, 12, 'rgba(255,255,255,.3)'); rect(q[0] + 2, 11, 5, 3, '#10131f'); rect(q[0] + 1, 19, 7, 3, 'rgba(0,0,0,.35)'); });
    [[432, '#8a6a3a'], [450, '#7a5a2a'], [470, '#9a7a4a']].forEach((q, i) => { rect(q[0], 44, 16 + i * 2, 14, q[1]); rect(q[0], 44, 16 + i * 2, 2, 'rgba(255,255,255,.25)'); rect(q[0] + 5, 50, 6, 1, '#4a3418'); });
    for (let i = 0; i < 3; i++) { rect(484, 92 - i * 8, 22, 8, '#0a0b10'); rect(484, 92 - i * 8, 22, 1, '#3a4058'); rect(487, 94 - i * 8, 16, 1, '#1a1d28'); }
    // --- panneau a outils + coffre rouge
    rect(428, 100, 56, 24, '#10162a'); for (let x = 431; x < 482; x += 6) for (let y = 103; y < 122; y += 6) rect(x, y, 1, 1, '#2a3458');
    [[436, 104, '#9aa3b8'], [446, 104, '#e9a400'], [458, 106, '#c42626'], [470, 104, '#9aa3b8']].forEach(q => { rect(q[0], q[1], 2, 14, q[2]); rect(q[0] - 1, q[1] + 12, 4, 4, q[2]); });
    rect(420, 130, 92, 46, '#4a1010'); rect(422, 132, 88, 42, '#c42626'); rect(422, 132, 88, 3, '#e04646');
    for (let i = 0; i < 4; i++) { rect(424, 139 + i * 9.5, 84, 1.5, '#7a1414'); rect(458, 142 + i * 9.5, 16, 2, '#d9dde8'); rect(424, 140 + i * 9.5, 84, 1, '#9a1a1a'); }
    rect(418, 126, 96, 5, '#242a45'); rect(418, 126, 96, 1, '#3a4472');
    // --- sol epoxy
    b.fillStyle = lg(0, GY, 0, LH, [[0, '#17203c'], [0.3, '#0c1226'], [1, '#05070e']]); b.fillRect(0, GY, LW, LH - GY);
    rect(0, GY, LW, 2, '#2a3a78'); rect(0, GY + 2, LW, 1, '#080b16');
    for (let x = 0; x < LW; x += 64) { rect(x, GY + 3, 1, LH - GY, 'rgba(0,0,0,.4)'); rect(x + 1, GY + 3, 1, LH - GY, 'rgba(90,120,255,.07)'); }
    for (let k = 0; k < 14; k++) { const sx = 10 + hash(k, 5) * 1.9, sy = GY + 18 + hash(k, 8) % 22; b.fillStyle = 'rgba(0,0,0,.28)'; b.beginPath(); b.ellipse(sx, sy, 10 + hash(k, 1) % 12, 2.2, 0, 0, 6.3); b.fill(); }
    rect(0, LH - 24, LW, 2, '#b88a14'); rect(0, LH - 22, LW, 1, '#3a2a06');
    for (let x = -16; x < LW + 16; x += 16) { b.fillStyle = '#e9a400'; b.beginPath(); b.moveTo(x, LH); b.lineTo(x + 8, LH); b.lineTo(x + 16, LH - 8); b.lineTo(x + 8, LH - 8); b.closePath(); b.fill(); }
    rect(0, LH - 10, LW, 2, '#05070e');

    function monitor(st, t) {
      const x = 430, y = 74, w = 52, h = 24;
      g.fillStyle = '#05070f'; g.fillRect(x - 2, y - 2, w + 4, h + 4); g.fillStyle = '#061418'; g.fillRect(x, y, w, h);
      g.fillStyle = 'rgba(40,180,90,.18)'; for (let i = 1; i < 4; i++) g.fillRect(x, y + i * 7.5, w, 1); for (let i = 1; i < 6; i++) g.fillRect(x + i * 10, y, 1, h);
      const run = st.rpm > 0 ? Math.min(1, st.rpm / 5000) : 0.12; g.strokeStyle = '#33e07a'; g.lineWidth = 1.6; g.beginPath();
      for (let i = 0; i <= 46; i++) { const u = i / 46, v = Math.sin(u * 7 + t * 0.004 * (0.4 + run)) * 0.22 + Math.min(u * 1.5, 1) * run * 0.62; g.lineTo(x + 3 + u * (w - 6), y + h - 4 - clamp(v, 0, 1) * (h - 9)); }
      g.stroke(); g.fillStyle = '#05070f'; g.fillRect(x + 22, y + h + 2, 16, 3);
    }
    function render(car, st, t) {
      g.imageSmoothingEnabled = false;
      g.drawImage(bg, 0, 0);
      // lampes industrielles + cones de lumiere
      const fl = 0.86 + 0.14 * Math.sin(t * 0.006), fl2 = 0.88 + 0.12 * Math.sin(t * 0.0047 + 1);
      [128, 250, 372].forEach(lx => {
        g.fillStyle = '#10131f'; g.fillRect(lx - 1, 18, 2, 6); g.fillStyle = '#222845'; g.fillRect(lx - 9, 24, 18, 4); g.fillStyle = `rgba(255,244,214,${0.95 * fl})`; g.fillRect(lx - 7, 28, 14, 2);
        const cone = g.createLinearGradient(0, 30, 0, GY); cone.addColorStop(0, `rgba(255,240,200,${0.14 * fl})`); cone.addColorStop(1, 'rgba(255,240,200,0.02)');
        g.fillStyle = cone; g.beginPath(); g.moveTo(lx - 7, 30); g.lineTo(lx + 7, 30); g.lineTo(lx + 52, GY); g.lineTo(lx - 52, GY); g.closePath(); g.fill();
      });
      // enseigne neon TUNELAB + tube cyan
      g.fillStyle = `rgba(255,45,149,${0.16 * fl2})`; g.fillRect(314, 28, 84, 24);
      g.fillStyle = `rgba(255,90,180,${0.95 * fl2})`; g.font = '600 20px "Teko","Rajdhani",sans-serif'; g.textBaseline = 'alphabetic'; g.fillText('TUNELAB', 322, 46);
      g.fillStyle = `rgba(30,227,255,${0.12 * fl})`; g.fillRect(312, 54, 88, 12); g.fillStyle = `rgba(150,245,255,${fl})`; g.fillRect(318, 52, 76, 2);
      // ventilateur d'extraction anime
      const fx0 = 150, fy0 = 44; g.fillStyle = '#05070e'; g.fillRect(fx0 - 20, fy0 - 20, 40, 40); g.strokeStyle = '#2a3150'; g.lineWidth = 2; g.strokeRect(fx0 - 19, fy0 - 19, 38, 38); g.fillStyle = '#0d1226'; g.beginPath(); g.arc(fx0, fy0, 16, 0, 6.3); g.fill();
      for (let k = 0; k < 4; k++) { g.save(); g.translate(fx0, fy0); g.rotate(k * 1.5708 + t * 0.003 * (1 + st.rpm / 3000)); g.fillStyle = '#3a4472'; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(11, -13, 3, -15); g.quadraticCurveTo(-3, -6, 0, 0); g.fill(); g.restore(); }
      g.fillStyle = '#05070e'; g.beginPath(); g.arc(fx0, fy0, 3, 0, 6.3); g.fill();
      monitor(st, t);
      const o = TLCars.profile(car), s = Math.min(3.2, 308 / o.L, 118 / o.H), rx = X0 + o.rw * s, fx = X0 + o.fw * s;
      const bob = st.rpm > 0 ? Math.sin(t * 0.04 * (1 + st.rpm / 4000)) * 0.6 * Math.min(1, st.rpm / 4000) : 0;
      // plateforme de banc : socle, bande de sécurité, sangles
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
      // fumée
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

  /* ------------------------------------------------------------ jauges : compte-tours, pression (ou couple), EGT */
  const FD = () => css('--f-disp') || 'Teko, sans-serif', FL = () => css('--f-lab') || 'Rajdhani, sans-serif';
  function drawGauges(canvas, st, cfg) {
    const W = canvas.clientWidth || 360, H = canvas.clientHeight || 160, d = Math.min(2, root.devicePixelRatio || 1);
    if (canvas.width !== Math.round(W * d) || canvas.height !== Math.round(H * d)) { canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); }
    const g = canvas.getContext('2d'); g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, W, H);
    const n = 3, r = Math.min(H / 2 - 8, W / (2 * n) - 6), cy = H / 2 + 2, fd = FD(), fl = FL();
    const A0 = Math.PI * 0.78, A1 = Math.PI * 2.22;
    const dial = (cx, val, min, max, major, minor, title, unit, fmt, warn, red, fixedDec) => {
      // lunette metallique + fond
      let q = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r); q.addColorStop(0, '#f2f5fb'); q.addColorStop(0.35, '#8d95ac'); q.addColorStop(0.65, '#3a4058'); q.addColorStop(1, '#9aa3bc');
      g.fillStyle = q; g.beginPath(); g.arc(cx, cy, r + 7, 0, 6.3); g.fill();
      q = g.createRadialGradient(cx, cy - r * 0.2, r * 0.1, cx, cy, r + 1); q.addColorStop(0, '#1b2030'); q.addColorStop(0.7, '#0b0e17'); q.addColorStop(1, '#04050a');
      g.fillStyle = q; g.beginPath(); g.arc(cx, cy, r + 1, 0, 6.3); g.fill();
      g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, r - 1, Math.PI * 1.05, Math.PI * 1.7); g.stroke();
      const ang = v => A0 + (A1 - A0) * clamp((v - min) / (max - min), 0, 1), tr = r - 7;
      // piste et zones
      g.lineCap = 'butt'; g.lineWidth = 6; g.strokeStyle = '#161a27'; g.beginPath(); g.arc(cx, cy, tr, A0, A1); g.stroke();
      if (warn !== null && warn < max) { g.strokeStyle = 'rgba(255,170,40,.35)'; g.beginPath(); g.arc(cx, cy, tr, ang(warn), ang(red !== null ? red : max)); g.stroke(); }
      if (red !== null && red < max) { g.strokeStyle = 'rgba(255,60,50,.55)'; g.beginPath(); g.arc(cx, cy, tr, ang(red), A1); g.stroke(); }
      // arc de valeur avec halo
      const k = ang(val), col = red !== null && val >= red ? '#ff4636' : warn !== null && val >= warn ? '#ffb02e' : '#3fa0ff';
      if (val > min) { g.save(); g.shadowColor = col; g.shadowBlur = 10; g.strokeStyle = col; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, tr, A0, k); g.stroke(); g.restore(); }
      // graduations
      const total = major * minor;
      for (let i = 0; i <= total; i++) {
        const a = A0 + (A1 - A0) * i / total, big = i % minor === 0, r1 = r - 12, r2 = big ? r - 21 : r - 17;
        g.strokeStyle = big ? '#e6eaf5' : '#59627f'; g.lineWidth = big ? 1.8 : 1; g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2); g.stroke();
      }
      g.fillStyle = '#c4cbe0'; g.font = '600 ' + Math.max(9, Math.round(r * 0.15)) + 'px ' + fl; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (let i = 0; i <= major; i++) { const a = A0 + (A1 - A0) * i / major; g.fillText(fmt(min + (max - min) * i / major, 0), cx + Math.cos(a) * (r - 31), cy + Math.sin(a) * (r - 31)); }
      // titre et valeur numerique
      g.fillStyle = '#7f8db8'; g.font = '700 ' + Math.max(9, Math.round(r * 0.13)) + 'px ' + fl; g.fillText(title, cx, cy - r * 0.36);
      g.fillStyle = '#fff'; g.font = '700 ' + Math.round(r * 0.38) + 'px ' + fd; g.fillText(fmt(val, 1, fixedDec), cx, cy + r * 0.4);
      g.fillStyle = '#7f8db8'; g.font = '600 ' + Math.max(8, Math.round(r * 0.12)) + 'px ' + fl; g.fillText(unit, cx, cy + r * 0.64);
      // aiguille effilee
      const an = k, lx = Math.cos(an), ly = Math.sin(an), nx = -ly, ny = lx;
      g.save(); g.shadowColor = '#ff7a1c'; g.shadowBlur = 8; g.fillStyle = '#ff8a1c'; g.beginPath();
      g.moveTo(cx + lx * (r - 8), cy + ly * (r - 8)); g.lineTo(cx + nx * 3 - lx * 8, cy + ny * 3 - ly * 8); g.lineTo(cx - nx * 3 - lx * 8, cy - ny * 3 - ly * 8); g.closePath(); g.fill(); g.restore();
      q = g.createRadialGradient(cx - 1, cy - 1, 0.5, cx, cy, 6); q.addColorStop(0, '#d9dde8'); q.addColorStop(1, '#2a2f40'); g.fillStyle = q; g.beginPath(); g.arc(cx, cy, 5.5, 0, 6.3); g.fill();
    };
    const redK = cfg ? cfg.eng.red : 6500, maxK = Math.ceil(redK / 1000), cx = i => W * (2 * i + 1) / (2 * n);
    dial(cx(0), st.rpm / 1000, 0, maxK, maxK, 2, 'RÉGIME', 'x1000 tr/min', (v, p, dec) => (p ? Math.round(v * 1000) + '' : '' + Math.round(v)), redK / 1000 * 0.9, redK / 1000 * 0.97);
    if (cfg && cfg.turbo) {
      const mx = Math.ceil((Math.max(2.5, (cfg.prMax || 2.5) + 0.3) - 1) * 2) / 2;
      dial(cx(1), Math.max(0, st.b - 1), 0, mx, Math.round(mx * 2), 2, 'TURBO', 'bar', (v, p, dec) => (p ? v.toFixed(2) : v.toFixed(1)), cfg.prMax ? cfg.prMax - 1 - 0.05 : null, cfg.prMax ? cfg.prMax - 1 : null);
    } else {
      const tm = Math.ceil((cfg ? cfg.eng.T0 * 1.3 : 400) / 100) * 100;
      dial(cx(1), st.nm || 0, 0, tm, tm / 100, 2, 'COUPLE', 'Nm', (v, p) => '' + Math.round(v), null, null);
    }
    dial(cx(2), st.egt || 300, 300, 1100, 8, 2, 'EGT', '°C', (v, p) => '' + Math.round(v), cfg ? cfg.egtA : 900, cfg ? cfg.egtR : 1000);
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
    g.font = '600 11px ' + FL(); g.fillStyle = '#7f8fc7'; g.strokeStyle = '#18214d'; g.lineWidth = 1;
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
    g.fillStyle = '#7f8fc7'; g.font = '600 11px ' + FL(); g.textAlign = 'left'; g.fillText('Glisse pour tourner', 8, H - 8);
  }

  root.TLDraw = { makeScene, drawGauges, drawGraph, draw3D, BODY };
  /* miniature d'une voiture (garage) : même pipeline pixel-art que la scene */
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
