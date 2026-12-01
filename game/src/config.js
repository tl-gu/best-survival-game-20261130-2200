// Ember Isle — configuration: every tunable number of the game in one place.
// Original game, original names. No assets are loaded from anywhere: all art is
// drawn on canvas and all sound is synthesized with WebAudio at run time.
export const CONFIG = {
  title: 'Ember Isle',
  subtitle: 'a castaway survival game',
  viewWidth: 1280,
  viewHeight: 720,
  worldWidth: 2560,
  worldHeight: 1760,
  // A full day lasts this many seconds of play. Day is safe, night brings wolves.
  dayLengthSec: 150,
  nightStart: 0.62, // fraction of the day when dusk turns to night
  nightEnd: 0.97, // fraction when dawn breaks again
  playerSpeed: 235,
  playerRadius: 18,
  playerMaxHealth: 100,
  playerMaxHunger: 100,
  hungerDrainPerSec: 0.32, // about five minutes of play per full belly
  starveDamagePerSec: 2.5,
  gatherRange: 78,
  swingCooldownSec: 0.34,
  treeHits: 3,
  rockHits: 4,
  bushBerries: 3,
  bushRegrowSec: 45,
  wolfHealth: 34,
  wolfSpeed: 132,
  wolfBiteDamage: 8,
  wolfBiteCooldownSec: 1.1,
  wolfSpawnPerNight: 4,
  wolfAvoidFireRadius: 190,
  campfireCost: { wood: 5 },
  fenceCost: { wood: 3 },
  workbenchCost: { wood: 4, stone: 2 },
  stoneAxeCost: { wood: 4, stone: 2 },
  fenceHealth: 60,
  fenceThornDamage: 6,
  campfireLightRadius: 230,
  berryEatHunger: 18,
  berryEatHealth: 4,
  poulticeCost: { berry: 3 },
  poulticeHeal: 25,
  axeDamageBonus: 1, // stone axe: one extra resource per hit, faster swings
  seed: 20261130,
};

// Costs shown in the build menu, in the order the HUD lists them.
export const BUILD_MENU = [
  { key: '1', name: 'Campfire', cost: { wood: 5 }, desc: 'light + warmth, wolves keep away' },
  { key: '2', name: 'Spike fence', cost: { wood: 3 }, desc: 'hurts wolves that push through' },
  { key: '3', name: 'Workbench', cost: { wood: 4, stone: 2 }, desc: 'craft a stone axe nearby' },
  { key: '4', name: 'Stone axe', cost: { wood: 4, stone: 2 }, desc: 'near a workbench: +1 yield, faster' },
  { key: 'E', name: 'Eat berry', cost: { berry: 1 }, desc: '+18 hunger, +4 health' },
  { key: 'Q', name: 'Poultice', cost: { berry: 3 }, desc: '+25 health' },
];

// Mulberry32: a tiny seeded PRNG so a ?seed= URL replays the same island.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(value, min, max) {
  return value < min ? min : value > max ? max : value;
}

export function distance(ax, ay, bx, by) {
  const dx = ax - bx, dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

export function formatCost(cost) {
  return Object.entries(cost).map(([k, v]) => `${v} ${k}`).join(' + ');
}
