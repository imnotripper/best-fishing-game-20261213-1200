// Stillwater Dawn — the lake's twelve residents.
// Every fish is original to this game: name, colours, temperament and price.
// `fight` drives the reel minigame (burst strength), `zone` is where it
// prefers to feed: 0 = reed shallows, 1 = open water, 2 = the deep ring.

export const RARITY = {
  common:    { label: 'Common',    color: '#b8c7c2', stars: 1 },
  uncommon:  { label: 'Uncommon',  color: '#7fd08c', stars: 2 },
  rare:      { label: 'Rare',      color: '#5fb6e8', stars: 3 },
  epic:      { label: 'Epic',      color: '#c792ea', stars: 4 },
  legendary: { label: 'Legendary', color: '#ffc857', stars: 5 },
};

export const SPECIES = [
  { id: 'minnow',   name: 'Dawn Minnow',        rarity: 'common',    zone: 0, weight: [0.08, 0.35], value: 4,   fight: 0.25, body: '#c9d6ce', belly: '#f2ead8', fin: '#8fb3a4', pattern: 'stripe',  blurb: 'First to wake, last to worry.' },
  { id: 'perch',    name: 'Reed Perch',         rarity: 'common',    zone: 0, weight: [0.3, 1.1],   value: 8,   fight: 0.4,  body: '#9db87a', belly: '#eef0d2', fin: '#d98a4b', pattern: 'bars',    blurb: 'Guards the reeds like a small landlord.' },
  { id: 'bream',    name: 'Copper Bream',       rarity: 'common',    zone: 1, weight: [0.5, 1.8],   value: 11,  fight: 0.45, body: '#c08a52', belly: '#f0d9ae', fin: '#8a5a30', pattern: 'scales',  blurb: 'Shines like a coin someone dropped in 1962.' },
  { id: 'trout',    name: 'Amber Trout',        rarity: 'uncommon',  zone: 1, weight: [0.6, 2.4],   value: 18,  fight: 0.65, body: '#b5763c', belly: '#f6e3c2', fin: '#7c4a22', pattern: 'spots',   blurb: 'Runs upstream in its dreams.' },
  { id: 'carp',     name: 'Mist Carp',          rarity: 'uncommon',  zone: 0, weight: [1.2, 4.2],   value: 22,  fight: 0.6,  body: '#8d9aa5', belly: '#e6e2d4', fin: '#5d6d78', pattern: 'scales',  blurb: 'Old, slow, and entirely unbothered.' },
  { id: 'eel',      name: 'Velvet Eel',         rarity: 'uncommon',  zone: 2, weight: [0.7, 2.6],   value: 26,  fight: 0.8,  body: '#4a4a6b', belly: '#9a93b8', fin: '#2e2e4a', pattern: 'plain',   blurb: 'A ribbon that learned to swim.' },
  { id: 'pike',     name: 'Lantern Pike',       rarity: 'rare',      zone: 1, weight: [1.5, 5.0],   value: 38,  fight: 0.95, body: '#5d7d4f', belly: '#dfe8c8', fin: '#3c5531', pattern: 'spots',   blurb: 'Its eyes catch first light before the sun does.' },
  { id: 'catfish',  name: 'Thorn Catfish',      rarity: 'rare',      zone: 2, weight: [2.0, 6.5],   value: 46,  fight: 0.9,  body: '#5a5148', belly: '#b8ab98', fin: '#3a332c', pattern: 'plain',   blurb: 'Whiskers first, questions later.' },
  { id: 'koi',      name: 'Sun Koi',            rarity: 'rare',      zone: 0, weight: [0.9, 3.0],   value: 55,  fight: 0.7,  body: '#e8e2d4', belly: '#fffaf0', fin: '#e86a3c', pattern: 'patch',   blurb: 'Wears the sunrise it swims under.' },
  { id: 'salmon',   name: 'Ember Salmon',       rarity: 'epic',      zone: 2, weight: [2.5, 7.5],   value: 85,  fight: 1.2,  body: '#c65a4a', belly: '#f2cdb4', fin: '#8a3527', pattern: 'spots',   blurb: 'Fights like the river is watching.' },
  { id: 'sturgeon', name: 'Pearl Sturgeon',     rarity: 'epic',      zone: 2, weight: [4.0, 11.0],  value: 120, fight: 1.15, body: '#7a8296', belly: '#e8e6da', fin: '#4c5266', pattern: 'ridge',   blurb: 'Armoured in river pearls.' },
  { id: 'leviathan',name: 'Stillwater Leviathan', rarity: 'legendary', zone: 2, weight: [9.0, 18.0], value: 300, fight: 1.5, body: '#2e5d6b', belly: '#bfe0d8', fin: '#173d47', pattern: 'glow',   blurb: 'The lake keeps one secret. This is it.' },
];

// The dawn shop. Prices climb per level; effects are read by logic.js.
export const SHOP = [
  { id: 'bait',    key: '1', name: 'Glow Bait',    icon: '✦', max: 3, prices: [40, 90, 180], blurb: 'Rarer fish notice you' },
  { id: 'rod',     key: '2', name: 'Willow Rod',   icon: '⌒', max: 3, prices: [50, 110, 220], blurb: 'Wider safe tension zone' },
  { id: 'line',    key: '3', name: 'Silk Line',    icon: '∿', max: 3, prices: [35, 80, 160],  blurb: 'Harder to snap, faster reel' },
  { id: 'lantern', key: '4', name: 'Dock Lantern', icon: '☀', max: 2, prices: [60, 140],      blurb: 'Fish bite sooner' },
];

export const ZONES = [
  { name: 'Reed Shallows', note: 'safe, small fish' },
  { name: 'Open Water',    note: 'a fair mix' },
  { name: 'The Deep Ring', note: 'rare + restless' },
];
