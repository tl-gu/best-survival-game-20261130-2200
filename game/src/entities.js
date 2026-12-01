// Ember Isle — entities: the castaway, the shadow wolves, gathering, building
// and crafting. All game rules live here: what a swing hits, what a night costs,
// what a campfire is worth.
import { CONFIG, clamp, distance } from './config.js';
import {
  nearestGatherable, nearestWolf, campfireNear, workbenchNear,
  addPopup, addParticles, clampToWorld,
} from './world.js';

export function createPlayer() {
  return {
    x: 1280, y: 880, vx: 0, vy: 0, facing: 1, // 1 right, -1 left
    health: CONFIG.playerMaxHealth,
    hunger: CONFIG.playerMaxHunger,
    wood: 0, stone: 0, berry: 2, fiber: 0,
    hasStoneAxe: false,
    swingTimer: 0, swingAnim: 0, hurtTimer: 0, eatTimer: 0,
    steps: 0, gathered: 0, built: 0, wolvesSlain: 0,
    moving: false,
  };
}

export function createWolf(x, y) {
  return {
    x, y, hp: CONFIG.wolfHealth, maxHp: CONFIG.wolfHealth,
    speed: CONFIG.wolfSpeed * (0.9 + Math.random() * 0.25),
    biteTimer: 0, lunge: 0, phase: Math.random() * Math.PI * 2,
    targetFence: null,
  };
}

function hasCost(player, cost) {
  return Object.entries(cost).every(([k, v]) => player[k] >= v);
}

function payCost(player, cost) {
  for (const [k, v] of Object.entries(cost)) player[k] -= v;
}

// Move the player with the held keys; returns true while walking.
export function movePlayer(player, keys, dt) {
  let dx = 0, dy = 0;
  if (keys['arrowleft'] || keys['a']) dx -= 1;
  if (keys['arrowright'] || keys['d']) dx += 1;
  if (keys['arrowup'] || keys['w']) dy -= 1;
  if (keys['arrowdown'] || keys['s']) dy += 1;
  const len = Math.hypot(dx, dy);
  player.moving = len > 0;
  if (len > 0) {
    dx /= len; dy /= len;
    if (dx !== 0) player.facing = dx > 0 ? 1 : -1;
    player.x += dx * CONFIG.playerSpeed * dt;
    player.y += dy * CONFIG.playerSpeed * dt;
    player.steps += dt;
  }
  const p = clampToWorld(player.x, player.y, CONFIG.playerRadius);
  player.x = p.x; player.y = p.y;
  player.swingTimer = Math.max(0, player.swingTimer - dt);
  player.swingAnim = Math.max(0, player.swingAnim - dt);
  player.hurtTimer = Math.max(0, player.hurtTimer - dt);
  player.eatTimer = Math.max(0, player.eatTimer - dt);
}

// One swing of the axe: hit a wolf first, else gather from the nearest resource.
export function swingAxe(world, player, sounds) {
  if (player.swingTimer > 0) return;
  const cooldown = player.hasStoneAxe ? CONFIG.swingCooldownSec * 0.7 : CONFIG.swingCooldownSec;
  player.swingTimer = cooldown;
  player.swingAnim = 0.28;
  const bonus = player.hasStoneAxe ? CONFIG.axeDamageBonus : 0;

  const wolf = nearestWolf(world, player.x, player.y, CONFIG.gatherRange + 26);
  if (wolf) {
    wolf.hp -= 12 + bonus * 4;
    wolf.lunge = 0.25;
    world.shake = 0.25;
    addParticles(world, wolf.x, wolf.y, '#e33', 8, 120);
    sounds.hit();
    if (wolf.hp <= 0) {
      player.wolvesSlain += 1;
      addPopup(world, wolf.x, wolf.y, 'Wolf driven off!', '#ffd24a');
      addParticles(world, wolf.x, wolf.y, '#888', 14, 160);
      world.wolves = world.wolves.filter((w) => w !== wolf);
      sounds.slay();
    }
    return;
  }

  const target = nearestGatherable(world, player.x, player.y, CONFIG.gatherRange);
  if (!target) {
    sounds.swing();
    return;
  }
  if (target.kind === 'tree') {
    target.hp -= 1;
    player.wood += 1 + bonus;
    player.gathered += 1 + bonus;
    addPopup(world, target.x, target.y - 30, `+${1 + bonus} wood`, '#c98f4e');
    addParticles(world, target.x, target.y - 10, '#a06a2c', 6, 80);
    sounds.chop();
    if (target.hp <= 0) {
      player.wood += 2;
      addPopup(world, target.x, target.y - 52, '+2 wood — tree felled!', '#ffd24a');
      addParticles(world, target.x, target.y - 20, '#7a4d1d', 16, 150);
      world.trees = world.trees.filter((t) => t !== target);
    }
  } else if (target.kind === 'rock') {
    target.hp -= 1;
    player.stone += 1 + bonus;
    player.gathered += 1 + bonus;
    addPopup(world, target.x, target.y - 24, `+${1 + bonus} stone`, '#b9c0cc');
    addParticles(world, target.x, target.y - 8, '#8d94a3', 6, 80);
    sounds.chip();
    if (target.hp <= 0) {
      player.stone += 2;
      addPopup(world, target.x, target.y - 46, '+2 stone', '#ffd24a');
      world.rocks = world.rocks.filter((t) => t !== target);
    }
  } else if (target.kind === 'bush') {
    const take = Math.min(target.berries, 1 + bonus);
    target.berries -= take;
    player.berry += take;
    player.gathered += take;
    addPopup(world, target.x, target.y - 22, `+${take} berry`, '#ff6b81');
    addParticles(world, target.x, target.y - 6, '#e5484d', 5, 60);
    sounds.pick();
  }
}

