// Stillwater Dawn — pure game logic, no DOM. tools/sim-test.mjs imports this
// file in Node and plays thousands of mornings to prove the loop is fair:
// every cast can land, the shop pays for itself, and nothing gets stuck.

import { SPECIES, SHOP } from './species.js';

// Deterministic RNG so screenshots and sims are reproducible from a seed.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RARITY_WEIGHT = { common: 46, uncommon: 27, rare: 15, epic: 8, legendary: 2.2 };

// Pick which fish takes the bait. Zone match and glow bait tilt the table
// toward rarer fish; nothing is ever impossible, only unlikely.
export function pickSpecies(rng, zone, baitLevel) {
  let total = 0;
  const weights = SPECIES.map((s) => {
    let w = RARITY_WEIGHT[s.rarity];
    if (s.zone === zone) w *= 2.6;
    else if (Math.abs(s.zone - zone) === 2) w *= 0.35;
    const rareBoost = 1 + baitLevel * 0.55;
    if (s.rarity === 'rare') w *= rareBoost;
    if (s.rarity === 'epic') w *= rareBoost * rareBoost * 0.8;
    if (s.rarity === 'legendary') w *= 1 + baitLevel * 1.1;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollWeight(rng, species) {
  const [lo, hi] = species.weight;
  // Skew small: a personal best should feel earned, not average.
  const t = Math.pow(rng(), 1.35);
  return Math.round((lo + (hi - lo) * t) * 100) / 100;
}

export function catchValue(species, weightKg) {
  const [lo, hi] = species.weight;
  const sizeBonus = 1 + ((weightKg - lo) / Math.max(0.01, hi - lo)) * 0.9;
  return Math.max(1, Math.round(species.value * sizeBonus));
}

// Cast power 0..1 -> landing zone. The deep ring is a narrow sweet band,
// not the far edge: full power overshoots into the far shallows.
export function castZone(power) {
  if (power < 0.38) return 0;
  if (power < 0.68) return 1;
  if (power < 0.88) return 2;
  return 1; // overshoot: splashdown past the ring, back to open water
}

export function biteDelay(rng, lanternLevel) {
  const base = 2.6 + rng() * 4.2;
  return Math.max(1.1, base - lanternLevel * 0.9);
}

// One tick of the reel fight. holding = player reels; fish bursts are
// scheduled by the caller. Returns the new fight state.
export function reelStep(state, dt, holding, gear) {
  const { rod, line } = gear;
  const safeHi = 0.72 + rod * 0.05;          // top of the green zone
  const snapAt = 1.0 + line * 0.06;          // tension that breaks the line
  let { distance, tension, strain, slack } = state;

  if (holding) {
    distance -= dt * (2.6 + line * 0.45);
    tension += dt * (0.42 + state.fight * 0.22);
  } else {
    tension -= dt * 0.85;
    distance += dt * state.fight * 0.55;     // it swims away while you rest
  }
  if (state.burst > 0) {
    tension += dt * state.fight * 0.75;
    distance += dt * state.fight * 1.15;
  }
  tension = Math.max(0, Math.min(1.25, tension));
  distance = Math.max(0, Math.min(42, distance));

  // Strain builds only above the green zone; slack builds when the line
  // is nearly loose. Both forgive a moment of panic before they punish.
  strain = tension > safeHi ? strain + dt * (tension - safeHi) * 2.4 : Math.max(0, strain - dt * 0.5);
  slack = tension < 0.08 && !holding ? slack + dt : Math.max(0, slack - dt * 1.6);

  let outcome = 'fighting';
  if (distance <= 0.4) outcome = 'landed';
  else if (tension >= snapAt || strain >= 1) outcome = 'snapped';
  else if (slack >= 2.6) outcome = 'escaped';
  return { ...state, distance, tension, strain, slack, outcome, safeHi };
}

export function shopPrice(itemId, level) {
  const item = SHOP.find((s) => s.id === itemId);
  if (!item || level >= item.max) return null;
  return item.prices[level];
}

// A whole morning, played by a competent bot: aim for the deep ring,
// strike on time, reel in pulses. Used by the sim test, never by the game.
export function simulateMorning(seed, casts = 14) {
  const rng = mulberry32(seed);
  const gear = { bait: 0, rod: 0, line: 0, lantern: 0 };
  let coins = 0, caught = 0, snapped = 0, escaped = 0, worth = 0, best = null;
  for (let c = 0; c < casts; c++) {
    // Buy the cheapest useful upgrade whenever it is affordable.
    for (const item of SHOP) {
      const price = shopPrice(item.id, gear[item.id]);
      if (price !== null && coins >= price + 10) { coins -= price; gear[item.id]++; break; }
    }
    const power = 0.72 + (rng() - 0.5) * 0.22;         // aim at the ring, humanly
    const zone = castZone(Math.max(0, Math.min(1, power)));
    const species = pickSpecies(rng, zone, gear.bait);
    const weight = rollWeight(rng, species);
    let fight = {
      distance: 9 + zone * 6 + rng() * 5, tension: 0.35, strain: 0, slack: 0,
      fight: species.fight, burst: 0, outcome: 'fighting',
    };
    let burstTimer = 1 + rng() * 2;
    for (let t = 0; t < 60 * 45 && fight.outcome === 'fighting'; t++) {
      const dt = 1 / 60;
      burstTimer -= dt;
      if (burstTimer <= 0) { fight.burst = 0.5 + rng() * 0.8; burstTimer = 1.6 + rng() * 2.4; }
      if (fight.burst > 0) fight.burst -= dt;
      // Bot policy: reel until tension nears the green ceiling, then rest.
      const holding = fight.tension < 0.62 + gear.rod * 0.04 && fight.burst <= 0;
      fight = reelStep(fight, dt, holding, gear);
    }
    if (fight.outcome === 'landed') {
      const value = catchValue(species, weight);
      caught++; coins += value; worth += value;
      if (!best || value > best.value) best = { name: species.name, weight, value };
    } else if (fight.outcome === 'snapped') snapped++;
    else escaped++;
  }
  return { caught, snapped, escaped, worth, coins, best, gear };
}
