// Stillwater Dawn — all art is drawn with canvas paths at runtime.
// Layered dawn: sky, sun, three mountain ridges, mist, a reflective lake,
// a wooden dock and one patient silhouette. No images, no network.

export const VIEW = { w: 1088, h: 680, sceneW: 838, horizon: 318 };

function ridge(ctx, baseY, amp, color, seed, width) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY);
  for (let x = 0; x <= width; x += 14) {
    const y = baseY
      - Math.abs(Math.sin(x * 0.006 + seed)) * amp
      - Math.sin(x * 0.021 + seed * 2.7) * amp * 0.28
      - Math.sin(x * 0.052 + seed * 5.1) * amp * 0.1;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(width, baseY + 4);
  ctx.lineTo(0, baseY + 4);
  ctx.closePath();
  ctx.fill();
}

function pineLine(ctx, y, color, seed, width, scale = 1) {
  ctx.fillStyle = color;
  for (let x = 6; x < width; x += 17) {
    const h = (16 + ((x * 37 + seed * 91) % 23)) * scale;
    const w = h * 0.42;
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + w / 2, y);
    ctx.lineTo(x - w / 2, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x - 1.2, y - 2, 2.4, 4);
  }
}

export function drawSky(ctx, t, dawn) {
  const { sceneW, horizon } = VIEW;
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#2c3e63');
  sky.addColorStop(0.42, '#6d6a8f');
  sky.addColorStop(0.72, '#d98a6b');
  sky.addColorStop(1, '#f7c873');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, sceneW, horizon + 2);

  // Stars fading as dawn (0..1) takes over.
  ctx.fillStyle = 'rgba(255,246,220,0.85)';
  for (let i = 0; i < 46; i++) {
    const x = (i * 173) % sceneW;
    const y = (i * 67) % 150;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + i * 1.7));
    ctx.globalAlpha = (1 - dawn) * 0.8 * tw;
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // The sun, climbing with the morning.
  const sunX = sceneW * 0.68;
  const sunY = horizon - 26 - dawn * 92;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 190);
  glow.addColorStop(0, 'rgba(255,214,140,0.95)');
  glow.addColorStop(0.25, 'rgba(255,176,102,0.45)');
  glow.addColorStop(1, 'rgba(255,160,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = '#ffe9b8';
  ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff7dd';
  ctx.beginPath(); ctx.arc(sunX, sunY, 21, 0, Math.PI * 2); ctx.fill();

  // Slow dawn clouds, lit from underneath.
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 211 + t * (3 + i)) % (sceneW + 260)) - 130;
    const cy = 44 + i * 34;
    const cw = 90 + (i % 3) * 46;
    ctx.fillStyle = 'rgba(84,72,110,0.5)';
    cloud(ctx, cx, cy, cw);
    ctx.fillStyle = 'rgba(247,180,120,0.55)';
    cloud(ctx, cx, cy + 7, cw * 0.92);
  }

  ridge(ctx, horizon, 118, '#4a4a72', 1.7, sceneW);
  ridge(ctx, horizon, 76, '#3c4468', 4.2, sceneW);
  pineLine(ctx, horizon - 2, '#2c3a52', 3, sceneW, 0.8);
  ridge(ctx, horizon + 2, 34, '#26354e', 8.9, sceneW);
  pineLine(ctx, horizon + 2, '#1d2c40', 7, sceneW, 1.05);

  // Birds crossing the light.
  ctx.strokeStyle = 'rgba(38,40,66,0.85)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((t * 14 + i * 173) % (sceneW + 120)) - 60;
    const by = 92 + i * 22 + Math.sin(t * 1.3 + i * 2) * 5;
    const flap = Math.sin(t * 7 + i * 1.9) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 8, by + flap);
    ctx.quadraticCurveTo(bx - 2, by - 3, bx, by);
    ctx.quadraticCurveTo(bx + 2, by - 3, bx + 8, by + flap);
    ctx.stroke();
  }
}

