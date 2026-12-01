// Ember Isle — main: the game loop, input, camera and state machine.
// States: 'start' (title), 'play', 'paused', 'over'. The loop runs on
// requestAnimationFrame; the world ticks on a fixed clock so a day always lasts
// CONFIG.dayLengthSec seconds of play.
import { CONFIG } from './config.js';
import {
  createWorld, advanceClock, updateBushes, updatePickupsAndParticles,
  isNight, clockLabel,
} from './world.js';
import {
  createPlayer, movePlayer, swingAxe, eatBerry, brewPoultice, tryBuild,
  craftStoneAxe, spawnNightWolves, updateWolves, updateHunger, isDead,
} from './entities.js';
import { renderWorld } from './render.js';
import { drawHUD, drawStartScreen, drawPausedScreen, drawGameOverScreen } from './ui.js';
import { createSounds } from './audio.js';
import { applyShot } from './shots.js';

export function startGame(canvas) {
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seed = parseInt(params.get('seed') || String(CONFIG.seed), 10) || CONFIG.seed;
  const sounds = createSounds();

  let world = createWorld(seed);
  let player = createPlayer();
  let state = 'start';
  let message = '';
  let messageTimer = 0;
  let nightSpawned = false;
  let wasNight = false;
  let last = performance.now();
  let time = 0;

  const keys = {};
  const mouse = { x: 0, y: 0, down: false };
  const cam = { x: 0, y: 0, w: CONFIG.viewWidth, h: CONFIG.viewHeight };

  function showMessage(text, secs) {
    message = text;
    messageTimer = secs || 2.6;
  }

  function resetGame() {
    world = createWorld(seed + world.day * 7 + Math.floor(Math.random() * 1000));
    player = createPlayer();
    state = 'play';
    nightSpawned = false;
    wasNight = false;
    showMessage('A new dawn on Ember Isle — gather before dark!', 3);
  }

  function updateCamera() {
    cam.x = Math.max(0, Math.min(CONFIG.worldWidth - cam.w, player.x - cam.w / 2));
    cam.y = Math.max(0, Math.min(CONFIG.worldHeight - cam.h, player.y - cam.h / 2));
  }

  function doSwing() {
    if (state !== 'play') return;
    swingAxe(world, player, sounds);
  }

  function onKeyDown(e) {
    const k = e.key.toLowerCase();
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    keys[k] = true;
    if (k === 'enter' && state === 'start') { state = 'play'; sounds.unlock(); showMessage('Gather wood, stone and berries — night is coming.', 3); }
    else if (k === 'r' && state === 'over') resetGame();
    else if (k === 'p' && (state === 'play' || state === 'paused')) {
      state = state === 'play' ? 'paused' : 'play';
    } else if (k === 'm') {
      const muted = sounds.toggleMute();
      showMessage(muted ? 'Sound off.' : 'Sound on.', 1.2);
    } else if (state === 'play') {
      if (k === ' ') doSwing();
      else if (k === 'e') { if (!eatBerry(world, player, sounds)) showMessage('No berries — pick them from bushes.', 1.6); }
      else if (k === 'q') { if (!brewPoultice(world, player, sounds)) showMessage('Need 3 berries for a poultice.', 1.6); }
      else if (k === '1') showMessage(tryBuild(world, player, 'campfire', sounds) || '', 2.2);
      else if (k === '2') showMessage(tryBuild(world, player, 'fence', sounds) || '', 2.2);
      else if (k === '3') showMessage(tryBuild(world, player, 'workbench', sounds) || '', 2.2);
      else if (k === '4') showMessage(craftStoneAxe(world, player, sounds) || '', 2.2);
    }
  }

  function onKeyUp(e) { keys[e.key.toLowerCase()] = false; }

  function canvasPos(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (canvas.width / rect.width),
      y: (e.clientY - rect.top) * (canvas.height / rect.height),
    };
  }

  function onMouseDown(e) {
    sounds.unlock();
    if (state === 'start') { state = 'play'; showMessage('Gather wood, stone and berries — night is coming.', 3); return; }
    if (state === 'over') { resetGame(); return; }
    if (state === 'paused') { state = 'play'; return; }
    const p = canvasPos(e);
    mouse.x = p.x; mouse.y = p.y; mouse.down = true;
    doSwing();
  }

  canvas.addEventListener('mousedown', onMouseDown);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', () => { for (const k of Object.keys(keys)) keys[k] = false; });

  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    time += dt;
    if (state === 'play') {
      movePlayer(player, keys, dt);
      updateHunger(world, player, dt);
      updateBushes(world, dt);
      updatePickupsAndParticles(world, dt);
      const dawned = advanceClock(world, dt);
      const night = isNight(world);
      if (dawned) {
        nightSpawned = false;
        sounds.dawn();
        sounds.stopNightDrone();
        showMessage(`Dawn of day ${world.day} — you survived the night!`, 3);
      } else if (night && !wasNight) {
        const n = spawnNightWolves(world, player);
        nightSpawned = true;
        sounds.dusk();
        sounds.growl();
        sounds.startNightDrone();
        showMessage(`Night falls — ${n} shadow wolves are hunting!`, 3.5);
      }
      wasNight = night;
      if (night) updateWolves(world, player, dt, sounds);
      messageTimer = Math.max(0, messageTimer - dt);
      if (isDead(player)) {
        state = 'over';
        sounds.stopNightDrone();
        sounds.gameover();
      }
    }
    updateCamera();
    renderWorld(ctx, world, player, cam, time);
    if (state === 'start') drawStartScreen(ctx, world, player);
    else if (state === 'paused') { drawHUD(ctx, world, player, message, messageTimer); drawPausedScreen(ctx); }
    else if (state === 'over') drawGameOverScreen(ctx, world, player);
    else drawHUD(ctx, world, player, message, messageTimer);
    requestAnimationFrame(tick);
  }

  // Screenshot scenes (?shot=start|day|build|night) set up a fixed, lively
  // moment so the cover shows the whole game at a glance.
  const shot = params.get('shot');
  if (shot) {
    state = applyShot(shot, world, player, sounds);
    wasNight = isNight(world);
    if (wasNight) sounds.startNightDrone();
  }

  updateCamera();
  requestAnimationFrame(tick);

  // Debug handle for play-testing: state reads and scripted input.
  window.GAME = {
    get state() { return state; },
    get world() { return world; },
    get player() { return player; },
    get timeOfDay() { return world.timeOfDay; },
    keys, mouse,
    press(key) { onKeyDown({ key, preventDefault() {} }); },
    release(key) { onKeyUp({ key }); },
    clickAt(x, y) { onMouseDown({ clientX: x, clientY: y }); },
    start() { state = 'play'; },
    reset: resetGame,
  };
  return window.GAME;
}