// Eat a berry, or brew a poultice from three.
export function eatBerry(world, player, sounds) {
  if (player.berry < 1 || player.eatTimer > 0) return false;
  player.berry -= 1;
  player.hunger = clamp(player.hunger + CONFIG.berryEatHunger, 0, CONFIG.playerMaxHunger);
  player.health = clamp(player.health + CONFIG.berryEatHealth, 0, CONFIG.playerMaxHealth);
  player.eatTimer = 0.5;
  addPopup(world, player.x, player.y - 34, '+18 hunger', '#ff6b81');
  sounds.eat();
  return true;
}

export function brewPoultice(world, player, sounds) {
  if (player.berry < CONFIG.poulticeCost.berry) return false;
  player.berry -= CONFIG.poulticeCost.berry;
  player.health = clamp(player.health + CONFIG.poulticeHeal, 0, CONFIG.playerMaxHealth);
  addPopup(world, player.x, player.y - 34, `+${CONFIG.poulticeHeal} health`, '#7ee081');
  addParticles(world, player.x, player.y, '#7ee081', 10, 70);
  sounds.craft();
  return true;
}

// Build at the player's feet. Returns a message for the HUD, or null.
export function tryBuild(world, player, kind, sounds) {
  const costs = {
    campfire: CONFIG.campfireCost,
    fence: CONFIG.fenceCost,
    workbench: CONFIG.workbenchCost,
  };
  const cost = costs[kind];
  if (!cost || !hasCost(player, cost)) return 'Not enough materials.';
  // Each kind lands on its own spot around the player so a camp, a fence and
  // a bench can stand side by side instead of stacking on one tile.
  const offsets = {
    campfire: [46, 34],
    fence: [46, -46],
    workbench: [-58, 22],
  };
  const [ox, oy] = offsets[kind];
  const x = player.x + player.facing * ox;
  const y = player.y + oy;
  if (world.buildings.some((b) => distance(b.x, b.y, x, y) < 52)) return 'Too close to another building.';
  payCost(player, cost);
  const building = { kind, x, y, hp: kind === 'fence' ? CONFIG.fenceHealth : 999 };
  world.buildings.push(building);
  player.built += 1;
  addParticles(world, x, y, '#ffd24a', 12, 110);
  sounds.craft();
  return kind === 'campfire' ? 'Campfire built — its light keeps wolves back.'
    : kind === 'fence' ? 'Spike fence raised.'
    : 'Workbench built — craft a stone axe nearby with [4].';
}

export function craftStoneAxe(world, player, sounds) {
  if (player.hasStoneAxe) return 'You already carry a stone axe.';
  if (!workbenchNear(world, player.x, player.y, 130)) return 'Stand near a workbench to craft.';
  if (!hasCost(player, CONFIG.stoneAxeCost)) return 'Need 4 wood + 2 stone.';
  payCost(player, CONFIG.stoneAxeCost);
  player.hasStoneAxe = true;
  addPopup(world, player.x, player.y - 34, 'Stone axe crafted!', '#ffd24a');
  sounds.craft();
  return 'Stone axe crafted — +1 yield, faster swings.';
}