function cloud(ctx, x, y, w) {
  // Puffy dawn cloud: overlapping lobes, flat-ish base.
  const lobes = [[-0.34, 3, 0.2], [-0.16, -4, 0.27], [0.04, -8, 0.32], [0.24, -3, 0.26], [0.4, 4, 0.18]];
  ctx.beginPath();
  for (const [fx, fy, fr] of lobes) {
    ctx.moveTo(x + fx * w + fr * w, y + fy);
    ctx.arc(x + fx * w, y + fy, fr * w * 0.62, 0, Math.PI * 2);
  }
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(x, y + 6, w * 0.48, w * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawWater(ctx, t, dawn) {
  const { sceneW, h, horizon } = VIEW;
  const water = ctx.createLinearGradient(0, horizon, 0, h);
  water.addColorStop(0, '#e8a56e');
  water.addColorStop(0.16, '#7d7d9b');
  water.addColorStop(0.45, '#3d5a78');
  water.addColorStop(1, '#1d334e');
  ctx.fillStyle = water;
  ctx.fillRect(0, horizon, sceneW, h - horizon);

  // Sun glitter path.
  const sunX = sceneW * 0.68;
  for (let i = 0; i < 90; i++) {
    const y = horizon + 8 + ((i * 53) % (h - horizon - 24));
    const spread = 14 + (y - horizon) * 0.34;
    const x = sunX + Math.sin(i * 12.9898) * spread + Math.sin(t * 1.6 + i) * 4;
    const len = 6 + ((i * 29) % 22) * (0.4 + (y - horizon) / (h - horizon));
    ctx.fillStyle = `rgba(255,${196 + (i % 40)},130,${0.16 + 0.3 * Math.abs(Math.sin(t * 2 + i * 2.3))})`;
    ctx.fillRect(x - len / 2, y, len, 2.2);
  }
  // Gentle moving wavelets everywhere else.
  ctx.strokeStyle = 'rgba(210,228,240,0.14)';
  ctx.lineWidth = 1.6;
  for (let row = 0; row < 9; row++) {
    const y = horizon + 26 + row * 38;
    ctx.beginPath();
    for (let x = 0; x <= sceneW; x += 18) {
      const yy = y + Math.sin(x * 0.02 + t * 1.1 + row * 1.7) * 2.4;
      if (x === 0) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
  // Mist bands drifting over the surface.
  for (let i = 0; i < 4; i++) {
    const y = horizon + 12 + i * 30;
    const x = ((t * (5 + i * 2) + i * 290) % (sceneW + 420)) - 210;
    const mist = ctx.createRadialGradient(x, y, 6, x, y, 210);
    mist.addColorStop(0, `rgba(240,232,222,${0.2 - i * 0.03})`);
    mist.addColorStop(1, 'rgba(240,232,222,0)');
    ctx.fillStyle = mist;
    ctx.save();
    ctx.translate(x, y); ctx.scale(1, 0.16); ctx.translate(-x, -y);
    ctx.beginPath(); ctx.arc(x, y, 210, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  void dawn;
}

export function drawReeds(ctx, t, x0, count, baseY, flip = 1) {
  for (let i = 0; i < count; i++) {
    const x = x0 + i * 13 * flip + Math.sin(i * 7.3) * 4;
    const hgt = 64 + ((i * 41) % 52);
    const sway = Math.sin(t * 0.9 + i * 1.3) * 4;
    ctx.strokeStyle = i % 3 ? '#2e4a3a' : '#3d5f47';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, baseY);
    ctx.quadraticCurveTo(x + sway * 0.4, baseY - hgt * 0.6, x + sway, baseY - hgt);
    ctx.stroke();
    if (i % 4 === 1) { // cattail head
      ctx.fillStyle = '#6b4a2f';
      ctx.beginPath();
      ctx.ellipse(x + sway, baseY - hgt + 8, 3.4, 11, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function drawLilyPads(ctx, t) {
  const pads = [[120, 612, 30], [196, 642, 22], [690, 626, 34], [762, 592, 20], [300, 656, 18]];
  for (const [x, y, r] of pads) {
    const bob = Math.sin(t * 1.2 + x) * 1.6;
    ctx.fillStyle = '#2f5d46';
    ctx.beginPath();
    ctx.moveTo(x, y + bob);
    ctx.arc(x, y + bob, r, 0.5, Math.PI * 2 - 0.5);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3d7355';
    ctx.beginPath();
    ctx.moveTo(x, y + bob - 2);
    ctx.arc(x, y + bob - 2, r * 0.78, 0.5, Math.PI * 2 - 0.5);
    ctx.closePath(); ctx.fill();
  }
  // One pink lotus, because dawn deserves it.
  const lx = 690, ly = 618 + Math.sin(t * 1.2 + 690) * 1.6;
  ctx.fillStyle = '#e88bb0';
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(lx + i * 6, ly - 6 + Math.abs(i) * 2.4, 5, 9, i * 0.42, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.arc(lx, ly - 5, 3.4, 0, Math.PI * 2); ctx.fill();
}

// The dock and the angler. Returns the rod tip position for the line.
export function drawDockAndAngler(ctx, t, pose) {
  const deckY = 468;
  // Posts + their reflections.
  ctx.fillStyle = '#4a3626';
  for (const px of [46, 128, 212, 292]) {
    ctx.fillRect(px, deckY, 13, 96);
    ctx.fillStyle = 'rgba(40,34,40,0.35)';
    ctx.fillRect(px + 2, deckY + 96, 9, 44);
    ctx.fillStyle = '#4a3626';
  }
  // Planks with grain and gaps.
  for (let i = 0; i < 9; i++) {
    const x = 18 + i * 36;
    ctx.fillStyle = i % 2 ? '#6e5138' : '#7d5c40';
    ctx.fillRect(x, deckY - 10, 33, 12);
    ctx.strokeStyle = 'rgba(52,36,22,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 3, deckY - 5 + (i % 3));
    ctx.lineTo(x + 30, deckY - 6 + (i % 2));
    ctx.stroke();
  }
  ctx.fillStyle = '#543e2a';
  ctx.fillRect(14, deckY + 2, 322, 7);

  // Tackle box, bucket, coiled rope, lantern.
  ctx.fillStyle = '#8a4a3a'; ctx.fillRect(52, deckY - 34, 44, 24);
  ctx.fillStyle = '#a85c48'; ctx.fillRect(52, deckY - 40, 44, 8);
  ctx.fillStyle = '#d9c9a8'; ctx.fillRect(68, deckY - 33, 12, 5);
  ctx.fillStyle = '#5d6d78';
  ctx.beginPath();
  ctx.moveTo(238, deckY - 10); ctx.lineTo(244, deckY - 36); ctx.lineTo(272, deckY - 36); ctx.lineTo(278, deckY - 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7d929f'; ctx.fillRect(243, deckY - 39, 30, 5);
  ctx.strokeStyle = '#c9b18a'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(150, deckY - 13, 17, 5, 0, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(150, deckY - 16, 12, 4, 0, 0, Math.PI * 2); ctx.stroke();
  const flicker = 0.85 + Math.sin(t * 11) * 0.08 + Math.sin(t * 23) * 0.05;
  const lampGlow = ctx.createRadialGradient(316, deckY - 52, 2, 316, deckY - 52, 52 * flicker);
  lampGlow.addColorStop(0, 'rgba(255,196,110,0.75)');
  lampGlow.addColorStop(1, 'rgba(255,196,110,0)');
  ctx.fillStyle = lampGlow;
  ctx.fillRect(256, deckY - 112, 120, 120);
  ctx.fillStyle = '#33302e'; ctx.fillRect(312, deckY - 68, 3, 58);
  ctx.fillStyle = '#ffd97a'; ctx.fillRect(308, deckY - 60, 11, 14);
  ctx.strokeStyle = '#33302e'; ctx.lineWidth = 2; ctx.strokeRect(308, deckY - 60, 11, 14);

  // The angler: seated silhouette, rod angle follows the pose.
  const hipX = 292, hipY = deckY - 26;
  const lean = pose.lean || 0;
  const shoulderX = hipX + 6 + lean * 14, shoulderY = hipY - 44;
  ctx.strokeStyle = '#23202e';
  ctx.lineCap = 'round';
  ctx.lineWidth = 13; // torso
  ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(shoulderX, shoulderY); ctx.stroke();
  ctx.lineWidth = 10; // legs, dangling off the dock edge
  ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(hipX + 30, hipY + 4); ctx.lineTo(hipX + 33, hipY + 34); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hipX - 4, hipY + 2); ctx.lineTo(hipX + 22, hipY + 10); ctx.lineTo(hipX + 24, hipY + 38); ctx.stroke();
  ctx.fillStyle = '#23202e'; // head + wide hat
  ctx.beginPath(); ctx.arc(shoulderX + 3, shoulderY - 13, 10.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(shoulderX + 3, shoulderY - 19, 19, 4.6, -0.08, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(shoulderX + 3, shoulderY - 23, 10, 6, 0, Math.PI, Math.PI * 2); ctx.fill();
  // Scarf catching the dawn wind.
  ctx.strokeStyle = '#c65a4a'; ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 2, shoulderY - 6);
  ctx.quadraticCurveTo(shoulderX - 22, shoulderY - 2 + Math.sin(t * 3.1) * 3, shoulderX - 34, shoulderY + 8 + Math.sin(t * 3.1 + 1) * 4);
  ctx.stroke();

  // Rod: a tapered curve from hands to tip, bending with pose.bend.
  const handX = shoulderX + 20, handY = shoulderY + 18;
  ctx.strokeStyle = '#23202e'; ctx.lineWidth = 8; // arms
  ctx.beginPath(); ctx.moveTo(shoulderX, shoulderY + 4); ctx.lineTo(handX, handY); ctx.stroke();
  const rodLen = 168;
  const ang = pose.rodAngle;
  const tipX = handX + Math.cos(ang) * rodLen;
  const tipY = handY + Math.sin(ang) * rodLen + (pose.bend || 0) * 26;
  const midX = handX + Math.cos(ang) * rodLen * 0.55;
  const midY = handY + Math.sin(ang) * rodLen * 0.55 + (pose.bend || 0) * 8;
  ctx.strokeStyle = '#3a2c20'; ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.moveTo(handX - 12, handY + 5); ctx.quadraticCurveTo(midX, midY, tipX, tipY); ctx.stroke();
  ctx.strokeStyle = 'rgba(240,230,210,0.7)'; ctx.lineWidth = 1;
  for (const f of [0.3, 0.55, 0.8]) {
    const gx = handX + (tipX - handX) * f, gy = handY + (tipY - handY) * f;
    ctx.beginPath(); ctx.arc(gx, gy + 3, 2.4, 0, Math.PI * 2); ctx.stroke();
  }
  return { tipX, tipY, handX, handY };
}

// A fish, drawn facing right, centred on (x, y). len in pixels.
export function drawFish(ctx, x, y, len, species, angle = 0, wiggle = 0, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.globalAlpha = alpha;
  const hgt = len * 0.34;
  const tailSwing = Math.sin(wiggle) * len * 0.09;

  // Tail fin.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.quadraticCurveTo(-len * 0.62, -hgt * 0.75 + tailSwing, -len * 0.66, -hgt * 0.62 + tailSwing);
  ctx.quadraticCurveTo(-len * 0.56, tailSwing * 0.6, -len * 0.66, hgt * 0.62 + tailSwing);
  ctx.quadraticCurveTo(-len * 0.62, hgt * 0.75 + tailSwing, -len * 0.38, 0);
  ctx.fill();
  // Dorsal + pectoral fins.
  ctx.beginPath();
  ctx.moveTo(-len * 0.12, -hgt * 0.42);
  ctx.quadraticCurveTo(len * 0.08, -hgt * 0.95, len * 0.26, -hgt * 0.4);
  ctx.quadraticCurveTo(len * 0.05, -hgt * 0.3, -len * 0.12, -hgt * 0.42);
  ctx.fill();

  // Body: two-tone with a soft lateral line.
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.55, species.body);
  grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.1, -hgt * 0.58, len * 0.3, -hgt * 0.4);
  ctx.quadraticCurveTo(len * 0.52, -hgt * 0.14, len * 0.52, 0);
  ctx.quadraticCurveTo(len * 0.52, hgt * 0.16, len * 0.28, hgt * 0.42);
  ctx.quadraticCurveTo(-len * 0.12, hgt * 0.56, -len * 0.42, 0);
  ctx.fill();

  // Pattern per species.
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = alpha * 0.5;
  if (species.pattern === 'bars') {
    ctx.fillStyle = species.fin;
    for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.3 + i * len * 0.17, -hgt / 2, len * 0.07, hgt);
  } else if (species.pattern === 'spots') {
    ctx.fillStyle = species.fin;
    for (let i = 0; i < 16; i++) {
      const sx = -len * 0.36 + ((i * 53) % 80) / 100 * len;
      const sy = -hgt * 0.34 + ((i * 31) % 60) / 100 * hgt;
      ctx.beginPath(); ctx.arc(sx, sy, len * 0.022 + (i % 3), 0, Math.PI * 2); ctx.fill();
    }
  } else if (species.pattern === 'stripe') {
    ctx.fillStyle = species.fin;
    ctx.fillRect(-len * 0.42, -hgt * 0.09, len * 0.94, hgt * 0.18);
  } else if (species.pattern === 'patch') {
    ctx.fillStyle = species.fin;
    ctx.beginPath(); ctx.ellipse(-len * 0.08, -hgt * 0.16, len * 0.17, hgt * 0.3, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(len * 0.24, hgt * 0.14, len * 0.12, hgt * 0.24, -0.3, 0, Math.PI * 2); ctx.fill();
  } else if (species.pattern === 'scales') {
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1.2;
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.3 + i * len * 0.11 + (r % 2) * 6, -hgt * 0.22 + r * hgt * 0.22, len * 0.055, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
  } else if (species.pattern === 'ridge') {
    ctx.fillStyle = 'rgba(240,240,230,0.8)';
    for (let i = 0; i < 6; i++) {
      const sx = -len * 0.3 + i * len * 0.13;
      ctx.beginPath();
      ctx.moveTo(sx, -hgt * 0.34); ctx.lineTo(sx + 5, -hgt * 0.52); ctx.lineTo(sx + 10, -hgt * 0.32);
      ctx.closePath(); ctx.fill();
    }
  } else if (species.pattern === 'glow') {
    ctx.fillStyle = '#9fe8d8';
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.34 + i * len * 0.12, Math.sin(i * 1.4) * hgt * 0.12, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  ctx.globalAlpha = alpha;

  // Gill curve, pectoral fin, eye, mouth.
  ctx.strokeStyle = 'rgba(20,26,34,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, hgt * 0.34, -1.1, 1.1);
  ctx.stroke();
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.ellipse(len * 0.14, hgt * 0.2, len * 0.1, hgt * 0.16, 0.7 + Math.sin(wiggle * 1.3) * 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#141a22';
  ctx.beginPath(); ctx.arc(len * 0.38, -hgt * 0.14, Math.max(2, len * 0.032), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.39, -hgt * 0.17, Math.max(0.8, len * 0.012), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(20,26,34,0.55)';
  ctx.beginPath();
  ctx.arc(len * 0.5, hgt * 0.05, len * 0.045, 0.4, 2.2);
  ctx.stroke();
  ctx.restore();
}

export function ripple(ctx, x, y, r, alpha) {
  ctx.strokeStyle = `rgba(230,242,248,${alpha})`;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.3, 0, 0, Math.PI * 2);
  ctx.stroke();
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
