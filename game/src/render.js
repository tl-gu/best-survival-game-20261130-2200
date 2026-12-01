// Ember Isle — render: everything the player sees, drawn on one canvas.
// Original flat-colour art in a dusk palette: the island, its resources, the
// castaway, the wolves, campfire light, and the day/night sky. The HUD is drawn
// by ui.js; this file draws the world itself.
import { CONFIG, clamp } from './config.js';
import { daylight, isNight } from './world.js';

function drawTree(ctx, tree, time) {
  const sway = Math.sin(time * 0.9 + tree.sway) * 3 * tree.size;
  ctx.save();
  ctx.translate(tree.x + sway, tree.y);
  ctx.scale(tree.size, tree.size);
  // Trunk
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(-4, -26, 8, 28);
  // Three stacked canopies
  ctx.fillStyle = '#2f7a3d';
  ctx.beginPath(); ctx.moveTo(0, -78); ctx.lineTo(-24, -34); ctx.lineTo(24, -34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a9150';
  ctx.beginPath(); ctx.moveTo(0, -64); ctx.lineTo(-19, -26); ctx.lineTo(19, -26); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4caf62';
  ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(-14, -18); ctx.lineTo(14, -18); ctx.closePath(); ctx.fill();
  if (tree.hp < tree.maxHp) {
    ctx.fillStyle = '#ffdf6b';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${tree.hp}/${tree.maxHp}`, 0, -86);
  }
  ctx.restore();
}

function drawRock(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.rot);
  ctx.scale(rock.size, rock.size);
  ctx.fillStyle = '#8d94a3';
  ctx.beginPath();
  ctx.moveTo(-22, 8); ctx.lineTo(-16, -14); ctx.lineTo(4, -20); ctx.lineTo(20, -6); ctx.lineTo(16, 10); ctx.lineTo(-8, 14);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#aab1bf';
  ctx.beginPath();
  ctx.moveTo(-14, -10); ctx.lineTo(0, -16); ctx.lineTo(12, -8); ctx.lineTo(2, -2); ctx.lineTo(-10, -2);
  ctx.closePath(); ctx.fill();
  if (rock.hp < rock.maxHp) {
    ctx.fillStyle = '#ffdf6b';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`${rock.hp}/${rock.maxHp}`, 0, -28);
  }
  ctx.restore();
}

function drawBush(ctx, bush, time) {
  ctx.save();
  ctx.translate(bush.x, bush.y);
  ctx.scale(bush.size, bush.size);
  ctx.fillStyle = '#2c6b34';
  ctx.beginPath(); ctx.arc(-10, -6, 13, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(8, -10, 14, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 2, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff5a6e';
  for (let i = 0; i < bush.berries; i++) {
    const a = (i / 3) * Math.PI * 2 + time * 0.2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 9, -6 + Math.sin(a) * 6, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawFlower(ctx, flower) {
  ctx.save();
  ctx.translate(flower.x, flower.y);
  ctx.fillStyle = flower.hue === 'violet' ? '#b388ff' : '#ffcf4d';
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 4, Math.sin(a) * 4, 2.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(0, 0, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawBuilding(ctx, b, time) {
  if (b.kind === 'campfire') {
    const flick = Math.sin(time * 9 + b.x) * 3 + Math.sin(time * 13) * 2;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = '#6b4423';
    ctx.fillRect(-16, -2, 32, 7);
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(-12, -8, 24, 7);
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.moveTo(0, -34 - flick); ctx.quadraticCurveTo(12, -14, 6, -2);
    ctx.quadraticCurveTo(0, -8, -6, -2); ctx.quadraticCurveTo(-12, -14, 0, -34 - flick);
    ctx.fill();
    ctx.fillStyle = '#ffe66d';
    ctx.beginPath();
    ctx.moveTo(0, -22 - flick * 0.6); ctx.quadraticCurveTo(7, -10, 3, -2);
    ctx.quadraticCurveTo(0, -6, -3, -2); ctx.quadraticCurveTo(-7, -10, 0, -22 - flick * 0.6);
    ctx.fill();
    ctx.restore();
  } else if (b.kind === 'fence') {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.strokeStyle = '#8a5a30';
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(-18, 6); ctx.lineTo(18, 6); ctx.stroke();
    ctx.fillStyle = '#c98f4e';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 12 - 4, 6); ctx.lineTo(i * 12, -20); ctx.lineTo(i * 12 + 4, 6);
      ctx.closePath(); ctx.fill();
    }
    if (b.hp < CONFIG.fenceHealth) {
      ctx.fillStyle = '#ffdf6b';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`${Math.ceil(b.hp)}`, 0, -28);
    }
    ctx.restore();
  } else if (b.kind === 'workbench') {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.fillStyle = '#7a4d1d';
    ctx.fillRect(-22, -8, 44, 8);
    ctx.fillStyle = '#8a5a30';
    ctx.fillRect(-18, 0, 5, 14); ctx.fillRect(13, 0, 5, 14);
    ctx.fillStyle = '#b9c0cc';
    ctx.fillRect(-12, -16, 12, 6);
    ctx.fillStyle = '#c98f4e';
    ctx.fillRect(4, -15, 10, 4);
    ctx.restore();
  }
}

function drawWolf(ctx, wolf, time) {
  const bob = Math.sin(wolf.phase) * 2;
  const dir = wolf.x < 1280 ? 1 : -1;
  ctx.save();
  ctx.translate(wolf.x, wolf.y + bob);
  ctx.scale(dir, 1);
  // Tail
  ctx.strokeStyle = '#3a3a4a';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(-20, -8); ctx.quadraticCurveTo(-30, -14 + bob, -26, -4); ctx.stroke();
  // Body
  ctx.fillStyle = '#4a4a5e';
  ctx.beginPath(); ctx.ellipse(0, -8, 22, 11, 0, 0, Math.PI * 2); ctx.fill();
  // Head
  ctx.fillStyle = '#55556a';
  ctx.beginPath(); ctx.arc(20, -14, 11, 0, Math.PI * 2); ctx.fill();
  // Ears
  ctx.beginPath(); ctx.moveTo(14, -22); ctx.lineTo(17, -30); ctx.lineTo(21, -22); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(22, -22); ctx.lineTo(26, -30); ctx.lineTo(29, -21); ctx.closePath(); ctx.fill();
  // Snout
  ctx.fillStyle = '#3a3a4a';
  ctx.beginPath(); ctx.ellipse(30, -12, 7, 4.5, 0, 0, Math.PI * 2); ctx.fill();
  // Glowing eyes
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath(); ctx.arc(22, -16, 2.2, 0, Math.PI * 2); ctx.fill();
  // Legs
  ctx.strokeStyle = '#3a3a4a';
  ctx.lineWidth = 4;
  const step = Math.sin(wolf.phase * 1.6) * 5;
  ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(-12 + step, 12); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(12, 0); ctx.lineTo(12 - step, 12); ctx.stroke();
  // Health bar
  if (wolf.hp < wolf.maxHp) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-16, -38, 32, 5);
    ctx.fillStyle = '#ff5a5a';
    ctx.fillRect(-16, -38, 32 * (wolf.hp / wolf.maxHp), 5);
  }
  ctx.restore();
}

function drawPlayer(ctx, player, time) {
  const walk = player.moving ? Math.sin(time * 11) * 4 : 0;
  const hurt = player.hurtTimer > 0;
  ctx.save();
  ctx.translate(player.x, player.y);
  if (hurt && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.45;
  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 14, 15, 5, 0, 0, Math.PI * 2); ctx.fill();
  // Legs
  ctx.strokeStyle = '#3b2f2f';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-5, 2); ctx.lineTo(-5 + walk, 14); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(5, 2); ctx.lineTo(5 - walk, 14); ctx.stroke();
  // Body: teal tunic
  ctx.fillStyle = '#0f766e';
  ctx.beginPath();
  ctx.moveTo(-11, 2); ctx.lineTo(-9, -16); ctx.quadraticCurveTo(0, -20, 9, -16); ctx.lineTo(11, 2);
  ctx.closePath(); ctx.fill();
  // Belt
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(-10, -4, 20, 3);
  // Head
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath(); ctx.arc(0, -26, 10, 0, Math.PI * 2); ctx.fill();
  // Hair
  ctx.fillStyle = '#4a2c14';
  ctx.beginPath(); ctx.arc(0, -29, 10, Math.PI, Math.PI * 2); ctx.fill();
  ctx.fillRect(-10, -30, 20, 4);
  // Eyes
  ctx.fillStyle = '#1f2937';
  ctx.beginPath(); ctx.arc(-3.5 * player.facing + (player.facing < 0 ? 0 : 0), -26, 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(3.5, -26, 1.6, 0, Math.PI * 2); ctx.fill();
  // Axe, swinging
  const swing = player.swingAnim > 0 ? Math.sin((0.28 - player.swingAnim) / 0.28 * Math.PI) : 0;
  const armAngle = -0.9 + swing * 1.9;
  ctx.save();
  ctx.translate(10 * player.facing, -10);
  ctx.rotate(armAngle * player.facing);
  ctx.strokeStyle = '#8a5a30';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(16 * player.facing, -6); ctx.stroke();
  ctx.fillStyle = player.hasStoneAxe ? '#b9c0cc' : '#9c7b4f';
  ctx.beginPath();
  ctx.moveTo(16 * player.facing, -12); ctx.lineTo(26 * player.facing, -6); ctx.lineTo(16 * player.facing, 0);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.restore();
}

// The island ground: sand rim, grass centre, a pond, soft speckles.
function drawGround(ctx, cam, time) {
  const { x, y, w, h } = cam;
  ctx.fillStyle = '#7ec850';
  ctx.fillRect(x, y, w, h);
  // Sand rim
  ctx.fillStyle = '#ecd28a';
  ctx.beginPath();
  ctx.ellipse(CONFIG.worldWidth / 2, CONFIG.worldHeight / 2, CONFIG.worldWidth / 2, CONFIG.worldHeight / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#79b84a';
  ctx.beginPath();
  ctx.ellipse(CONFIG.worldWidth / 2, CONFIG.worldHeight / 2, CONFIG.worldWidth / 2 - 90, CONFIG.worldHeight / 2 - 90, 0, 0, Math.PI * 2);
  ctx.fill();
  // Grass speckles, fixed by a cheap hash so they never shimmer.
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let i = 0; i < 260; i++) {
    const gx = ((i * 7919) % CONFIG.worldWidth);
    const gy = ((i * 104729) % CONFIG.worldHeight);
    ctx.fillRect(gx, gy, 5, 3);
  }
  // Pond
  ctx.fillStyle = '#3fa7c9';
  ctx.beginPath(); ctx.ellipse(1980, 420, 220, 130, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6ec6e0';
  ctx.beginPath(); ctx.ellipse(1960, 400, 150, 84, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(1980, 420, 180 + Math.sin(time * 0.7) * 6, 100, 0, 0.3, 2.4); ctx.stroke();
}

function drawNight(ctx, world, cam, player, time) {
  const light = daylight(world);
  if (light >= 0.98) return;
  const dark = 1 - light;
  ctx.fillStyle = `rgba(8, 12, 42, ${dark * 0.62})`;
  ctx.fillRect(cam.x, cam.y, cam.w, cam.h);
  // Campfire glow cuts through the dark.
  for (const b of world.buildings) {
    if (b.kind !== 'campfire') continue;
    const r = CONFIG.campfireLightRadius * (1 + Math.sin(time * 7 + b.x) * 0.04);
    const g = ctx.createRadialGradient(b.x, b.y, 10, b.x, b.y, r);
    g.addColorStop(0, 'rgba(255, 190, 80, 0.5)');
    g.addColorStop(1, 'rgba(255, 190, 80, 0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(b.x, b.y, r, 0, Math.PI * 2); ctx.fill();
  }
  // Moon and stars at night.
  if (isNight(world)) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 40; i++) {
      const sx = cam.x + ((i * 977) % cam.w);
      const sy = cam.y + ((i * 571) % (cam.h * 0.5));
      const tw = 0.5 + Math.sin(time * 2 + i) * 0.4;
      ctx.globalAlpha = Math.max(0.15, tw);
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#f5f0d8';
    ctx.beginPath(); ctx.arc(cam.x + cam.w - 140, cam.y + 90, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(8,12,42,0.55)';
    ctx.beginPath(); ctx.arc(cam.x + cam.w - 152, cam.y + 82, 22, 0, Math.PI * 2); ctx.fill();
  }
}

export function renderWorld(ctx, world, player, cam, time) {
  ctx.save();
  ctx.clearRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake * 14, (Math.random() - 0.5) * world.shake * 14);
  }
  ctx.translate(-cam.x, -cam.y);
  drawGround(ctx, cam, time);
  // Draw order: ground clutter, buildings, resources, wolves, player.
  for (const f of world.flowers) drawFlower(ctx, f);
  for (const b of world.buildings) drawBuilding(ctx, b, time);
  const sorted = [
    ...world.trees.map((e) => ({ y: e.y, draw: () => drawTree(ctx, e, time) })),
    ...world.rocks.map((e) => ({ y: e.y, draw: () => drawRock(ctx, e) })),
    ...world.bushes.map((e) => ({ y: e.y, draw: () => drawBush(ctx, e, time) })),
    ...world.wolves.map((e) => ({ y: e.y, draw: () => drawWolf(ctx, e, time) })),
    { y: player.y, draw: () => drawPlayer(ctx, player, time) },
  ].sort((a, b) => a.y - b.y);
  for (const s of sorted) s.draw();
  // Floating popups and particles
  ctx.font = 'bold 15px sans-serif';
  ctx.textAlign = 'center';
  for (const p of world.pickups) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.fillText(p.text, p.x, p.y);
  }
  ctx.globalAlpha = 1;
  for (const p of world.particles) {
    ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  drawNight(ctx, world, cam, player, time);
  ctx.restore();
}
