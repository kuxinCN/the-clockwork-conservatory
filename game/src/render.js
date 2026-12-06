// render.js — every picture in The Clockwork Conservatory is painted here, in code:
// layered gradients, silhouettes and glows on a 2D canvas. No image files, no network.
'use strict';

export const W = 1280;
export const H = 720;
export const PLAY_H = 576; // scene area; the panel below holds dialogue + inventory

function lgrad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function rgrad(ctx, x, y, r0, r1, stops) {
  const g = ctx.createRadialGradient(x, y, r0, x, y, r1);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function ellipse(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function rr(ctx, x, y, w, h, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
}

// ---------------------------------------------------------------- item icons
export function drawItemIcon(ctx, id, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineWidth = Math.max(2, s * 0.07);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const u = s / 48; // icons are drawn in a 48x48 box
  ctx.scale(u, u);
  ctx.translate(-24, -24);
  if (id === 'jar_empty' || id === 'jar_fireflies') {
    ctx.strokeStyle = '#cfe8ff'; ctx.fillStyle = 'rgba(190,225,255,0.16)';
    ctx.beginPath(); ctx.roundRect(13, 10, 22, 30, 5); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#8a6f3c'; ctx.beginPath(); ctx.moveTo(15, 10); ctx.lineTo(33, 10); ctx.stroke();
    if (id === 'jar_fireflies') {
      ctx.fillStyle = '#ffe066';
      for (const [fx, fy, fr] of [[20, 22, 2.6], [27, 29, 3.1], [21, 33, 2.2]]) { ctx.beginPath(); ctx.arc(fx, fy, fr, 0, 7); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,224,102,0.25)';
      ctx.beginPath(); ctx.arc(24, 27, 11, 0, 7); ctx.fill();
    }
  } else if (id === 'crank') {
    ctx.strokeStyle = '#d9a441';
    ctx.beginPath(); ctx.moveTo(10, 34); ctx.lineTo(26, 34); ctx.lineTo(26, 16); ctx.lineTo(38, 16); ctx.stroke();
    ctx.fillStyle = '#8a5a2b'; ctx.beginPath(); ctx.arc(38, 16, 4.6, 0, 7); ctx.fill();
    ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(10, 34, 5, 0, 7); ctx.fill();
  } else if (id === 'honeycomb') {
    ctx.fillStyle = '#f6b73c'; ctx.strokeStyle = '#c47f17';
    for (const [hx, hy] of [[17, 18], [28, 18], [22.5, 27], [17, 36], [28, 36]]) {
      ctx.beginPath();
      for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + 0.5; const px = hx + 6.4 * Math.cos(a), py = hy + 6.4 * Math.sin(a); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
  } else if (id === 'key') {
    ctx.strokeStyle = '#f2c14e';
    ctx.beginPath(); ctx.arc(17, 17, 7.5, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(22.5, 22.5); ctx.lineTo(38, 38); ctx.moveTo(31, 31); ctx.lineTo(37, 27); ctx.moveTo(35, 35); ctx.lineTo(40, 31); ctx.stroke();
  } else if (id === 'can_empty' || id === 'can_full') {
    ctx.fillStyle = id === 'can_full' ? '#5b8dd9' : '#7d8aa0';
    ctx.beginPath(); ctx.moveTo(14, 16); ctx.lineTo(34, 16); ctx.lineTo(31, 40); ctx.lineTo(17, 40); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#e8b23a';
    ctx.beginPath(); ctx.moveTo(34, 20); ctx.quadraticCurveTo(45, 24, 40, 33); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(14, 22); ctx.lineTo(6, 15); ctx.stroke();
    ctx.fillStyle = '#e8b23a'; ctx.beginPath(); ctx.arc(6, 14, 3, 0, 7); ctx.fill();
    if (id === 'can_full') { ctx.fillStyle = '#bfe0ff'; ellipse(ctx, 24, 13, 9, 3, '#bfe0ff'); }
  }
  ctx.restore();
}

// ------------------------------------------------------------------- helpers
function plantSilhouette(ctx, x, base, s, color, flip) {
  ctx.save(); ctx.translate(x, base); ctx.scale(flip * s, s);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(4, -46, -3, -84); ctx.stroke();
  for (const [lx, ly, a] of [[-3, -80, -0.7], [-1, -58, 0.8], [-2, -36, -0.9]]) {
    ctx.save(); ctx.translate(lx, ly); ctx.rotate(a);
    ctx.beginPath(); ctx.ellipse(16, 0, 17, 6.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

function drawPim(ctx, G) {
  const p = G.pim;
  const bob = p.walking ? Math.abs(Math.sin(p.phase)) * 4 : Math.sin(G.t * 1.6) * 1.6;
  const x = p.x, y = p.y - bob;
  ctx.save(); ctx.translate(x, y);
  // shadow
  ellipse(ctx, 0, 4 + bob, 30, 7, 'rgba(0,0,0,0.30)');
  // legs
  ctx.strokeStyle = '#3c465e'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const lp = p.walking ? Math.sin(p.phase) * 10 : 0;
  ctx.beginPath(); ctx.moveTo(-8, -26); ctx.lineTo(-9 + lp, -2); ctx.moveTo(8, -26); ctx.lineTo(9 - lp, -2); ctx.stroke();
  // body: rounded copper pot-belly
  const body = lgrad(ctx, -24, -78, 24, -20, [[0, '#e8975a'], [0.55, '#c96f35'], [1, '#9c4f22']]);
  rr(ctx, -25, -80, 50, 56, 20, body);
  ctx.fillStyle = 'rgba(255,255,255,0.20)'; ellipse(ctx, -9, -62, 9, 15, 'rgba(255,255,255,0.20)');
  // belly gauge
  ellipse(ctx, 4, -46, 9, 9, '#ffe9b0');
  ctx.strokeStyle = '#7a3c14'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(4, -46); ctx.lineTo(4 + Math.sin(G.t * 2) * 5, -51); ctx.stroke();
  // scarf
  rr(ctx, -24, -84, 48, 10, 5, '#3f9e63');
  ctx.fillStyle = '#358552'; ctx.beginPath(); ctx.moveTo(14, -76); ctx.lineTo(26, -76); ctx.lineTo(22, -58); ctx.lineTo(15, -60); ctx.closePath(); ctx.fill();
  // arms
  ctx.strokeStyle = '#b25f28'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(-24, -66); ctx.quadraticCurveTo(-36, -52, -31, -38); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(24, -66); ctx.quadraticCurveTo(36, -52, 31, -38); ctx.stroke();
  // head: glass dome with a sprout inside
  ctx.fillStyle = 'rgba(190,230,255,0.30)';
  ctx.beginPath(); ctx.arc(0, -104, 24, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#dfeaf2'; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, -104, 24, Math.PI, 0); ctx.stroke();
  ctx.strokeStyle = '#57b368'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -106); ctx.quadraticCurveTo(1, -116, 0, -122); ctx.stroke();
  ctx.fillStyle = '#6fce7e';
  ctx.beginPath(); ctx.ellipse(-6, -120, 7, 3.6, -0.6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(6, -122, 7, 3.6, 0.6, 0, 7); ctx.fill();
  // face plate + eye
  rr(ctx, -17, -102, 34, 20, 9, '#232c42');
  const look = p.face >= 0 ? 3 : -3;
  ctx.fillStyle = '#8ef2ff'; ellipse(ctx, look, -92, 5.5, 6.5, '#8ef2ff');
  ctx.fillStyle = 'rgba(142,242,255,0.35)'; ellipse(ctx, look, -92, 10, 11, 'rgba(142,242,255,0.35)');
  // antenna lamp (glows when carrying fireflies)
  ctx.strokeStyle = '#8a93a6'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(16, -122); ctx.quadraticCurveTo(24, -132, 30, -130); ctx.stroke();
  const glow = G.has('jar_fireflies');
  ctx.fillStyle = glow ? '#ffe066' : '#ffd9a0';
  ctx.beginPath(); ctx.arc(31, -130, 4.5, 0, 7); ctx.fill();
  if (glow) { ctx.fillStyle = 'rgba(255,224,102,0.20)'; ctx.beginPath(); ctx.arc(31, -130, 13, 0, 7); ctx.fill(); }
  ctx.restore();
}

function drawMoss(ctx, G) {
  ctx.save(); ctx.translate(175, 548);
  ellipse(ctx, 0, 6, 62, 10, 'rgba(0,0,0,0.30)');
  // shell
  const sh = lgrad(ctx, -52, -52, 52, 0, [[0, '#5d8a4a'], [1, '#3c6130']]);
  ctx.fillStyle = sh;
  ctx.beginPath(); ctx.arc(0, 0, 52, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#6fa055';
  for (const [mx, my, mr] of [[-28, -30, 13], [4, -42, 15], [30, -24, 11], [-4, -16, 10]]) ellipse(ctx, mx, my, mr, mr * 0.6, '#6fa055');
  ctx.fillStyle = '#87b96b';
  for (const [mx, my] of [[-20, -44], [14, -52], [36, -34]]) { ctx.beginPath(); ctx.ellipse(mx, my, 5, 2.4, 0.4, 0, 7); ctx.fill(); }
  // head
  ellipse(ctx, 58, -12, 17, 12, '#7d9b6a');
  ctx.fillStyle = '#1d2419'; ellipse(ctx, 63, -15, 2.6, 3.4, '#1d2419');
  if (Math.sin(G.t * 0.7) > 0.96) { ctx.fillStyle = '#7d9b6a'; ellipse(ctx, 63, -15, 3.4, 3.6, '#7d9b6a'); }
  ctx.strokeStyle = '#5c7350'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(66, -7, 5, 0.3, 1.7); ctx.stroke();
  // feet
  ctx.fillStyle = '#74945f'; ellipse(ctx, -34, 2, 13, 6, '#74945f'); ellipse(ctx, 30, 2, 13, 6, '#74945f');
  ctx.restore();
}

function drawBloom(ctx, G, x, y, open) {
  ctx.save(); ctx.translate(x, y);
  // pedestal pot
  const pot = lgrad(ctx, -46, 0, 46, 74, [[0, '#8a5a34'], [1, '#5f3c1f']]);
  ctx.fillStyle = pot;
  ctx.beginPath(); ctx.moveTo(-46, 6); ctx.lineTo(46, 6); ctx.lineTo(34, 74); ctx.lineTo(-34, 74); ctx.closePath(); ctx.fill();
  rr(ctx, -52, -4, 104, 14, 6, '#a06a3a');
  // stem + leaves
  ctx.strokeStyle = '#3f7d3a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 4); ctx.quadraticCurveTo(-8, -52, 0, -104); ctx.stroke();
  ctx.fillStyle = '#4c9440';
  ctx.beginPath(); ctx.ellipse(-24, -34, 24, 9, -0.5, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.ellipse(24, -58, 22, 8.5, 0.5, 0, 7); ctx.fill();
  // flower head
  ctx.translate(0, -118);
  if (open > 0.02) {
    ctx.fillStyle = `rgba(255,190,90,${0.20 * open})`;
    ctx.beginPath(); ctx.arc(0, 0, 74 * open + 10, 0, 7); ctx.fill();
  }
  const petal = (ang, len, wid, col) => {
    ctx.save(); ctx.rotate(ang);
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.ellipse(len / 2 + 4, 0, len / 2, wid, 0, 0, 7); ctx.fill();
    ctx.restore();
  };
  const spread = 0.25 + open * 0.95;
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.42 * spread - 0.2;
    petal(a, 26 + open * 40, 10 + open * 6, i % 2 ? '#e56aa0' : '#f285b5');
  }
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.5 * spread + 0.15;
    petal(a, 18 + open * 28, 8 + open * 5, '#f7a8c4');
  }
  ellipse(ctx, 0, 0, 10 + open * 5, 9 + open * 4, '#ffd34d');
  ctx.fillStyle = '#e8973c';
  for (const [sx, sy] of [[-4, -3], [4, -2], [0, 4], [-3, 3]]) ellipse(ctx, sx, sy, 1.8, 1.8, '#e8973c');
  ctx.restore();
}

// -------------------------------------------------------------------- scenes
function greenhouse(ctx, G) {
  const open = G.flags.domeOpen;
  const sky = lgrad(ctx, 0, 0, 0, PLAY_H, open
    ? [[0, '#7ec8f7'], [0.5, '#bfe6ff'], [1, '#fdf3d8']]
    : [[0, '#5d7fb8'], [0.55, '#93aed6'], [1, '#e8d9b8']]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, PLAY_H);
  // sun + clouds
  ctx.fillStyle = open ? 'rgba(255,236,160,0.95)' : 'rgba(255,240,200,0.55)';
  ctx.beginPath(); ctx.arc(1010, 92, open ? 46 : 38, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  for (const [cx, cy, cs] of [[240, 84, 1], [760, 56, 0.7], [480, 120, 0.55]]) {
    ellipse(ctx, cx, cy, 52 * cs, 15 * cs, 'rgba(255,255,255,0.75)');
    ellipse(ctx, cx + 34 * cs, cy + 4 * cs, 38 * cs, 12 * cs, 'rgba(255,255,255,0.65)');
  }
  // distant hills through the glass
  ctx.fillStyle = 'rgba(110,160,110,0.5)';
  ctx.beginPath(); ctx.moveTo(0, 420); ctx.quadraticCurveTo(320, 330, 640, 405); ctx.quadraticCurveTo(960, 470, 1280, 390); ctx.lineTo(1280, PLAY_H); ctx.lineTo(0, PLAY_H); ctx.closePath(); ctx.fill();
  // dome glass: two arcs (the halves slide apart when open) + radial ribs,
  // drawn as sampled polylines so the stroke follows the curve exactly.
  ctx.save();
  ctx.strokeStyle = 'rgba(70,90,120,0.85)'; ctx.lineCap = 'round';
  const slide = open ? 110 : 0;
  const arcPath = (cx, r, a0, a1) => {
    ctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const a = a0 + (a1 - a0) * (i / 40);
      const px = cx + Math.cos(a) * r, py = 610 + Math.sin(a) * r;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
  };
  ctx.lineWidth = 9;
  for (const sgn of [-1, 1]) {
    arcPath(640 + sgn * slide, 560, Math.PI * 1.18, Math.PI * 1.82);
    arcPath(640 + sgn * slide, 430, Math.PI * 1.15, Math.PI * 1.85);
  }
  ctx.lineWidth = 6;
  for (let i = 0; i <= 6; i++) {
    const a = Math.PI * (1.12 + i * 0.126);
    ctx.beginPath();
    ctx.moveTo(640 + Math.cos(a) * 428, 610 + Math.sin(a) * 428);
    ctx.lineTo(640 + Math.cos(a) * 560, 610 + Math.sin(a) * 560);
    ctx.stroke();
  }
  ctx.restore();
  if (open) { // sunbeam
    const beam = lgrad(ctx, 0, 60, 0, 520, [[0, 'rgba(255,240,170,0.40)'], [1, 'rgba(255,240,170,0.02)']]);
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(560, 40); ctx.lineTo(760, 40); ctx.lineTo(830, 520); ctx.lineTo(500, 520); ctx.closePath(); ctx.fill();
  }
  // floor
  ctx.fillStyle = lgrad(ctx, 0, 470, 0, PLAY_H, [[0, '#8a6a44'], [1, '#6d5133']]);
  ctx.fillRect(0, 470, W, PLAY_H - 470);
  ctx.strokeStyle = 'rgba(0,0,0,0.16)'; ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(0, 488 + i * 16); ctx.lineTo(W, 488 + i * 16); ctx.stroke(); }
  // hanging vines
  ctx.strokeStyle = '#3f7d3a'; ctx.lineWidth = 4;
  for (const [vx, vl] of [[150, 120], [420, 84], [880, 104], [1130, 76]]) {
    ctx.beginPath(); ctx.moveTo(vx, 96); ctx.quadraticCurveTo(vx + 12, 96 + vl / 2, vx, 96 + vl); ctx.stroke();
    ctx.fillStyle = '#57a047';
    for (let k = 1; k <= 3; k++) ellipse(ctx, vx + (k % 2 ? 8 : -8), 96 + (vl * k) / 3.4, 9, 4.6, '#57a047');
  }
  // background plants
  plantSilhouette(ctx, 90, 478, 1.15, '#476b3d', 1);
  plantSilhouette(ctx, 1180, 482, 1.3, '#3f6337', -1);
  plantSilhouette(ctx, 520, 476, 0.8, '#527a45', 1);
  // shelf with the jar
  rr(ctx, 300, 300, 150, 12, 4, '#7a5636');
  rr(ctx, 312, 312, 10, 44, 3, '#654628'); rr(ctx, 428, 312, 10, 44, 3, '#654628');
  ellipse(ctx, 505, 292, 26, 20, '#b5526a'); // spare pot plant
  plantSilhouette(ctx, 505, 292, 0.55, '#4c7a40', 1);
  if (!G.flags.jarTaken) drawItemIcon(ctx, 'jar_empty', 330, 256, 46);
  // bench with the watering can
  rr(ctx, 150, 452, 210, 14, 4, '#7a5636');
  rr(ctx, 162, 466, 12, 34, 3, '#654628'); rr(ctx, 336, 466, 12, 34, 3, '#654628');
  if (!G.flags.canTaken) drawItemIcon(ctx, 'can_empty', 192, 398, 52);
  // fireflies cluster near the hanging plants
  for (const f of G.motes) {
    const fx = 430 + f.x * 220 + Math.sin(G.t * 0.9 + f.p) * 14;
    const fy = 190 + f.y * 110 + Math.cos(G.t * 0.7 + f.p) * 10;
    ctx.fillStyle = 'rgba(255,224,102,0.28)'; ctx.beginPath(); ctx.arc(fx, fy, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffe066'; ctx.beginPath(); ctx.arc(fx, fy, 2.6, 0, 7); ctx.fill();
  }
  // the Heart Bloom on its pedestal
  ellipse(ctx, 640, 512, 90, 14, 'rgba(0,0,0,0.22)');
  drawBloom(ctx, G, 640, 428, G.bloomOpen);
  rr(ctx, 566, 500, 148, 12, 5, '#5d7a52');
  // pump (right side)
  ctx.save(); ctx.translate(985, 500);
  ellipse(ctx, 0, 6, 74, 10, 'rgba(0,0,0,0.25)');
  rr(ctx, -16, -96, 32, 96, 8, '#4d6b8a');
  rr(ctx, -26, -108, 52, 16, 6, '#3c546e');
  ctx.fillStyle = '#6f96bd'; ctx.beginPath(); ctx.moveTo(14, -70); ctx.quadraticCurveTo(58, -64, 62, -30); ctx.lineTo(48, -26); ctx.quadraticCurveTo(44, -52, 12, -54); ctx.closePath(); ctx.fill();
  if (G.flags.pumpFixed) { // the crank, fitted
    ctx.save(); ctx.translate(-30, -84); ctx.rotate(Math.sin(G.t * 1.2) * 0.06);
    ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-26, 0); ctx.lineTo(-26, -20); ctx.stroke();
    ctx.fillStyle = '#8a5a2b'; ctx.beginPath(); ctx.arc(-26, -22, 5.5, 0, 7); ctx.fill();
    ctx.restore();
    if (G.flags.canFull || G.flags.watered) { ctx.fillStyle = 'rgba(140,200,255,0.75)'; ctx.fillRect(52, -28, 7, 26); }
  } else {
    ctx.fillStyle = '#2e4257'; ctx.beginPath(); ctx.arc(-30, -84, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#89a7c4'; ctx.beginPath(); ctx.arc(-30, -84, 3.4, 0, 7); ctx.fill();
  }
  ctx.restore();
  // ladder to the canopy (left)
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(76, 470); ctx.lineTo(96, 190); ctx.moveTo(128, 470); ctx.lineTo(144, 190); ctx.stroke();
  ctx.lineWidth = 6;
  for (let i = 0; i < 6; i++) { const y0 = 440 - i * 42; ctx.beginPath(); ctx.moveTo(80 + (440 - y0) * 0.075, y0); ctx.lineTo(132 + (440 - y0) * 0.06, y0); ctx.stroke(); }
  rr(ctx, 52, 150, 150, 34, 8, 'rgba(40,52,38,0.85)');
  // door to the shed (right edge)
  rr(ctx, 1186, 268, 94, 232, 8, '#6d4c2c');
  rr(ctx, 1198, 282, 70, 120, 6, '#7d5a36');
  ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(1258, 396, 5, 0, 7); ctx.fill();
  drawMoss(ctx, G);
}

function shed(ctx, G) {
  const lit = G.has('jar_fireflies');
  ctx.fillStyle = lgrad(ctx, 0, 0, 0, PLAY_H, [[0, '#4a3826'], [1, '#332619']]);
  ctx.fillRect(0, 0, W, PLAY_H);
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 4;
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(i * 160, 0); ctx.lineTo(i * 160, 470); ctx.stroke(); }
  ctx.fillStyle = '#2c2013'; ctx.fillRect(0, 470, W, PLAY_H - 470);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)';
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(0, 486 + i * 20); ctx.lineTo(W, 486 + i * 20); ctx.stroke(); }
  // window with dawn light
  rr(ctx, 980, 90, 170, 150, 8, '#1d2c46');
  ctx.fillStyle = lgrad(ctx, 980, 90, 980, 240, [[0, '#8fb6e8'], [1, '#d9c9a0']]);
  ctx.fillRect(988, 98, 154, 134);
  ctx.strokeStyle = '#54402a'; ctx.lineWidth = 8;
  ctx.strokeRect(984, 94, 162, 142);
  ctx.beginPath(); ctx.moveTo(1065, 94); ctx.lineTo(1065, 236); ctx.moveTo(984, 165); ctx.lineTo(1146, 165); ctx.stroke();
  // workbench + crank
  rr(ctx, 430, 420, 330, 16, 4, '#7a5636');
  rr(ctx, 446, 436, 14, 60, 3, '#5d3f24'); rr(ctx, 730, 436, 14, 60, 3, '#5d3f24');
  rr(ctx, 470, 356, 90, 64, 6, '#5d7a8a'); // toolbox
  rr(ctx, 640, 372, 70, 48, 6, '#8a5a34'); // small box
  if (!G.flags.crankTaken) drawItemIcon(ctx, 'crank', 566, 344, 58);
  // poster (a clue, pinned crooked)
  ctx.save(); ctx.translate(325, 275); ctx.rotate(-0.05);
  rr(ctx, -112, -74, 224, 148, 4, '#e8dcc0');
  ctx.fillStyle = '#c2452d'; ctx.beginPath(); ctx.arc(0, -66, 5, 0, 7); ctx.fill();
  ctx.fillStyle = '#7a4a21'; ctx.font = 'bold 16.5px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('THE KEEPER’S NOTES', 0, -38);
  ctx.font = '13px Georgia, serif'; ctx.fillStyle = '#5a4632';
  ctx.fillText('1. A pump needs its crank.', 0, -10);
  ctx.fillText('2. Bees trade sweet for shiny.', 0, 12);
  ctx.fillText('3. The Bloom drinks first,', 0, 34);
  ctx.fillText('then basks. Either order works.', 0, 54);
  ctx.restore();
  // crate with honeycomb
  rr(ctx, 852, 436, 150, 74, 5, '#7a5636');
  ctx.strokeStyle = '#5d3f24'; ctx.lineWidth = 5;
  ctx.strokeRect(858, 442, 138, 62);
  ctx.beginPath(); ctx.moveTo(858, 473); ctx.lineTo(996, 473); ctx.stroke();
  if (!G.flags.honeyTaken) drawItemIcon(ctx, 'honeycomb', 898, 372, 58);
  // watering tools silhouettes
  plantSilhouette(ctx, 150, 480, 1.0, '#241a10', 1);
  // exit door (left)
  rr(ctx, 34, 268, 96, 232, 8, '#54402a');
  ctx.fillStyle = '#d9b36a'; ctx.beginPath(); ctx.arc(112, 396, 5, 0, 7); ctx.fill();
  if (!lit) {
    ctx.fillStyle = 'rgba(5,6,14,0.88)'; ctx.fillRect(0, 0, W, PLAY_H);
    ctx.fillStyle = rgrad(ctx, 1065, 165, 10, 330, [[0, 'rgba(140,170,220,0.20)'], [1, 'rgba(140,170,220,0)']]);
    ctx.fillRect(700, 0, W - 700, PLAY_H);
    ctx.fillStyle = 'rgba(220,230,255,0.5)';
    ctx.font = 'italic 20px Georgia, serif'; ctx.textAlign = 'center';
  } else {
    const glow = rgrad(ctx, G.pim.x, G.pim.y - 90, 20, 340, [[0, 'rgba(255,224,102,0.20)'], [1, 'rgba(255,224,102,0)']]);
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, PLAY_H);
  }
}
function canopy(ctx, G) {
  const sky = lgrad(ctx, 0, 0, 0, PLAY_H, [[0, '#6db3ec'], [0.6, '#bfe0f7'], [1, '#ffeec9']]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, PLAY_H);
  ctx.fillStyle = 'rgba(255,238,170,0.95)'; ctx.beginPath(); ctx.arc(180, 96, 44, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  for (const [cx, cy, cs] of [[420, 80, 1], [900, 60, 0.8], [1150, 130, 0.6]]) {
    ellipse(ctx, cx, cy, 56 * cs, 16 * cs, 'rgba(255,255,255,0.85)');
    ellipse(ctx, cx + 38 * cs, cy + 5 * cs, 40 * cs, 12 * cs, 'rgba(255,255,255,0.7)');
  }
  // far treetops
  ctx.fillStyle = '#5d8a4e';
  for (const [tx, tr] of [[80, 90], [300, 70], [1080, 96], [1240, 74], [620, 56]]) ellipse(ctx, tx, 520, tr, tr * 0.62, '#5d8a4e');
  ctx.fillStyle = '#6fa055';
  for (const [tx, tr] of [[180, 60], [990, 66], [480, 44]]) ellipse(ctx, tx, 528, tr, tr * 0.6, '#6fa055');
  // the glass dome below the platform
  ctx.strokeStyle = 'rgba(70,90,120,0.9)'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.arc(640, 700, 330, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke();
  ctx.fillStyle = 'rgba(190,225,255,0.35)';
  ctx.beginPath(); ctx.arc(640, 700, 330, Math.PI * 1.15, Math.PI * 1.85); ctx.closePath(); ctx.fill();
  // wooden platform
  ctx.fillStyle = lgrad(ctx, 0, 486, 0, PLAY_H, [[0, '#96703f'], [1, '#77572e']]);
  ctx.fillRect(0, 486, W, PLAY_H - 486);
  ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) { ctx.beginPath(); ctx.moveTo(i * 170, 486); ctx.lineTo(i * 170 - 20, PLAY_H); ctx.stroke(); }
  ctx.strokeStyle = '#6d4c2c'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(0, 452); ctx.lineTo(W, 452); ctx.stroke();
  for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.moveTo(60 + i * 200, 452); ctx.lineTo(60 + i * 200, 492); ctx.stroke(); }
  // big branch with the hive
  ctx.strokeStyle = '#5d4026'; ctx.lineWidth = 20; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(700, 66); ctx.quadraticCurveTo(880, 96, 1060, 60); ctx.stroke();
  ctx.fillStyle = '#57a047';
  for (const [lx, ly] of [[760, 52], [960, 66], [1040, 44]]) { ellipse(ctx, lx, ly, 26, 10, '#57a047'); ellipse(ctx, lx + 16, ly + 6, 18, 8, '#4c9440'); }
  // hive
  ctx.save(); ctx.translate(888, 210);
  for (let i = 0; i < 5; i++) {
    const wdt = 52 - Math.abs(i - 2) * 9;
    rr(ctx, -wdt, -58 + i * 26, wdt * 2, 22, 10, i % 2 ? '#d99b2f' : '#e8ac3d');
  }
  ctx.fillStyle = '#7a4a12'; ellipse(ctx, 0, 52, 13, 7, '#7a4a12');
  ctx.restore();
  // bees (they swarm the honeycomb once fed)
  const fed = G.flags.beesFed;
  for (const b of G.bees) {
    const cx = fed ? 1085 : 888, cy = fed ? 400 : 215;
    const bx = cx + Math.cos(G.t * (1.4 + b.s) + b.p) * (fed ? 42 : 88);
    const by = cy + Math.sin(G.t * (2.1 + b.s) + b.p * 2) * (fed ? 20 : 52);
    ctx.fillStyle = '#f7c948'; ellipse(ctx, bx, by, 7, 5, '#f7c948');
    ctx.fillStyle = '#2c2c2c'; ctx.fillRect(bx - 1.6, by - 5, 3.2, 10);
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; ellipse(ctx, bx, by - 6, 5, 2.6, 'rgba(255,255,255,0.65)');
  }
  if (fed) drawItemIcon(ctx, 'honeycomb', 1061, 404, 48); // the comb, left on the rail for the bees
  if (fed && !G.flags.keyTaken) drawItemIcon(ctx, 'key', 864, 308, 50);
  // dome winch + lock (left)
  ctx.save(); ctx.translate(352, 430);
  rr(ctx, -46, -120, 92, 120, 8, '#54687e');
  ctx.fillStyle = '#71879e'; ctx.beginPath(); ctx.arc(0, -78, 34, 0, 7); ctx.fill();
  ctx.strokeStyle = '#39485c'; ctx.lineWidth = 6;
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; ctx.beginPath(); ctx.moveTo(0, -78); ctx.lineTo(Math.cos(a) * 30, -78 + Math.sin(a) * 30); ctx.stroke(); }
  if (G.flags.domeOpen) {
    ctx.fillStyle = '#57d977'; ellipse(ctx, 0, -24, 9, 9, '#57d977');
  } else {
    rr(ctx, -13, -38, 26, 30, 5, '#c9a227');
    ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(0, -38, 10, Math.PI, 0); ctx.stroke();
  }
  ctx.restore();
  // telescope (flavour + hint)
  ctx.save(); ctx.translate(150, 470);
  ctx.strokeStyle = '#39485c'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-14, -44); ctx.moveTo(0, 0); ctx.lineTo(16, -44); ctx.stroke();
  ctx.save(); ctx.translate(2, -58); ctx.rotate(-0.5);
  const tb = lgrad(ctx, -46, -10, 46, 10, [[0, '#7d5a34'], [1, '#a3763f']]);
  rr(ctx, -48, -10, 96, 20, 9, tb);
  ctx.fillStyle = '#9fd8ef'; ellipse(ctx, -46, 0, 5, 7, '#9fd8ef');
  ctx.restore(); ctx.restore();
  // way down (right)
  rr(ctx, 1150, 420, 104, 66, 8, 'rgba(40,52,38,0.85)');
  ctx.fillStyle = '#ffe9b0'; ctx.font = '26px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('↓', 1202, 464);
}

// ------------------------------------------------------------------ the frame
export function drawScene(ctx, G) {
  ctx.clearRect(0, 0, W, H);
  if (G.scene === 'greenhouse') greenhouse(ctx, G);
  else if (G.scene === 'shed') shed(ctx, G);
  else canopy(ctx, G);
  // sparkles from recent actions
  for (const s of G.sparkles) {
    const a = Math.max(0, 1 - s.age / 0.9);
    ctx.fillStyle = `rgba(255,230,140,${a})`;
    const r = 3 + s.age * 16;
    ctx.beginPath(); ctx.arc(s.x, s.y, r * 0.32, 0, 7); ctx.fill();
    ctx.fillRect(s.x - r, s.y - 1.4, r * 2, 2.8);
    ctx.fillRect(s.x - 1.4, s.y - r, 2.8, r * 2);
  }
  drawPim(ctx, G);
  // hotspot hover glow
  if (G.hover && !G.dialogue) {
    const h = G.hover;
    ctx.strokeStyle = 'rgba(255,240,180,0.85)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(h.x - 4, h.y - 4, h.w + 8, h.h + 8, 10); ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,180,0.10)';
    ctx.beginPath(); ctx.roundRect(h.x - 4, h.y - 4, h.w + 8, h.h + 8, 10); ctx.fill();
  }
  panel(ctx, G);
  if (G.title) titleScreen(ctx, G);
  if (G.ended) endScreen(ctx, G);
}

function panel(ctx, G) {
  ctx.fillStyle = '#141a2c'; ctx.fillRect(0, PLAY_H, W, H - PLAY_H);
  ctx.fillStyle = '#232c47'; ctx.fillRect(0, PLAY_H, W, 3);
  // verb / hover line
  ctx.font = '600 19px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  const verb = G.verbText();
  if (verb) {
    ctx.fillStyle = 'rgba(10,13,24,0.55)';
    const wdt = ctx.measureText(verb).width + 34;
    ctx.beginPath(); ctx.roundRect(W / 2 - wdt / 2, 14, wdt, 34, 17); ctx.fill();
    ctx.fillStyle = '#ffe9a8'; ctx.fillText(verb, W / 2, 38);
  }
  // dialogue box
  const d = G.dialogue;
  if (d) {
    if (d.who) { ctx.font = '700 16px system-ui, sans-serif'; ctx.textAlign = 'left'; ctx.fillStyle = '#8ef2ff'; ctx.fillText(d.who, 34, PLAY_H + 34); }
    ctx.font = '20px Georgia, serif'; ctx.fillStyle = '#f2ecd9'; ctx.textAlign = 'left';
    wrapText(ctx, d.text, 34, PLAY_H + (d.who ? 64 : 44), 800, 27);
    ctx.font = '13px system-ui, sans-serif'; ctx.fillStyle = '#8a93a6';
    ctx.fillText('click to continue ▸', 34, H - 14);
  } else {
    ctx.font = 'italic 17px Georgia, serif'; ctx.fillStyle = '#7787a3'; ctx.textAlign = 'left';
    ctx.fillText(G.hintLine(), 34, PLAY_H + 40);
  }
  // inventory strip
  ctx.font = '600 12.5px system-ui, sans-serif'; ctx.fillStyle = '#8a93a6'; ctx.textAlign = 'left';
  ctx.fillText('INVENTORY', 872, PLAY_H + 22);
  G.inventory.forEach((id, i) => {
    const x = 872 + i * 66, y = PLAY_H + 32;
    const sel = G.selected === id;
    rr(ctx, x, y, 58, 58, 10, sel ? '#3a4a75' : '#1d2438');
    ctx.strokeStyle = sel ? '#ffe066' : '#39466a'; ctx.lineWidth = sel ? 3 : 1.5;
    ctx.beginPath(); ctx.roundRect(x, y, 58, 58, 10); ctx.stroke();
    drawItemIcon(ctx, id, x + 29, y + 29, 48);
  });
  if (G.inventory.length === 0) {
    ctx.font = 'italic 14px Georgia, serif'; ctx.fillStyle = '#5d6a86';
    ctx.fillText('(empty — click things to pick them up)', 872, PLAY_H + 62);
  }
  // scene name + progress
  ctx.font = '600 13px system-ui, sans-serif'; ctx.fillStyle = '#66738f'; ctx.textAlign = 'right';
  ctx.fillText(G.sceneName().toUpperCase(), W - 18, H - 12);
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '', yy = y;
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { ctx.fillText(line, x, yy); line = w; yy += lh; }
    else line = t;
  }
  if (line) ctx.fillText(line, x, yy);
}

function titleScreen(ctx, G) {
  ctx.fillStyle = 'rgba(8,10,20,0.45)'; ctx.fillRect(0, 0, W, PLAY_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fdf6dd';
  ctx.font = '700 54px Georgia, serif';
  ctx.fillText('The Clockwork Conservatory', W / 2, 218);
  ctx.font = 'italic 21px Georgia, serif'; ctx.fillStyle = '#cfe3b8';
  ctx.fillText('A tiny point & click adventure in one dawn', W / 2, 258);
  ctx.font = '19px Georgia, serif'; ctx.fillStyle = '#e8e2cc';
  ctx.fillText('Pim, the little robot gardener, wakes before sunrise.', W / 2, 316);
  ctx.fillText('The Heart Bloom must drink and bask before the light arrives — or the garden sleeps forever.', W / 2, 344);
  ctx.font = '600 20px system-ui, sans-serif'; ctx.fillStyle = '#ffe066';
  ctx.fillText('— click anywhere to begin —', W / 2, 404);
}

function endScreen(ctx, G) {
  ctx.fillStyle = 'rgba(10,12,24,0.52)'; ctx.fillRect(0, 0, W, PLAY_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3c4'; ctx.font = '700 46px Georgia, serif';
  ctx.fillText('The Heart Bloom Wakes', W / 2, 208);
  ctx.font = 'italic 20px Georgia, serif'; ctx.fillStyle = '#dcebc9';
  ctx.fillText('Sunlight pours in, the pump hums, and somewhere below, Moss smiles in his sleep.', W / 2, 248);
  ctx.font = '19px system-ui, sans-serif'; ctx.fillStyle = '#e8e2cc';
  ctx.fillText(`Solved in ${G.stats.clicks} clicks · ${Math.max(1, Math.round(G.stats.seconds))} seconds · every puzzle complete`, W / 2, 300);
  ctx.font = '700 30px Georgia, serif'; ctx.fillStyle = '#ffe066';
  ctx.fillText('THE END', W / 2, 356);
  rr(ctx, W / 2 - 92, 386, 184, 46, 12, '#2c3a5e');
  ctx.strokeStyle = '#ffe066'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(W / 2 - 92, 386, 184, 46, 12); ctx.stroke();
  ctx.font = '600 18px system-ui, sans-serif'; ctx.fillStyle = '#ffe9a8';
  ctx.fillText('Play again', W / 2, 416);
}
