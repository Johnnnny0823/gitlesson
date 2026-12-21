import * as THREE from 'three';
import { canvasTex, noiseFill, rng, fbm, perlin } from './util.js';

const cache = {};
const once = (k, f) => cache[k] || (cache[k] = f());

// ---------- Snowy rice paddies (tile ~ 160m) ----------
export const paddyTex = () => once('paddy', () => {
  const R = rng(11);
  const S = 2048;
  const color = canvasTex(S, S, (g) => {
    g.fillStyle = '#e9eef5'; g.fillRect(0, 0, S, S);
    // parcels
    let y = 0;
    while (y < S) {
      const h = R.range(180, 420);
      let x = 0;
      while (x < S) {
        const w = R.range(220, 600);
        const kind = R();
        const iceAmt = kind < 0.45 ? R.range(0.3, 0.8) : R.range(0, 0.25);
        // frozen water patches
        for (let k = 0; k < 40 * iceAmt; k++) {
          const px = x + R.range(10, w - 10), py = y + R.range(10, h - 10);
          const rr = R.range(10, 60);
          const grd = g.createRadialGradient(px, py, 0, px, py, rr);
          grd.addColorStop(0, 'rgba(70,92,112,0.55)');
          grd.addColorStop(1, 'rgba(70,92,112,0)');
          g.fillStyle = grd; g.fillRect(px - rr, py - rr, rr * 2, rr * 2);
        }
        // rice stubble rows
        g.fillStyle = 'rgba(95,88,70,0.35)';
        const step = R.range(9, 13);
        for (let yy = y + 8; yy < y + h - 8; yy += step)
          for (let xx = x + 8; xx < x + w - 8; xx += step)
            if (R() < 0.55) g.fillRect(xx + R.range(-1, 1), yy + R.range(-1, 1), 2, 2);
        // dike
        g.strokeStyle = 'rgba(255,255,255,0.95)'; g.lineWidth = R.range(6, 10);
        g.strokeRect(x, y, w, h);
        g.strokeStyle = 'rgba(150,160,175,0.35)'; g.lineWidth = 2;
        g.strokeRect(x + 5, y + 5, w - 10, h - 10);
        x += w;
      }
      y += h;
    }
    // irrigation ditch
    g.fillStyle = 'rgba(40,52,64,0.8)'; g.fillRect(0, S * 0.62, S, 10);
    // large-scale snow drift variation
    noiseFill(g, S, S, (x, y, r, gg, b) => {
      const n = fbm(x / 300, y / 300, 1.7, 3) * 0.5 + fbm(x / 40, y / 40, 3.1, 2) * 0.25;
      const k = 1 + n * 0.35;
      return [Math.min(255, r * k), Math.min(255, gg * k), Math.min(255, b * k)];
    });
  }, { repeat: [1, 1] });
  return color;
});

// ---------- Generic noise textures ----------
export const noiseTex = (key, base, amp, scale, opts = {}) => once('noise' + key, () => canvasTex(512, 512, (g) => {
  g.fillStyle = base; g.fillRect(0, 0, 512, 512);
  noiseFill(g, 512, 512, (x, y, r, gg, b) => {
    const n = fbm(x / scale, y / scale, 4.2, 5) + (Math.random() - 0.5) * 0.15;
    const k = 1 + n * amp;
    return [r * k, gg * k, b * k];
  });
}, { repeat: [1, 1], ...opts }));

export const concreteTex = () => noiseTex('concrete', '#8d8c88', 0.45, 60);
export const rockTex = () => noiseTex('rock', '#5d5852', 0.9, 30);
export const darkRockTex = () => noiseTex('drock', '#2a2630', 1.0, 24);

