// Ember Isle — ui: the HUD and the screens. Health and hunger bars, the day
// clock, the inventory strip and the build menu are all drawn here, in the same
// flat art as the world, so a screenshot reads as one game at a glance.
import { CONFIG, BUILD_MENU, formatCost, clamp } from './config.js';
import { clockLabel, isNight, daylight } from './world.js';

function bar(ctx, x, y, w, h, frac, fill, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#24303a';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w * clamp(frac, 0, 1), h);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 13px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x + 6, y + h / 2 + 4.5);
  if (text) {
    ctx.textAlign = 'right';
    ctx.fillText(text, x + w - 6, y + h / 2 + 4.5);
    ctx.textAlign = 'left';
  }
}

export function drawHUD(ctx, world, player, message, messageTimer) {
  // Top-left: health, hunger, day clock.
  ctx.textAlign = 'left';
  bar(ctx, 16, 14, 250, 22, player.health / CONFIG.playerMaxHealth, '#e5484d', '♥ Health', `${Math.ceil(player.health)}`);
  bar(ctx, 16, 42, 250, 22, player.hunger / CONFIG.playerMaxHunger, '#f59e0b', '🍖 Hunger', `${Math.ceil(player.hunger)}`);
  // Day/night dial
  const cx = 296, cy = 36, r = 22;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.arc(cx, cy, r + 3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = isNight(world) ? '#1b2340' : '#7ec8f0';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  const ang = world.timeOfDay * Math.PI * 2 - Math.PI / 2;
  ctx.fillStyle = isNight(world) ? '#f5f0d8' : '#ffd24a';
  ctx.beginPath();
  ctx.arc(cx + Math.cos(ang) * 13, cy + Math.sin(ang) * 13, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 14px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(clockLabel(world), 326, 32);
  ctx.font = '13px sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`Score ${player.gathered + player.built * 5 + player.wolvesSlain * 10}  ·  Wolves driven off ${player.wolvesSlain}`, 326, 52);

  // Objective line under the bars.
  ctx.font = '13px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  const objective = isNight(world)
    ? 'Night — stay near your campfire, drive the wolves off!'
    : (world.day === 1 && world.timeOfDay < 0.3)
      ? 'Gather wood, stone and berries — night is coming.'
      : 'Gather and build. Press 1 / 2 / 3 to build, E to eat.';
  ctx.fillText(objective, 16, 84);

  // Toast message
  if (message && messageTimer > 0) {
    ctx.globalAlpha = clamp(messageTimer, 0, 1);
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    const w = ctx.measureText(message).width + 28;
    ctx.fillRect((CONFIG.viewWidth - w) / 2, 96, w, 30);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(message, CONFIG.viewWidth / 2, 116);
    ctx.globalAlpha = 1;
  }

  // Bottom: inventory strip + build menu.
  const items = [
    { icon: '🪵', name: 'Wood', n: player.wood },
    { icon: '🪨', name: 'Stone', n: player.stone },
    { icon: '🫐', name: 'Berry', n: player.berry },
    { icon: '🪓', name: player.hasStoneAxe ? 'Stone axe' : 'Axe', n: player.hasStoneAxe ? '✓' : '' },
  ];
  const stripY = CONFIG.viewHeight - 58;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(16, stripY, 300, 42);
  ctx.font = '15px sans-serif';
  ctx.textAlign = 'left';
  items.forEach((it, i) => {
    const x = 28 + i * 74;
    ctx.fillStyle = '#fff';
    ctx.fillText(`${it.icon} ${it.n}`, x, stripY + 27);
  });
  // Build menu
  ctx.font = '12px sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  const menu = BUILD_MENU.map((b) => `[${b.key}] ${b.name} (${formatCost(b.cost)})`).join('   ');
  ctx.fillText(menu, 330, stripY + 18);
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText('WASD move · Click / Space gather & fight · P pause · M mute', 330, stripY + 36);

  // Low health / hunger warnings
  if (player.health <= 30) {
    ctx.fillStyle = `rgba(229,72,77,${0.12 + 0.08 * Math.sin(Date.now() / 180)})`;
    ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
    ctx.fillStyle = '#ff8a8a';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LOW HEALTH — eat a berry [E] or brew a poultice [Q]!', CONFIG.viewWidth / 2, 150);
  } else if (player.hunger <= 20) {
    ctx.fillStyle = '#ffb84d';
    ctx.font = 'bold 16px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Hungry — eat a berry [E]!', CONFIG.viewWidth / 2, 150);
  }
  // Night warning banner
  if (isNight(world) && daylight(world) < 0.45 && world.wolves.length > 0) {
    ctx.fillStyle = '#ff6b6b';
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🌙 ${world.wolves.length} shadow ${world.wolves.length === 1 ? 'wolf' : 'wolves'} prowling — keep the fire between you and them`, CONFIG.viewWidth / 2, 130);
  }
}

export function drawStartScreen(ctx, world, player) {
  ctx.fillStyle = 'rgba(6, 20, 16, 0.72)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd24a';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('Ember Isle', CONFIG.viewWidth / 2, 170);
  ctx.fillStyle = '#fff';
  ctx.font = 'italic 22px Georgia, serif';
  ctx.fillText('a castaway survival game', CONFIG.viewWidth / 2, 208);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#d9f2d9';
  const lines = [
    'You washed ashore with nothing but an old axe. Gather wood, stone and berries by day.',
    'Build a campfire, raise spike fences and craft a stone axe — then survive the night,',
    'when shadow wolves hunt beyond the firelight. Eat to stay alive. How many dawns can you see?',
    '',
    'WASD / arrows — move      Click / Space — gather & fight      E — eat a berry',
    '1 — campfire (5 wood)      2 — spike fence (3 wood)      3 — workbench (4 wood + 2 stone)',
    '4 — stone axe, near a workbench      Q — poultice (3 berries)      P — pause      M — mute',
  ];
  lines.forEach((line, i) => ctx.fillText(line, CONFIG.viewWidth / 2, 258 + i * 26));
  ctx.fillStyle = '#ffd24a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('▶  Click or press Enter to begin', CONFIG.viewWidth / 2, 480);
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.font = '13px sans-serif';
  ctx.fillText('An original game — all art drawn in code, all sound synthesized live. No downloads, no network.', CONFIG.viewWidth / 2, 520);
}

export function drawPausedScreen(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Paused', CONFIG.viewWidth / 2, 330);
  ctx.font = '17px sans-serif';
  ctx.fillText('Press P or click to keep surviving', CONFIG.viewWidth / 2, 368);
}

export function drawGameOverScreen(ctx, world, player) {
  ctx.fillStyle = 'rgba(20, 4, 4, 0.78)';
  ctx.fillRect(0, 0, CONFIG.viewWidth, CONFIG.viewHeight);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6b6b';
  ctx.font = 'bold 54px Georgia, serif';
  ctx.fillText('The island claims you…', CONFIG.viewWidth / 2, 240);
  ctx.fillStyle = '#fff';
  ctx.font = '20px sans-serif';
  ctx.fillText(`You survived ${world.day - 1} ${world.day - 1 === 1 ? 'night' : 'nights'} on Ember Isle.`, CONFIG.viewWidth / 2, 292);
  ctx.font = '16px sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`Gathered ${player.gathered} resources · Built ${player.built} things · Drove off ${player.wolvesSlain} wolves`, CONFIG.viewWidth / 2, 326);
  ctx.fillStyle = '#ffd24a';
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('Press R or click to wash ashore again', CONFIG.viewWidth / 2, 400);
}
