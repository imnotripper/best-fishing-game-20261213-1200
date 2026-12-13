// Stillwater Dawn — a dawn fishing morning on a quiet lake.
// Hold to cast, watch the bobber, strike on the plunge, then keep the
// tension in the green while the fish argues. Sell the morning at the
// dock shop: glow bait, a willow rod, silk line and a brighter lantern.
//
// Controls: HOLD mouse / SPACE to charge a cast, release to throw.
// Press again the instant the bobber plunges. HOLD to reel, let go
// when the tension needle leaves the green. 1-4 buy shop gear,
// M mutes, R starts a new morning after the day summary.

import { SPECIES, SHOP, RARITY, ZONES } from './species.js';
import { mulberry32, pickSpecies, rollWeight, catchValue, castZone, biteDelay, reelStep, shopPrice } from './logic.js';
import { VIEW, drawSky, drawWater, drawReeds, drawLilyPads, drawDockAndAngler, drawFish, ripple, roundRect } from './render.js';
import { LakeAudio } from './audio.js';

const canvas = document.getElementById('lake');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const rng = mulberry32(Number(params.get('seed') || 20261213));
const audio = new LakeAudio();

const CASTS_PER_DAY = 14;
const game = {
  state: 'title',           // title | aim | castFly | wait | bite | reel | caught | dayEnd
  t: 0,
  castsLeft: CASTS_PER_DAY,
  caught: 0,
  coins: 0,
  dayWorth: 0,
  log: [],                  // {name, weight, value, rarity}
  best: null,
  gear: { bait: 0, rod: 0, line: 0, lantern: 0 },
  power: 0, powerDir: 1, charging: false,
  bobber: null,             // {x, y, zone}
  fly: null,                // cast animation {x0,y0,x1,y1,t}
  waitTimer: 0, nibbleAt: [], fishShadow: null,
  pending: null,            // species on the hook {species, weight, value}
  biteTimer: 0,
  fight: null, burstTimer: 0, leap: 0, reelClickAt: 0, strainAt: 0,
  banner: null,             // {text, sub, until, color}
  particles: [],
  floaters: [],
  ripples: [],
  holding: false,
  paused: false,
  day: 1,
  collection: new Set(),
};

function banner(text, sub = '', color = '#ffe9b8', secs = 2.4) {
  game.banner = { text, sub, color, until: game.t + secs };
}

function splash(x, y, n = 22, spread = 130) {
  for (let i = 0; i < n; i++) {
    game.particles.push({
      x, y, vx: (rng() - 0.5) * spread, vy: -60 - rng() * 150,
      life: 0.55 + rng() * 0.4, age: 0, r: 1.4 + rng() * 2.4,
      color: 'rgba(226,242,250,0.9)', gravity: 520,
    });
  }
  game.ripples.push({ x, y, r: 6, alpha: 0.75 });
  game.ripples.push({ x, y, r: 2, alpha: 0.9 });
}

function sparkle(x, y, color) {
  for (let i = 0; i < 26; i++) {
    const a = rng() * Math.PI * 2, sp = 30 + rng() * 110;
    game.particles.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 40,
      life: 0.8 + rng() * 0.6, age: 0, r: 1.6 + rng() * 2.6,
      color, gravity: -30,
    });
  }
}

function floater(x, y, text, color = '#ffd97a') {
  game.floaters.push({ x, y, text, color, age: 0 });
}

// ---------- flow ----------

function startMorning(keepGear) {
  game.castsLeft = CASTS_PER_DAY;
  game.caught = 0;
  game.dayWorth = 0;
  game.log = [];
  game.best = null;
  if (!keepGear) { game.coins = 0; game.gear = { bait: 0, rod: 0, line: 0, lantern: 0 }; game.collection = new Set(); }
  game.state = 'aim';
  banner(`Morning ${game.day} — first light`, 'Hold to charge your cast. Land in the golden deep ring for rare fish.', '#ffe9b8', 3.2);
}

function releaseCast() {
  const power = game.power;
  const zone = castZone(power);
  const targetX = 386 + power * 428;
  const targetY = 512 - power * 58 + (zone === 2 ? -6 : 0);
  game.fly = { x0: 470, y0: 330, x1: targetX, y1: targetY, t: 0, zone, power };
  game.state = 'castFly';
  game.charging = false;
  audio.castWhoosh();
}