// Wolves spawn at the island edge when night falls.
export function spawnNightWolves(world, player) {
  const count = CONFIG.wolfSpawnPerNight + Math.floor(world.day / 2);
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const r = 700 + Math.random() * 250;
    const x = clamp(player.x + Math.cos(angle) * r, 80, CONFIG.worldWidth - 80);
    const y = clamp(player.y + Math.sin(angle) * r, 80, CONFIG.worldHeight - 80);
    world.wolves.push(createWolf(x, y));
  }
  return count;
}

function wolfNearFire(world, wolf) {
  for (const b of world.buildings) {
    if (b.kind === 'campfire' && distance(b.x, b.y, wolf.x, wolf.y) < CONFIG.wolfAvoidFireRadius) return true;
  }
  return false;
}

// Wolves hunt the player, chew through fences, and shy away from campfires.
export function updateWolves(world, player, dt, sounds) {
  for (const wolf of world.wolves) {
    wolf.biteTimer = Math.max(0, wolf.biteTimer - dt);
    wolf.lunge = Math.max(0, wolf.lunge - dt);
    const dPlayer = distance(wolf.x, wolf.y, player.x, player.y);
    const nearFire = wolfNearFire(world, wolf);
    // A fence between wolf and player gets chewed first.
    let fence = null;
    for (const b of world.buildings) {
      if (b.kind !== 'fence') continue;
      if (distance(b.x, b.y, wolf.x, wolf.y) < 46 && distance(b.x, b.y, player.x, player.y) < distance(wolf.x, wolf.y, player.x, player.y)) {
        fence = b; break;
      }
    }
    let tx, ty;
    if (fence) { tx = fence.x; ty = fence.y; }
    else if (nearFire && dPlayer > 130) {
      // Circle the firelight, looking for a gap.
      const ang = Math.atan2(wolf.y - player.y, wolf.x - player.x) + dt * 0.55;
      tx = player.x + Math.cos(ang) * 175;
      ty = player.y + Math.sin(ang) * 175;
    } else { tx = player.x; ty = player.y; }
    const d = Math.hypot(tx - wolf.x, ty - wolf.y) || 1;
    const speed = wolf.lunge > 0 ? wolf.speed * 0.4 : wolf.speed;
    wolf.x += ((tx - wolf.x) / d) * speed * dt;
    wolf.y += ((ty - wolf.y) / d) * speed * dt;
    wolf.phase += dt * 6;
    if (fence && distance(wolf.x, wolf.y, fence.x, fence.y) < 34) {
      fence.hp -= CONFIG.fenceThornDamage * dt * 2;
      wolf.hp -= CONFIG.fenceThornDamage * dt;
      addParticles(world, fence.x, fence.y, '#c98f4e', 2, 50);
      if (fence.hp <= 0) {
        world.buildings = world.buildings.filter((b) => b !== fence);
        addPopup(world, fence.x, fence.y, 'Fence broken!', '#ff6b6b');
      }
      if (wolf.hp <= 0) {
        player.wolvesSlain += 1;
        world.wolves = world.wolves.filter((w) => w !== wolf);
        addPopup(world, wolf.x, wolf.y, 'Wolf driven off!', '#ffd24a');
      }
    } else if (dPlayer < 40 && wolf.biteTimer <= 0) {
      wolf.biteTimer = CONFIG.wolfBiteCooldownSec;
      hurtPlayer(world, player, CONFIG.wolfBiteDamage, sounds);
    }
  }
}

export function hurtPlayer(world, player, amount, sounds) {
  player.health = clamp(player.health - amount, 0, CONFIG.playerMaxHealth);
  player.hurtTimer = 0.4;
  world.shake = 0.4;
  addParticles(world, player.x, player.y, '#e33', 8, 120);
  sounds.hurt();
}

// Hunger ticks down; an empty belly eats health instead.
export function updateHunger(world, player, dt) {
  const nearFire = campfireNear(world, player.x, player.y, CONFIG.campfireLightRadius);
  const drain = nearFire ? CONFIG.hungerDrainPerSec * 0.6 : CONFIG.hungerDrainPerSec;
  player.hunger = clamp(player.hunger - drain * dt, 0, CONFIG.playerMaxHunger);
  if (player.hunger <= 0) {
    player.health = clamp(player.health - CONFIG.starveDamagePerSec * dt, 0, CONFIG.playerMaxHealth);
  }
}

export function isDead(player) {
  return player.health <= 0;
}