// ---------- Taiwan house facade (1 module = 4m wide, 4 floors) ----------
const tileColors = ['#d9cfc0', '#e4e0d8', '#c9a88f', '#b7b9b4', '#d8c2b0', '#9fa7a8'];
export function facadeTex(variant) {
  return once('facade' + variant, () => {
    const R = rng(100 + variant);
    const W = 512, H = 1024, FH = H / 4;
    const tile = tileColors[variant % tileColors.length];
    const lit = [];
    const color = canvasTex(W, H, (g) => {
      g.fillStyle = tile; g.fillRect(0, 0, W, H);
      // 二丁掛 small tiles
      g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1;
      for (let y = 0; y < H; y += 8) {
        g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
        for (let x = (y / 8) % 2 ? 0 : 12; x < W; x += 24) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 8); g.stroke(); }
      }
      // grime streaks
      for (let i = 0; i < 40; i++) {
        const x = R.range(0, W), y0 = R.range(0, H * 0.8);
        const grd = g.createLinearGradient(0, y0, 0, y0 + 200);
        grd.addColorStop(0, 'rgba(40,35,30,0.18)'); grd.addColorStop(1, 'rgba(40,35,30,0)');
        g.fillStyle = grd; g.fillRect(x, y0, R.range(2, 8), 200);
      }
      // floors (top 3 rows = floors 4..2, bottom row = ground floor)
      for (let f = 0; f < 4; f++) {
        const y0 = f * FH;
        // floor slab band
        g.fillStyle = 'rgba(60,55,50,0.25)'; g.fillRect(0, y0 + FH - 10, W, 10);
        if (f < 3) {
          // window with aluminium frame + iron grille (鐵窗)
          const wx = 70, wy = y0 + 60, ww = 370, wh = 140;
          const on = R() < 0.55;
          lit.push(on);
          g.fillStyle = on ? '#3b2d1c' : '#1b2026'; g.fillRect(wx, wy, ww, wh);
          // curtain
          if (on) { g.fillStyle = R() < 0.5 ? '#c99b5d' : '#d6c6a0'; g.fillRect(wx + 5, wy + 5, ww * R.range(0.3, 0.6), wh - 10); }
          g.strokeStyle = '#b8bcbf'; g.lineWidth = 6; g.strokeRect(wx, wy, ww, wh);
          g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.stroke();
          // iron cage protruding look
          g.strokeStyle = 'rgba(40,40,40,0.85)'; g.lineWidth = 3;
          for (let x = wx - 10; x <= wx + ww + 10; x += 22) { g.beginPath(); g.moveTo(x, wy - 12); g.lineTo(x, wy + wh + 12); g.stroke(); }
          g.lineWidth = 4; g.strokeRect(wx - 12, wy - 12, ww + 24, wh + 24);
          // AC unit
          if (R() < 0.6) { g.fillStyle = '#dedad2'; g.fillRect(wx + ww - 90, wy + wh + 18, 80, 40); g.fillStyle = '#777'; g.fillRect(wx + ww - 80, wy + wh + 24, 40, 28); }
          // rust drips
          g.fillStyle = 'rgba(110,60,30,0.25)';
          for (let k = 0; k < 6; k++) g.fillRect(wx + R.range(0, ww), wy + wh + 12, 2, R.range(20, 70));
        } else {
          // ground floor: rolling shutter 鐵捲門 or shop
          const open = R() < 0.5;
          lit.push(open);
          const sx = 30, sy = y0 + 40, sw = 452, sh = FH - 50;
          if (open) {
            g.fillStyle = '#4a3a22'; g.fillRect(sx, sy, sw, sh);
            g.fillStyle = 'rgba(255,230,170,0.5)'; g.fillRect(sx + 20, sy + 20, sw - 40, sh - 40);
          } else {
            g.fillStyle = '#8f9496'; g.fillRect(sx, sy, sw, sh);
            g.fillStyle = 'rgba(0,0,0,0.25)';
            for (let y = sy; y < sy + sh; y += 7) g.fillRect(sx, y, sw, 2);
          }
          // awning
          g.fillStyle = '#5b6770'; g.fillRect(0, sy - 30, W, 18);
        }
      }
    });
    const emissive = canvasTex(W, H, (g) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      for (let f = 0; f < 4; f++) {
        const y0 = f * FH;
        if (!lit[f]) continue;
        if (f < 3) {
          const grd = g.createLinearGradient(0, y0 + 60, 0, y0 + 200);
          grd.addColorStop(0, '#ffcf8a'); grd.addColorStop(1, '#c9853f');
          g.fillStyle = grd; g.fillRect(75, y0 + 65, 360, 130);
          g.fillStyle = '#000';
          for (let x = 60; x <= 450; x += 22) g.fillRect(x, y0 + 48, 3, 164);
        } else {
          g.fillStyle = '#fff0d0'; g.fillRect(50, y0 + 60, 412, FH - 90);
        }
      }
    });
    return { color, emissive };
  });
}

export const corrugatedTex = () => once('corr', () => canvasTex(256, 256, (g) => {
  g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    const grd = g.createLinearGradient(x, 0, x + 16, 0);
    grd.addColorStop(0, '#9a9a9a'); grd.addColorStop(0.5, '#ffffff'); grd.addColorStop(1, '#9a9a9a');
    g.fillStyle = grd; g.fillRect(x, 0, 16, 256);
  }
  noiseFill(g, 256, 256, (x, y, r, gg, b) => {
    const n = fbm(x / 30, y / 30, 9, 3);
    const rust = Math.max(0, n) * 1.4;
    return [r * (1 - rust * 0.2), gg * (1 - rust * 0.45), b * (1 - rust * 0.7)];
  });
}, { repeat: [1, 1] }));