function landCast() {
  const { x1, y1, zone } = game.fly;
  game.bobber = { x: x1, y: y1, zone, dip: 0 };
  game.fly = null;
  game.castsLeft--;
  splash(x1, y1, 16, 90);
  audio.splash(false);
  const species = pickSpecies(rng, zone, game.gear.bait);
  const weight = rollWeight(rng, species);
  game.pending = { species, weight, value: catchValue(species, weight) };
  game.waitTimer = biteDelay(rng, game.gear.lantern);
  game.nibbleAt = [game.waitTimer * (0.35 + rng() * 0.2)];
  if (rng() < 0.55) game.nibbleAt.push(game.waitTimer * (0.68 + rng() * 0.16));
  game.fishShadow = { x: x1 + (rng() < 0.5 ? -190 : 190), y: y1 + 26, dir: 0 };
  game.fishShadow.dir = game.fishShadow.x < x1 ? 1 : -1;
  game.state = 'wait';
  banner(ZONES[zone].name, ZONES[zone].note + ' — watch the bobber…', '#cfe4ee', 1.8);
}

function strike() {
  if (game.state === 'bite') {
    const zone = game.bobber.zone;
    game.fight = {
      distance: 10 + zone * 6 + rng() * 4, tension: 0.42, strain: 0, slack: 0,
      fight: game.pending.species.fight, burst: 0, outcome: 'fighting', safeHi: 0.72,
    };
    game.burstTimer = 1.1 + rng() * 1.4;
    game.state = 'reel';
    audio.strike();
    splash(game.bobber.x, game.bobber.y, 26, 170);
    banner('Hooked!', 'Hold to reel. Ease off when the needle leaves the green.', '#ffd97a', 2.0);
  } else if (game.state === 'wait') {
    // Struck at a nibble: the fish spooks.
    audio.escape();
    splash(game.bobber.x, game.bobber.y, 12, 110);
    banner('Too soon!', 'That was only a nibble. The fish is gone.', '#f0a58a', 2.2);
    endCast();
  }
}

function endCast() {
  game.bobber = null;
  game.pending = null;
  game.fight = null;
  if (game.castsLeft <= 0) {
    game.state = 'dayEnd';
    audio.catchFanfare('rare');
  } else {
    game.state = 'aim';
    game.power = 0;
  }
}

function landFish() {
  const { species, weight, value } = game.pending;
  game.caught++;
  game.coins += value;
  game.dayWorth += value;
  const entry = { name: species.name, weight, value, rarity: species.rarity };
  game.log.unshift(entry);
  if (!game.best || value > game.best.value) game.best = entry;
  const isNew = !game.collection.has(species.id);
  game.collection.add(species.id);
  game.caughtCard = { ...entry, species, isNew };
  game.state = 'caught';
  audio.catchFanfare(species.rarity);
  audio.coin();
  sparkle(430, 300, RARITY[species.rarity].color);
  floater(430, 210, `+${value} coins`, '#ffd97a');
}

function buy(itemId) {
  const price = shopPrice(itemId, game.gear[itemId]);
  const item = SHOP.find((s) => s.id === itemId);
  if (price === null) { banner(`${item.name} is fully upgraded`, '', '#cfe4ee', 1.6); audio.denied(); return; }
  if (game.coins < price) {
    banner(`Need ${price} coins for ${item.name}`, `You have ${game.coins}. The lake provides — keep casting.`, '#f0a58a', 2.0);
    audio.denied();
    return;
  }
  game.coins -= price;
  game.gear[itemId]++;
  audio.buy();
  banner(`${item.name} ${'★'.repeat(game.gear[itemId])}`, item.blurb, '#9fe8b0', 2.2);
  sparkle(950, 470, '#9fe8b0');
}

// ---------- input ----------

function press() {
  audio.ensure();
  if (game.paused) return;
  game.holding = true;
  if (game.state === 'title') { startMorning(false); return; }
  if (game.state === 'aim' && !game.charging) {
    game.charging = true; game.power = 0; game.powerDir = 1;
  } else if (game.state === 'wait' || game.state === 'bite') {
    strike();
  } else if (game.state === 'caught') {
    endCast();
  } else if (game.state === 'dayEnd') {
    game.day++;
    startMorning(true);
  }
}

function release() {
  game.holding = false;
  if (game.state === 'aim' && game.charging) releaseCast();
}

canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); press(); });
window.addEventListener('pointerup', release);
window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (e.code === 'Space') { e.preventDefault(); press(); }
  else if (e.key >= '1' && e.key <= '4') { audio.ensure(); buy(SHOP[Number(e.key) - 1].id); }
  else if (e.key === 'm' || e.key === 'M') { audio.ensure(); banner(audio.toggleMute() ? 'Sound off' : 'Sound on', '', '#cfe4ee', 1.2); }
  else if (e.key === 'p' || e.key === 'P') { game.paused = !game.paused; }
  else if (e.key === 'r' || e.key === 'R') {
    if (game.state === 'dayEnd') { game.day++; startMorning(true); }
  }
});
window.addEventListener('keyup', (e) => { if (e.code === 'Space') release(); });

