// Ember Isle — world: the island, its resources and the day/night clock.
// The island is generated once from a seed: trees, rocks, berry bushes, flowers
// and a pond, scattered so no two visits play the same. Day and night are a
// single clock; night is when the wolves come out.
import { CONFIG, mulberry32, clamp } from './config.js';

export function createWorld(seed) {
  const rand = mulberry32(seed);
  const world = {
    seed,
    timeOfDay: 0.08, // 0 = dawn, 1 = next dawn
    day: 1,
    trees: [],
    rocks: [],
    bushes: [],
    flowers: [],
    pond: { x: 1980, y: 420, rx: 220, ry: 130 },
    buildings: [], // {kind:'campfire'|'fence'|'workbench', x, y, hp}
    wolves: [],
    pickups: [], // floating +1 wood / +1 stone popups
    particles: [],
    shake: 0,
  };
  const margin = 140;
  const place = (list, count, make) => {
    let guard = 0;
    while (list.length < count && guard++ < count * 40) {
      const x = margin + rand() * (CONFIG.worldWidth - margin * 2);
      const y = margin + rand() * (CONFIG.worldHeight - margin * 2);
      // Keep the landing clearing and the pond clear.
      if (Math.hypot(x - 1280, y - 880) < 190) continue;
      if (Math.hypot((x - world.pond.x) / 1.4, (y - world.pond.y) / 1.4) < 260) continue;
      list.push(make(x, y));
    }
  };
  place(world.trees, 64, (x, y) => ({
    kind: 'tree', x, y, hp: CONFIG.treeHits, maxHp: CONFIG.treeHits,
    sway: rand() * Math.PI * 2, size: 0.85 + rand() * 0.4,
  }));
  place(world.rocks, 30, (x, y) => ({
    kind: 'rock', x, y, hp: CONFIG.rockHits, maxHp: CONFIG.rockHits,
    size: 0.8 + rand() * 0.5, rot: rand() * Math.PI,
  }));
  place(world.bushes, 26, (x, y) => ({
    kind: 'bush', x, y, berries: CONFIG.bushBerries, regrow: 0, size: 0.9 + rand() * 0.3,
  }));
  place(world.flowers, 90, (x, y) => ({
    kind: 'flower', x, y, hue: rand() < 0.5 ? 'violet' : 'amber', size: 0.7 + rand() * 0.5,
  }));
  return world;
}

// 0..1 brightness of the world: 1 at noon, ~0.25 at midnight.
export function daylight(world) {
  const t = world.timeOfDay;
  if (t < 0.5) return 1;
  if (t < CONFIG.nightStart) return 1 - ((t - 0.5) / (CONFIG.nightStart - 0.5)) * 0.35;
  if (t < CONFIG.nightEnd) return 0.65 - ((t - CONFIG.nightStart) / (CONFIG.nightEnd - CONFIG.nightStart)) * 0.4;
  return 0.25 + ((t - CONFIG.nightEnd) / (1 - CONFIG.nightEnd)) * 0.75;
}

export function isNight(world) {
  return world.timeOfDay >= CONFIG.nightStart && world.timeOfDay < CONFIG.nightEnd;
}

export function clockLabel(world) {
  const t = world.timeOfDay;
  if (t < CONFIG.nightStart) {
    const frac = t / CONFIG.nightStart;
    return `Day ${world.day} — ${frac < 0.5 ? 'Morning' : frac < 0.85 ? 'Afternoon' : 'Dusk'}`;
  }
  return `Day ${world.day} — Night`;
}

export function advanceClock(world, dt) {
  world.timeOfDay += dt / CONFIG.dayLengthSec;
  if (world.timeOfDay >= 1) {
    world.timeOfDay -= 1;
    world.day += 1;
    return true; // dawn of a new day
  }
  return false;
}

// Berry bushes slowly grow their berries back.
export function updateBushes(world, dt) {
  for (const bush of world.bushes) {
    if (bush.berries < CONFIG.bushBerries) {
      bush.regrow += dt;
      if (bush.regrow >= CONFIG.bushRegrowSec) {
        bush.berries += 1;
        bush.regrow = 0;
      }
    }
  }
}

export function addPopup(world, x, y, text, color) {
  world.pickups.push({ x, y, text, color: color || '#fff', life: 1.1, maxLife: 1.1 });
}

export function addParticles(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = (speed || 90) * (0.4 + Math.random() * 0.8);
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.5 + Math.random() * 0.4, maxLife: 0.9, color, size: 2 + Math.random() * 3,
    });
  }
}

export function updatePickupsAndParticles(world, dt) {
  for (const p of world.pickups) { p.y -= 34 * dt; p.life -= dt; }
  world.pickups = world.pickups.filter((p) => p.life > 0);
  for (const p of world.particles) {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);
  world.shake = Math.max(0, world.shake - dt * 3);
}

// Nearest gatherable within range of a point, or null.
export function nearestGatherable(world, x, y, range) {
  let best = null, bestD = range;
  const consider = (list) => {
    for (const e of list) {
      if (e.hp !== undefined && e.hp <= 0) continue;
      if (e.kind === 'bush' && e.berries <= 0) continue;
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestD) { best = e; bestD = d; }
    }
  };
  consider(world.trees); consider(world.rocks); consider(world.bushes);
  return best;
}

export function nearestWolf(world, x, y, range) {
  let best = null, bestD = range;
  for (const w of world.wolves) {
    const d = Math.hypot(w.x - x, w.y - y);
    if (d < bestD) { best = w; bestD = d; }
  }
  return best;
}

export function campfireNear(world, x, y, radius) {
  return world.buildings.some((b) => b.kind === 'campfire' && Math.hypot(b.x - x, b.y - y) < radius);
}

export function workbenchNear(world, x, y, radius) {
  return world.buildings.some((b) => b.kind === 'workbench' && Math.hypot(b.x - x, b.y - y) < radius);
}

export function clampToWorld(x, y, radius) {
  return {
    x: clamp(x, 60 + radius, CONFIG.worldWidth - 60 - radius),
    y: clamp(y, 60 + radius, CONFIG.worldHeight - 60 - radius),
  };
}