// ---------- Palm ----------
export const frondTex = () => once('frond', () => canvasTex(256, 1024, (g) => {
  g.clearRect(0, 0, 256, 1024);
  const R = rng(5);
  g.strokeStyle = '#6b7a3a'; g.lineWidth = 6;
  g.beginPath(); g.moveTo(128, 1024); g.lineTo(128, 0); g.stroke();
  for (let y = 980; y > 20; y -= 14) {
    const len = 115 * Math.sin(Math.PI * (1 - y / 1024)) + 20;
    for (const s of [-1, 1]) {
      const droop = R.range(10, 40);
      const grd = g.createLinearGradient(128, y, 128 + s * len, y - 40 + droop);
      grd.addColorStop(0, '#5d7a2f'); grd.addColorStop(1, '#a9b98a');
      g.strokeStyle = grd; g.lineWidth = R.range(4, 7);
      g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * len * 0.5, y - 40, 128 + s * len, y - 40 + droop); g.stroke();
      // snow dusting
      g.strokeStyle = 'rgba(240,245,255,0.55)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(128 + s * 10, y - 4); g.quadraticCurveTo(128 + s * len * 0.5, y - 44, 128 + s * len * 0.8, y - 38); g.stroke();
    }
  }
}));

export const trunkTex = () => once('trunk', () => canvasTex(128, 512, (g) => {
  g.fillStyle = '#8c8a7d'; g.fillRect(0, 0, 128, 512);
  for (let y = 0; y < 512; y += 9) { g.fillStyle = 'rgba(40,40,30,0.35)'; g.fillRect(0, y, 128, 2); }
  noiseFill(g, 128, 512, (x, y, r, gg, b) => { const k = 1 + fbm(x / 20, y / 20, 2, 3) * 0.4; return [r * k, gg * k, b * k]; });
}, { repeat: [1, 1] }));

// ---------- Interior ----------
export const fabricTex = () => once('fabric', () => canvasTex(256, 256, (g) => {
  g.fillStyle = '#2f4e86'; g.fillRect(0, 0, 256, 256);
  noiseFill(g, 256, 256, (x, y, r, gg, b) => {
    const weave = ((x % 4) < 2) !== ((y % 4) < 2) ? 1.08 : 0.94;
    const fleck = Math.random() < 0.03 ? 1.6 : 1;
    const k = weave * fleck * (1 + (Math.random() - 0.5) * 0.15);
    return [r * k, gg * k, b * k];
  });
  // subtle pattern (wave motif)
  g.strokeStyle = 'rgba(120,170,230,0.25)'; g.lineWidth = 2;
  for (let y = 16; y < 256; y += 32) {
    g.beginPath();
    for (let x = 0; x <= 256; x += 4) g.lineTo(x, y + Math.sin(x / 16) * 5);
    g.stroke();
  }
}, { repeat: [3, 3] }));

export const floorTex = () => once('floor', () => canvasTex(512, 512, (g) => {
  g.fillStyle = '#6d7377'; g.fillRect(0, 0, 512, 512);
  noiseFill(g, 512, 512, (x, y, r, gg, b) => {
    const s = Math.random();
    const k = s < 0.05 ? 1.35 : s > 0.96 ? 0.7 : 1 + (Math.random() - 0.5) * 0.08;
    return [r * k, gg * k, b * k];
  });
  g.fillStyle = 'rgba(30,30,30,0.15)'; g.fillRect(0, 250, 512, 3);
}, { repeat: [10, 2] }));

export const wallTex = () => once('wall', () => canvasTex(256, 256, (g) => {
  g.fillStyle = '#d9d6cc'; g.fillRect(0, 0, 256, 256);
  noiseFill(g, 256, 256, (x, y, r, gg, b) => { const k = 1 + (Math.random() - 0.5) * 0.04 + fbm(x / 50, y / 50, 7, 2) * 0.05; return [r * k, gg * k, b * k]; });
}, { repeat: [8, 2] }));

export function textTex(lines, opts = {}) {
  const W = opts.w || 512, H = opts.h || 256;
  return canvasTex(W, H, (g) => {
    g.fillStyle = opts.bg || '#123'; g.fillRect(0, 0, W, H);
    if (opts.border) { g.strokeStyle = opts.border; g.lineWidth = 10; g.strokeRect(5, 5, W - 10, H - 10); }
    g.fillStyle = opts.fg || '#fff';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const n = lines.length;
    lines.forEach((l, i) => {
      const size = (opts.sizes && opts.sizes[i]) || (opts.size || 80);
      g.font = `${opts.weight || 700} ${size}px "Noto Sans TC", "WenQuanYi Zen Hei", sans-serif`;
      if (opts.vertical) {
        const chars = [...l];
        chars.forEach((ch, j) => g.fillText(ch, W / 2, (j + 0.5) * H / chars.length));
      } else g.fillText(l, W / 2, (i + 0.5) * H / n);
    });
  });
}