// Clicking a shop row buys it too (rows are drawn in the side panel).
canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = (e.clientX - rect.left) * (VIEW.w / rect.width);
  const y = (e.clientY - rect.top) * (VIEW.h / rect.height);
  if (x > VIEW.sceneW + 14 && y > 452 && y < 452 + SHOP.length * 44) {
    buy(SHOP[Math.floor((y - 452) / 44)].id);
  }
});

// ---------- update ----------

function update(dt) {
  game.t += dt;
  audio.ambience(dt);
  for (const p of game.particles) {
    p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.gravity * dt;
  }
  game.particles = game.particles.filter((p) => p.age < p.life);
  for (const f of game.floaters) { f.age += dt; f.y -= dt * 34; }
  game.floaters = game.floaters.filter((f) => f.age < 1.8);
  for (const r of game.ripples) { r.r += dt * 46; r.alpha -= dt * 0.55; }
  game.ripples = game.ripples.filter((r) => r.alpha > 0);
  if (rng() < dt * 0.5) {
    game.ripples.push({ x: 380 + rng() * 430, y: 420 + rng() * 210, r: 3, alpha: 0.4 });
  }

  if (game.state === 'aim' && game.charging) {
    game.power += game.powerDir * dt * 0.85;
    if (game.power >= 1) { game.power = 1; game.powerDir = -1; }
    if (game.power <= 0) { game.power = 0; game.powerDir = 1; }
  }

  if (game.state === 'castFly' && game.fly) {
    game.fly.t += dt / 0.85;
    if (game.fly.t >= 1) landCast();
  }

  if (game.state === 'wait') {
    game.waitTimer -= dt;
    const s = game.fishShadow;
    if (s) {
      const tx = game.bobber.x - s.dir * 34;
      s.x += Math.sign(tx - s.x) * Math.min(Math.abs(tx - s.x), dt * 52);
      s.y += Math.sin(game.t * 2.2) * dt * 6;
    }
    for (const at of game.nibbleAt) {
      if (game.waitTimer <= at && at > 0) {
        game.nibbleAt[game.nibbleAt.indexOf(at)] = -1;
        game.bobber.dip = 0.55;
        rippleAtBobber();
        audio.nibble();
      }
    }
    if (game.bobber.dip > 0) game.bobber.dip -= dt * 2.2;
    if (game.waitTimer <= 0) {
      game.state = 'bite';
      game.biteTimer = 0.9;
      game.bobber.dip = 1;
      splash(game.bobber.x, game.bobber.y, 10, 80);
      audio.splash(false);
    }
  }

  if (game.state === 'bite') {
    game.biteTimer -= dt;
    if (game.biteTimer <= 0) {
      audio.escape();
      banner('It slipped away…', 'Strike the moment the bobber plunges.', '#f0a58a', 2.2);
      endCast();
    }
  }

  if (game.state === 'reel' && game.fight) {
    game.burstTimer -= dt;
    if (game.burstTimer <= 0) {
      game.fight.burst = 0.55 + rng() * 0.75;
      game.burstTimer = 1.7 + rng() * 2.3;
      game.leap = 1;
      const fx = fishPos().x;
      splash(fx, fishPos().y + 16, 18, 150);
      audio.splash(true);
    }
    if (game.fight.burst > 0) game.fight.burst -= dt;
    if (game.leap > 0) game.leap = Math.max(0, game.leap - dt * 1.5);
    game.fight = reelStep(game.fight, dt, game.holding, game.gear);
    if (game.holding && game.t > game.reelClickAt) {
      game.reelClickAt = game.t + 0.09;
      audio.reelClick();
    }
    if (game.fight.tension > game.fight.safeHi && game.t > game.strainAt) {
      game.strainAt = game.t + 0.34;
      audio.strain();
    }
    if (game.fight.outcome === 'landed') landFish();
    else if (game.fight.outcome === 'snapped') {
      audio.snap();
      banner('The line snapped!', 'Ease off before the needle pins in the red.', '#f08a7a', 2.4);
      endCast();
    } else if (game.fight.outcome === 'escaped') {
      audio.escape();
      banner('It shook the hook…', 'Keep some tension on — never let the line go slack.', '#f0a58a', 2.4);
      endCast();
    }
  }
}

function rippleAtBobber() {
  if (game.bobber) game.ripples.push({ x: game.bobber.x, y: game.bobber.y + 4, r: 5, alpha: 0.7 });
}

// Where the hooked fish is on screen, from its distance to the dock.
function fishPos() {
  const d = game.fight ? game.fight.distance : 14;
  const x = 352 + d * 17.5;
  const surfaceY = 512 - (x - 386) * 0.135;
  const leapY = Math.sin(Math.min(1, game.leap) * Math.PI) * 74;
  return { x, y: surfaceY + 20 - leapY, surfaceY };
}

// ---------- drawing ----------

const FONT = '"Avenir Next", "Segoe UI", system-ui, sans-serif';

