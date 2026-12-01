// Ember Isle — shots: deterministic scene setups for the screenshots.
// ?shot=start shows the title screen over a morning island; ?shot=day a busy
// midday of gathering; ?shot=build a stocked camp with a fire, fences and a
// workbench; ?shot=night the wolves closing in by firelight. Each scene is a
// real moment of the running game, not a mock-up.
import { CONFIG } from './config.js';
import { createWolf } from './entities.js';

function stockCamp(world, player) {
  const cx = player.x, cy = player.y;
  world.buildings.push(
    { kind: 'campfire', x: cx - 90, y: cy + 60, hp: 999 },
    { kind: 'fence', x: cx - 150, y: cy - 60, hp: CONFIG.fenceHealth },
    { kind: 'fence', x: cx - 60, y: cy - 130, hp: CONFIG.fenceHealth },
    { kind: 'fence', x: cx + 30, y: cy - 130, hp: CONFIG.fenceHealth },
    { kind: 'workbench', x: cx + 130, y: cy + 70, hp: 999 },
  );
  player.wood = 14;
  player.stone = 9;
  player.berry = 6;
}

function placeWolves(world, player, count) {
  for (let i = 0; i < count; i++) {
    const angle = -0.6 + i * 0.55;
    const r = 260 + (i % 2) * 120;
    world.wolves.push(createWolf(
      Math.max(90, Math.min(CONFIG.worldWidth - 90, player.x + Math.cos(angle) * r)),
      Math.max(90, Math.min(CONFIG.worldHeight - 90, player.y + Math.sin(angle) * r)),
    ));
  }
}

export function applyShot(shot, world, player, sounds) {
  if (shot === 'start') {
    // Title screen over a calm morning; the player stands by a fresh campfire.
    world.timeOfDay = 0.1;
    world.buildings.push({ kind: 'campfire', x: player.x - 70, y: player.y + 55, hp: 999 });
    player.wood = 6; player.stone = 3; player.berry = 4;
    return 'start';
  }
  if (shot === 'day') {
    world.timeOfDay = 0.32;
    player.x = 1150; player.y = 800;
    player.wood = 9; player.stone = 5; player.berry = 4;
    player.health = 92; player.hunger = 78;
    // A tree right beside the player, half-chopped, so the shot reads "gathering".
    const tree = world.trees.find((t) => Math.hypot(t.x - 1180, t.y - 760) < 400);
    if (tree) { tree.x = 1196; tree.y = 756; tree.hp = 1; }
    return 'play';
  }
  if (shot === 'build') {
    world.timeOfDay = 0.5;
    player.x = 1280; player.y = 880;
    player.health = 96; player.hunger = 84;
    player.hasStoneAxe = true;
    stockCamp(world, player);
    return 'play';
  }
  if (shot === 'night') {
    world.timeOfDay = 0.78;
    player.x = 1280; player.y = 880;
    player.health = 72; player.hunger = 55;
    player.hasStoneAxe = true;
    stockCamp(world, player);
    placeWolves(world, player, 4);
    return 'play';
  }
  return 'play';
}