// LED dot-matrix destination board (dynamic)
export function ledBoard() {
  const W = 512, H = 96;
  const tex = canvasTex(W, H, () => {});
  const c = tex.userData.canvas, g = c.getContext('2d');
  const src = document.createElement('canvas'); src.width = 2000; src.height = 16;
  const sg = src.getContext('2d');
  sg.fillStyle = '#000'; sg.fillRect(0, 0, 2000, 16);
  sg.fillStyle = '#fff'; sg.font = '14px "WenQuanYi Zen Hei", sans-serif'; sg.textBaseline = 'top';
  sg.fillText('往 花蓮  Hualien    第147次  區間快 R3000    下一站：彰化    ⚠ 本列車不停靠任何車站    請勿注視窗外超過十秒', 4, 1);
  const data = sg.getImageData(0, 0, 2000, 16).data;
  tex.userData.draw = (t, mode = 0) => {
    g.fillStyle = '#060302'; g.fillRect(0, 0, W, H);
    const cols = 96, rows = 16, cw = W / cols, ch = H / rows;
    const off = Math.floor(t * 18) % 1500;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      let sx = mode === 0 ? (x + off) : x;
      const on = data[(y * 2000 + (sx % 2000)) * 4] > 100;
      const glitch = mode === 2 && Math.random() < 0.3;
      g.fillStyle = (on !== glitch) ? '#ff8a1e' : '#2a1207';
      g.beginPath(); g.arc(x * cw + cw / 2, y * ch + ch / 2, cw * 0.36, 0, 6.283); g.fill();
    }
    tex.needsUpdate = true;
  };
  tex.userData.draw(0);
  return tex;
}

export const frostTex = () => once('frost', () => canvasTex(512, 512, (g) => {
  g.clearRect(0, 0, 512, 512);
  noiseFill(g, 512, 512, (x, y) => {
    const ex = Math.min(x, 511 - x) / 512, ey = Math.min(y, 511 - y) / 512;
    const e = Math.min(ex, ey * 1.4);
    const n = fbm(x / 22, y / 22, 0.3, 5);
    let a = Math.max(0, 0.16 - e) / 0.16 + n * 0.8;
    a = Math.max(0, Math.min(1, a * 1.2 - 0.25));
    const crystal = Math.random() < 0.02 ? 0.3 : 0;
    return [230, 240, 255, Math.floor((a * 0.85 + crystal * a) * 255)];
  });
}, { srgb: true }));

export const roofTileTex = (color = '#c0602a') => once('rooftile' + color, () => canvasTex(256, 256, (g) => {
  g.fillStyle = color; g.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 16) {
    const grd = g.createLinearGradient(x, 0, x + 16, 0);
    grd.addColorStop(0, 'rgba(0,0,0,0.35)'); grd.addColorStop(0.5, 'rgba(255,255,255,0.15)'); grd.addColorStop(1, 'rgba(0,0,0,0.35)');
    g.fillStyle = grd; g.fillRect(x, 0, 16, 256);
  }
  for (let y = 0; y < 256; y += 24) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(0, y, 256, 3); }
}, { repeat: [4, 2] }));

export const ballastTex = () => once('ballast', () => canvasTex(512, 512, (g) => {
  // track bed: ballast + concrete sleepers, snow covered (tile = 6m along x)
  g.fillStyle = '#9da3a8'; g.fillRect(0, 0, 512, 512);
  noiseFill(g, 512, 512, (x, y, r) => {
    const n = Math.random();
    const v = 120 + n * 110;
    const snow = fbm(x / 40, y / 40, 2, 3) > -0.05 ? 1 : 0;
    const s = snow ? 225 + n * 25 : v;
    return [s, s + 3, s + 8];
  });
  for (let i = 0; i < 10; i++) {
    const x = i * 51.2 + 8;
    g.fillStyle = '#8b8a86'; g.fillRect(x, 120, 22, 272);
    g.fillStyle = 'rgba(240,244,250,0.9)'; g.fillRect(x, 120, 22, 8 + Math.random() * 30);
  }
}, { repeat: [1, 1] }));

export const sootTex = () => noiseTex('soot', '#ffffff', 0.25, 20);
