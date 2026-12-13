// Stillwater Dawn — balance proof. Plays 2,000 mornings with a competent
// bot (aims at the deep ring, reels in pulses, buys gear when affordable)
// against the exact logic the game ships, and fails loudly if the loop
// is unfair, stuck, or the shop never pays for itself.
// Run: node tools/sim-test.mjs

import { simulateMorning, castZone, pickSpecies, mulberry32 } from '../game/src/logic.js';

let caught = 0, snapped = 0, escaped = 0, worth = 0, bestValue = 0, mornings = 0;
let legendary = 0, morningsWithCatch = 0;
const N = 2000;
for (let seed = 1; seed <= N; seed++) {
  const m = simulateMorning(seed * 7919);
  mornings++;
  caught += m.caught; snapped += m.snapped; escaped += m.escaped; worth += m.worth;
  if (m.caught > 0) morningsWithCatch++;
  if (m.best && m.best.value > bestValue) bestValue = m.best.value;
  if (m.best && m.best.name === 'Stillwater Leviathan') legendary++;
}
const casts = N * 14;
console.log(`mornings simulated : ${mornings} (${casts} casts)`);
console.log(`landed             : ${caught} (${(100 * caught / casts).toFixed(1)}% of casts)`);
console.log(`snapped / escaped  : ${snapped} / ${escaped}`);
console.log(`mean day worth     : ${(worth / N).toFixed(1)} coins`);
console.log(`mornings w/ a catch: ${(100 * morningsWithCatch / N).toFixed(1)}%`);
console.log(`best single fish   : ${bestValue} coins; leviathan mornings: ${legendary}`);

// Zone bands: the deep ring must be reachable but narrow.
const zoneCounts = [0, 0, 0];
for (let p = 0; p <= 1000; p++) zoneCounts[castZone(p / 1000)]++;
console.log(`cast power bands   : shallows ${zoneCounts[0] / 10}% · open ${zoneCounts[1] / 10}% · deep ring ${zoneCounts[2] / 10}%`);

// Species table sanity: every resident can actually be hooked somewhere.
const rng = mulberry32(42);
const seen = new Set();
for (let i = 0; i < 200000; i++) seen.add(pickSpecies(rng, i % 3, 3).id);
console.log(`species reachable  : ${seen.size}/12 with max glow bait`);

const failures = [];
if (caught / casts < 0.55) failures.push('land rate below 55% — the fight is too hard');
if (caught / casts > 0.97) failures.push('land rate above 97% — the fight has no teeth');
if (morningsWithCatch / N < 0.99) failures.push('some mornings catch nothing');
if (worth / N < 90) failures.push('mean day worth under 90 — shop prices unreachable');
if (seen.size !== 12) failures.push('not all species are reachable');
if (zoneCounts[2] === 0) failures.push('deep ring unreachable');
if (failures.length) {
  console.error('FAIL:', failures.join('; '));
  process.exit(1);
}
console.log('PASS: the morning is fair, the shop pays, every fish can be met.');