function text(str, x, y, size, color, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function drawZones(t) {
  if (game.state !== 'aim' && game.state !== 'castFly') return;
  const rings = [
    { x: 462, y: 500, rx: 62, color: 'rgba(160,210,190,0.55)', label: 'REED SHALLOWS' },
    { x: 604, y: 480, rx: 66, color: 'rgba(150,195,235,0.55)', label: 'OPEN WATER' },
    { x: 718, y: 458, rx: 52, color: 'rgba(255,200,87,0.9)', label: '★ DEEP RING' },
  ];
  for (const r of rings) {
    const pulse = 1 + Math.sin(t * 2.4 + r.x) * 0.035;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = r.label.includes('DEEP') ? 3 : 2;
    ctx.setLineDash([9, 7]);
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.rx * pulse, r.rx * 0.3 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    text(r.label, r.x, r.y + r.rx * 0.3 + 17, 11.5, r.color, 'center', 700);
  }
  if (game.charging) {
    // Predicted landing marker.
    const x = 386 + game.power * 428;
    const y = 512 - game.power * 58;
    ctx.strokeStyle = '#fff3d6';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.arc(x, y, 9 + Math.sin(t * 9) * 2, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 15, y); ctx.lineTo(x - 5, y);
    ctx.moveTo(x + 5, y); ctx.lineTo(x + 15, y);
    ctx.stroke();
  }
}

function drawLineAndBobber(t, tip) {
  if (game.state === 'castFly' && game.fly) {
    const f = game.fly;
    const x = f.x0 + (f.x1 - f.x0) * f.t;
    const y = f.y0 + (f.y1 - f.y0) * f.t - Math.sin(f.t * Math.PI) * 130;
    ctx.strokeStyle = 'rgba(245,240,225,0.85)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + x) / 2, Math.min(tip.tipY, y) - 26, x, y);
    ctx.stroke();
    drawBobber(x, y, 0);
    return;
  }
  if (!game.bobber) return;
  const b = game.bobber;
  const bobY = b.y + Math.sin(t * 2.1) * 2.4 + Math.max(0, b.dip) * 13;
  if (game.state === 'wait' || game.state === 'bite') {
    ctx.strokeStyle = 'rgba(245,240,225,0.8)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(tip.tipX, tip.tipY);
    ctx.quadraticCurveTo((tip.tipX + b.x) / 2, Math.max(tip.tipY, bobY) + 34, b.x, bobY - 4);
    ctx.stroke();
    drawBobber(b.x, bobY, b.dip);
    if (game.state === 'bite') {
      const bounce = Math.abs(Math.sin(t * 10)) * 7;
      text('!', b.x, bobY - 34 - bounce, 40, '#ffd93c', 'center', 900);
      text('STRIKE!', b.x, bobY - 62 - bounce, 17, '#fff3d6', 'center', 900);
    }
  }
}

function drawBobber(x, y, dip) {
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d94f3c';
  ctx.beginPath(); ctx.arc(x, y - 1, 7, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#33302e'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x, y - 7); ctx.lineTo(x, y - 15); ctx.stroke();
  ctx.fillStyle = '#ffd93c';
  ctx.beginPath(); ctx.arc(x, y - 16, 2.6, 0, Math.PI * 2); ctx.fill();
  void dip;
}

function drawReelFight(t, tip) {
  if (game.state !== 'reel' || !game.fight) return;
  const pos = fishPos();
  const species = game.pending.species;
  const len = 64 + species.fight * 42;
  const angle = game.leap > 0
    ? -0.7 + (1 - game.leap) * 1.5
    : Math.sin(t * 6) * 0.16 + Math.PI; // facing the dock, pulling away
  // Line: taut and humming when tension is high.
  const jitter = game.fight.tension > game.fight.safeHi ? Math.sin(t * 60) * 1.6 : 0;
  ctx.strokeStyle = game.fight.tension > game.fight.safeHi ? 'rgba(255,150,120,0.95)' : 'rgba(245,240,225,0.9)';
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo((tip.tipX + pos.x) / 2, Math.min(tip.tipY, pos.y) - 18 + jitter, pos.x - len * 0.34, pos.y - 4);
  ctx.stroke();
  drawFish(ctx, pos.x, pos.y, len, species, angle, t * 13);
  if (game.leap <= 0) ripple(ctx, pos.x, pos.surfaceY + 6, 30 + Math.sin(t * 5) * 6, 0.5);

  // Tension bar: slack | green | danger, with strain flashing.
  const bx = 238, by = 612, bw = 400, bh = 20;
  ctx.fillStyle = 'rgba(16,24,38,0.78)';
  roundRect(ctx, bx - 14, by - 40, bw + 28, 84, 12); ctx.fill();
  text('LINE TENSION', bx, by - 16, 13, '#cfe4ee', 'left', 800);
  text(`${game.fight.distance.toFixed(1)} m to the dock`, bx + bw, by - 16, 13, '#ffe9b8', 'right', 700);
  const grad = ctx.createLinearGradient(bx, 0, bx + bw, 0);
  grad.addColorStop(0, '#5b7d9e');
  grad.addColorStop(0.18, '#57c785');
  grad.addColorStop(game.fight.safeHi, '#57c785');
  grad.addColorStop(0.88, '#e8a13c');
  grad.addColorStop(1, '#d94f3c');
  ctx.fillStyle = grad;
  roundRect(ctx, bx, by, bw, bh, 9); ctx.fill();
  const nx = bx + Math.min(1, game.fight.tension) * bw;
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(nx, by - 7); ctx.lineTo(nx - 7, by - 17); ctx.lineTo(nx + 7, by - 17);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(nx - 1.6, by - 2, 3.2, bh + 4);
  const hint = game.fight.tension > game.fight.safeHi
    ? '⚠ EASE OFF — the line is straining!'
    : game.fight.tension < 0.1 ? 'Too slack — reel, or it shakes free!' : 'In the green. Hold to reel.';
  text(hint, bx + bw / 2, by + bh + 21, 13.5, game.fight.tension > game.fight.safeHi ? '#ffb59a' : '#cfe4ee', 'center', 700);
}

function drawPowerMeter() {
  if (game.state !== 'aim') return;
  const bx = 238, by = 612, bw = 400, bh = 20;
  ctx.fillStyle = 'rgba(16,24,38,0.78)';
  roundRect(ctx, bx - 14, by - 40, bw + 28, 84, 12); ctx.fill();
  text(game.charging ? 'CAST POWER — release to throw!' : 'HOLD mouse or SPACE to charge your cast', bx, by - 16, 13.5, '#cfe4ee', 'left', 800);
  // Zone bands on the meter itself.
  const bands = [[0, 0.38, '#4d8f76'], [0.38, 0.68, '#4d7fa8'], [0.68, 0.88, '#e8a13c'], [0.88, 1, '#7a6a8f']];
  for (const [a, b, color] of bands) {
    ctx.fillStyle = color;
    ctx.fillRect(bx + a * bw, by, (b - a) * bw, bh);
  }
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  roundRect(ctx, bx, by, bw, bh, 9); ctx.stroke();
  if (game.charging) {
    const nx = bx + game.power * bw;
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(nx, by - 7); ctx.lineTo(nx - 7, by - 17); ctx.lineTo(nx + 7, by - 17);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(nx - 1.6, by - 2, 3.2, bh + 4);
    text(ZONES[castZone(game.power)].name.toUpperCase(), bx + bw / 2, by + bh + 21, 13.5, '#ffe9b8', 'center', 800);
  } else {
    text('Golden band = the deep ring: rare fish, harder fight', bx + bw / 2, by + bh + 21, 13, '#9fb8c8', 'center', 600);
  }
}

function drawPanel(t) {
  const px = VIEW.sceneW;
  const grad = ctx.createLinearGradient(px, 0, VIEW.w, 0);
  grad.addColorStop(0, '#1c2a42');
  grad.addColorStop(1, '#141f33');
  ctx.fillStyle = grad;
  ctx.fillRect(px, 0, VIEW.w - px, VIEW.h);
  ctx.fillStyle = 'rgba(255,201,110,0.5)';
  ctx.fillRect(px, 0, 2, VIEW.h);

  const x = px + 18;
  text('STILLWATER DAWN', x, 36, 19, '#ffe9b8', 'left', 900);
  text(`Morning ${game.day} · ${game.collection.size}/12 species found`, x, 56, 11.5, '#9fb8c8', 'left', 600);

  // Dawn progress.
  const dawn = 1 - game.castsLeft / CASTS_PER_DAY;
  ctx.fillStyle = 'rgba(255,255,255,0.1)';
  roundRect(ctx, x, 66, 214, 8, 4); ctx.fill();
  const dawnGrad = ctx.createLinearGradient(x, 0, x + 214, 0);
  dawnGrad.addColorStop(0, '#d98a6b'); dawnGrad.addColorStop(1, '#ffd97a');
  ctx.fillStyle = dawnGrad;
  if (dawn > 0) { roundRect(ctx, x, 66, Math.max(8, 214 * dawn), 8, 4); ctx.fill(); }
  ctx.fillStyle = '#ffd97a';
  ctx.beginPath(); ctx.arc(x + 214 * dawn, 70, 5, 0, Math.PI * 2); ctx.fill();

  // The counted catch + what the day is worth: always on screen.
  ctx.fillStyle = 'rgba(255,255,255,0.06)';
  roundRect(ctx, x, 86, 214, 92, 12); ctx.fill();
  text('FISH CAUGHT', x + 14, 112, 11.5, '#9fb8c8', 'left', 800);
  text(String(game.caught), x + 14, 152, 40, '#fff', 'left', 900);
  text(`casts left ${game.castsLeft}`, x + 200, 112, 12, '#cfe4ee', 'right', 700);
  text('day worth', x + 200, 138, 11.5, '#9fb8c8', 'right', 700);
  text(`${game.dayWorth} coins`, x + 200, 160, 19, '#ffd97a', 'right', 900);

  ctx.fillStyle = 'rgba(255,201,110,0.14)';
  roundRect(ctx, x, 188, 214, 40, 10); ctx.fill();
  text('◉ purse', x + 14, 214, 14, '#ffe9b8', 'left', 700);
  text(`${game.coins} coins`, x + 200, 214, 17, '#ffd97a', 'right', 900);

  // Catch log.
  text('CATCH LOG', x, 256, 12, '#9fb8c8', 'left', 800);
  if (game.log.length === 0) {
    text('No fish yet — the lake is', x, 280, 12.5, '#7d93a8', 'left', 500);
    text('keeping its secrets.', x, 298, 12.5, '#7d93a8', 'left', 500);
  }
  game.log.slice(0, 5).forEach((entry, i) => {
    const y = 278 + i * 27;
    ctx.fillStyle = RARITY[entry.rarity].color;
    ctx.beginPath(); ctx.arc(x + 5, y - 4, 4, 0, Math.PI * 2); ctx.fill();
    text(entry.name, x + 16, y, 12.5, '#e8f0f4', 'left', 600);
    text(`${entry.weight.toFixed(2)} kg · ${entry.value}c`, x + 214, y, 11.5, '#9fb8c8', 'right', 600);
  });
  if (game.best) {
    text(`★ best: ${game.best.name} ${game.best.weight.toFixed(2)} kg`, x, 278 + Math.min(5, game.log.length) * 27 + 4, 11.5, '#ffd97a', 'left', 700);
  }

  // Dock shop.
  text('DOCK SHOP — keys 1-4 or click', x, 442, 12, '#9fb8c8', 'left', 800);
  SHOP.forEach((item, i) => {
    const y = 452 + i * 44;
    const level = game.gear[item.id];
    const price = shopPrice(item.id, level);
    const afford = price !== null && game.coins >= price;
    ctx.fillStyle = afford ? 'rgba(87,199,133,0.16)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, x, y, 214, 38, 9); ctx.fill();
    text(`${item.key}`, x + 10, y + 24, 13, '#9fb8c8', 'left', 900);
    text(`${item.icon} ${item.name}`, x + 28, y + 17, 13, '#e8f0f4', 'left', 700);
    text(item.blurb, x + 28, y + 32, 10.5, '#7d93a8', 'left', 500);
    text('★'.repeat(level) + '☆'.repeat(item.max - level), x + 150, y + 17, 11, '#ffd97a', 'left', 700);
    text(price === null ? 'MAX' : `${price}c`, x + 204, y + 32, 13, afford ? '#9fe8b0' : '#7d93a8', 'right', 900);
  });
  void t;
}

function drawBanner() {
  if (!game.banner || game.t > game.banner.until) return;
  const left = game.banner.until - game.t;
  const alpha = Math.min(1, left / 0.4);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(16,24,38,0.82)';
  const w = Math.max(340, game.banner.text.length * 13 + 60);
  roundRect(ctx, VIEW.sceneW / 2 - w / 2, 26, w, game.banner.sub ? 74 : 52, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,201,110,0.45)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(game.banner.text, VIEW.sceneW / 2, 58, 23, game.banner.color, 'center', 900);
  if (game.banner.sub) text(game.banner.sub, VIEW.sceneW / 2, 82, 13.5, '#cfe4ee', 'center', 600);
  ctx.restore();
}

function drawCaughtCard(t) {
  if (game.state !== 'caught' || !game.caughtCard) return;
  const card = game.caughtCard;
  const rarity = RARITY[card.rarity];
  ctx.fillStyle = 'rgba(10,16,28,0.45)';
  ctx.fillRect(0, 0, VIEW.sceneW, VIEW.h);
  const cw = 470, ch = 330, cx = VIEW.sceneW / 2 - cw / 2, cy = 150;
  ctx.fillStyle = '#1e2c44';
  roundRect(ctx, cx, cy, cw, ch, 18); ctx.fill();
  ctx.strokeStyle = rarity.color; ctx.lineWidth = 3;
  roundRect(ctx, cx, cy, cw, ch, 18); ctx.stroke();
  text(card.isNew ? '✦ NEW SPECIES ✦' : 'CAUGHT!', VIEW.sceneW / 2, cy + 42, 17, rarity.color, 'center', 900);
  // The fish, presented like a trophy over a ripple.
  ripple(ctx, VIEW.sceneW / 2, cy + 168, 120 + Math.sin(t * 2.4) * 8, 0.35);
  drawFish(ctx, VIEW.sceneW / 2, cy + 128, 240, card.species, Math.sin(t * 1.8) * 0.05, t * 7);
  text(card.name, VIEW.sceneW / 2, cy + 216, 30, '#fff', 'center', 900);
  text(`${'★'.repeat(rarity.stars)} ${rarity.label}`, VIEW.sceneW / 2, cy + 242, 14, rarity.color, 'center', 800);
  text(`${card.weight.toFixed(2)} kg   ·   worth ${card.value} coins`, VIEW.sceneW / 2, cy + 272, 17, '#ffd97a', 'center', 800);
  text(`“${card.species.blurb}”`, VIEW.sceneW / 2, cy + 298, 13.5, '#9fb8c8', 'center', 500);
  text('Click or press SPACE to cast again', VIEW.sceneW / 2, cy + ch + 34, 14.5, '#ffe9b8', 'center', 700);
}

function drawTitle(t) {
  if (game.state !== 'title') return;
  ctx.fillStyle = 'rgba(10,16,28,0.38)';
  ctx.fillRect(0, 0, VIEW.sceneW, VIEW.h);
  text('STILLWATER', VIEW.sceneW / 2, 168, 64, '#fff7dd', 'center', 900);
  text('D A W N', VIEW.sceneW / 2, 222, 40, '#ffd97a', 'center', 900);
  text('One quiet lake. Fourteen casts. Twelve fish worth meeting.', VIEW.sceneW / 2, 262, 17, '#e8f0f4', 'center', 600);
  const lines = [
    'HOLD to charge a cast — release into the golden deep ring',
    'Watch the bobber… press the instant it plunges',
    'HOLD to reel, ease off when the tension leaves the green',
    'Spend the morning’s coins at the dock shop (keys 1–4)',
  ];
  lines.forEach((line, i) => text(line, VIEW.sceneW / 2, 312 + i * 30, 15.5, '#cfe4ee', 'center', 600));
  const pulse = 0.75 + Math.sin(t * 3.2) * 0.25;
  ctx.save(); ctx.globalAlpha = pulse;
  text('Click or press SPACE to start the morning', VIEW.sceneW / 2, 472, 19, '#ffe9b8', 'center', 900);
  ctx.restore();
}

function drawDayEnd() {
  if (game.state !== 'dayEnd') return;
  ctx.fillStyle = 'rgba(10,16,28,0.55)';
  ctx.fillRect(0, 0, VIEW.sceneW, VIEW.h);
  const cw = 520, ch = 420, cx = VIEW.sceneW / 2 - cw / 2, cy = 118;
  ctx.fillStyle = '#1e2c44';
  roundRect(ctx, cx, cy, cw, ch, 18); ctx.fill();
  ctx.strokeStyle = '#ffc857'; ctx.lineWidth = 3;
  roundRect(ctx, cx, cy, cw, ch, 18); ctx.stroke();
  text(`Morning ${game.day} — the day was worth`, VIEW.sceneW / 2, cy + 52, 19, '#cfe4ee', 'center', 700);
  text(`${game.dayWorth} coins`, VIEW.sceneW / 2, cy + 104, 46, '#ffd97a', 'center', 900);
  text(`${game.caught} fish caught · ${game.collection.size}/12 species in the journal`, VIEW.sceneW / 2, cy + 140, 15, '#e8f0f4', 'center', 600);
  if (game.best) {
    text(`★ Best of the morning: ${game.best.name}, ${game.best.weight.toFixed(2)} kg (${game.best.value}c)`, VIEW.sceneW / 2, cy + 172, 15, '#ffe9b8', 'center', 700);
  }
  game.log.slice(0, 6).forEach((entry, i) => {
    const y = cy + 208 + i * 27;
    ctx.fillStyle = RARITY[entry.rarity].color;
    ctx.beginPath(); ctx.arc(cx + 70, y - 4, 4, 0, Math.PI * 2); ctx.fill();
    text(entry.name, cx + 84, y, 14, '#e8f0f4', 'left', 600);
    text(`${entry.weight.toFixed(2)} kg · ${entry.value}c`, cx + cw - 70, y, 13, '#9fb8c8', 'right', 600);
  });
  text('Click or press SPACE for a new morning (gear & purse carry over)', VIEW.sceneW / 2, cy + ch + 36, 14.5, '#ffe9b8', 'center', 700);
}

function draw() {
  const t = game.t;
  const dawn = Math.min(1, (CASTS_PER_DAY - game.castsLeft) / CASTS_PER_DAY + 0.12);
  drawSky(ctx, t, dawn);
  drawWater(ctx, t, dawn);
  drawZones(t);
  for (const r of game.ripples) ripple(ctx, r.x, r.y, r.r, Math.max(0, r.alpha));
  // The approaching fish, a shadow under the surface.
  if ((game.state === 'wait' || game.state === 'bite') && game.fishShadow && game.pending) {
    const s = game.fishShadow;
    drawFish(ctx, s.x, s.y, 78 + game.pending.species.fight * 36, game.pending.species,
      s.dir > 0 ? 0 : Math.PI, t * 8, 0.4);
  }
  drawLilyPads(ctx, t);
  drawReeds(ctx, t, 8, 7, 640);
  drawReeds(ctx, t, 806, 4, 622, -1);
  const pose = {
    rodAngle: game.state === 'reel' ? -0.52 : game.charging ? -0.95 + game.power * 0.35 : -0.62,
    bend: game.state === 'reel' ? game.fight.tension * 0.9 : game.charging ? game.power * 0.3 : 0.06,
    lean: game.state === 'reel' ? -game.fight.tension * 0.5 : 0,
  };
  const tip = drawDockAndAngler(ctx, t, pose);
  drawLineAndBobber(t, tip);
  drawReelFight(t, tip);
  drawPowerMeter();
  for (const p of game.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.8);
    text(f.text, f.x, f.y, 21, f.color, 'center', 900);
  }
  ctx.globalAlpha = 1;
  drawPanel(t);
  drawBanner();
  drawCaughtCard(t);
  drawDayEnd();
  drawTitle(t);
  if (game.paused) {
    ctx.fillStyle = 'rgba(10,16,28,0.55)';
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    text('Paused — press P to return to the lake', VIEW.w / 2, VIEW.h / 2, 24, '#ffe9b8', 'center', 900);
  }
}

// ---------- screenshot staging (?shot=…) ----------
// Real states of the real game, prefilled so each screenshot shows the
// loop honestly: cover = mid-fight, cast = aiming, catch = the card,
// log = day summary with the shop beside it.
function stageShot(name) {
  game.day = 2;
  game.gear = { bait: 1, rod: 1, line: 1, lantern: 1 };
  game.collection = new Set(['minnow', 'perch', 'trout', 'koi', 'pike']);
  game.log = [
    { name: 'Sun Koi', weight: 2.14, value: 82, rarity: 'rare' },
    { name: 'Amber Trout', weight: 1.62, value: 27, rarity: 'uncommon' },
    { name: 'Reed Perch', weight: 0.74, value: 11, rarity: 'common' },
    { name: 'Dawn Minnow', weight: 0.21, value: 5, rarity: 'common' },
  ];
  game.best = game.log[0];
  game.caught = 4;
  game.dayWorth = 125;
  game.coins = 68;
  game.castsLeft = 9;
  const koi = SPECIES.find((s) => s.id === 'koi');
  if (name === 'cover') {
    game.state = 'reel';
    game.pending = { species: SPECIES.find((s) => s.id === 'salmon'), weight: 4.86, value: 128 };
    game.fight = { distance: 13.5, tension: 0.58, strain: 0, slack: 0, fight: 1.2, burst: 0.4, outcome: 'fighting', safeHi: 0.77 };
    game.leap = 0.62;
    game.bobber = { x: 718, y: 458, zone: 2, dip: 0 };
    banner('Hooked — Ember Salmon!', 'Hold to reel. Ease off when the needle leaves the green.', '#ffd97a', 999);
  } else if (name === 'cast') {
    game.state = 'aim';
    game.charging = true;
    game.power = 0.78;
    banner('Morning 2 — first light', 'Hold to charge your cast. Land in the golden deep ring for rare fish.', '#ffe9b8', 999);
  } else if (name === 'catch') {
    game.state = 'caught';
    game.caughtCard = { name: koi.name, weight: 2.14, value: 82, rarity: koi.rarity, species: koi, isNew: true };
    game.caught = 5; game.dayWorth = 207; game.coins = 150; game.castsLeft = 8;
    // (the Sun Koi already heads the staged log above)
  } else if (name === 'log') {
    game.state = 'dayEnd';
    game.castsLeft = 0;
    game.caught = 9;
    game.dayWorth = 312;
    game.coins = 187;
    game.log = [
      { name: 'Lantern Pike', weight: 3.42, value: 61, rarity: 'rare' },
      { name: 'Sun Koi', weight: 2.14, value: 82, rarity: 'rare' },
      { name: 'Mist Carp', weight: 2.87, value: 34, rarity: 'uncommon' },
      { name: 'Amber Trout', weight: 1.62, value: 27, rarity: 'uncommon' },
      { name: 'Copper Bream', weight: 1.18, value: 16, rarity: 'common' },
      { name: 'Reed Perch', weight: 0.74, value: 11, rarity: 'common' },
    ];
    game.best = game.log[1];
  }
}
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!game.paused) update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
