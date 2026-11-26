// Merapi Ridge Run — game loop and screens. Keyboard flies, the mouse
// works the menus, C swaps cameras, P pauses. A ?shot= name poses one
// of the four screenshot scenes instead of starting the loop.
import { BEST_KEY } from './config.js';
import { createWorld, startMission, stepWorld, SCREEN_TITLE, SCREEN_FLY, SCREEN_PAUSE, SCREEN_LANDED, SCREEN_CRASHED, SCREEN_HOWTO, setMessage } from './world.js';
import { createRenderer } from './render.js';
import { drawHud, drawTitle, drawHowto, drawPause, drawLanded, drawCrashed } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(seed);
const renderer = createRenderer(canvas);
const audio = createAudio();
const input = createInput(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}
function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Private windows: the best score lasts this visit only.
  }
}
world.best = readBest();

function announce(message) {
  status.textContent = message;
}

let buttons = [];
let selectedMission = 0;
let prevKeys = new Set();

function pressed(code) {
  return input.isDown(code) && !prevKeys.has(code);
}
function snapshotKeys() {
  prevKeys = new Set(['KeyC', 'KeyP', 'KeyM', 'KeyR', 'Enter', 'Space', 'ArrowUp', 'ArrowDown'].filter((c) => input.isDown(c)));
}

function playEvents() {
  for (const e of world.events) {
    if (e.type === 'ring') audio.ring();
    else if (e.type === 'miss') audio.miss();
    else if (e.type === 'stall') audio.stall();
    else if (e.type === 'landed') audio.landed(e.smooth);
    else if (e.type === 'crash') audio.crash();
    else if (e.type === 'flaps') audio.click();
  }
  world.events = [];
}

function draw() {
  const ctx = renderer.ctx;
  const W = renderer.W;
  const H = renderer.H;
  ctx.clearRect(0, 0, W, H);
  if (world.screen === SCREEN_TITLE) {
    renderer.drawWorld({ ...world, screen: SCREEN_FLY, flight: { ...world.flight, dist: 6, alt: 2100, speed: 110, heading: 90, pitch: 0, roll: 0, throttle: 0.6, flaps: 0, fuel: 90, vs: 0 } });
    buttons = drawTitle(ctx, W, H, world, selectedMission);
  } else if (world.screen === SCREEN_HOWTO) {
    renderer.drawWorld(world);
    buttons = drawHowto(ctx, W, H);
  } else if (world.screen === SCREEN_FLY || world.screen === SCREEN_PAUSE) {
    renderer.drawWorld(world);
    drawHud(ctx, W, H, world);
    if (world.screen === SCREEN_PAUSE) buttons = drawPause(ctx, W, H, world);
    else buttons = [];
  } else if (world.screen === SCREEN_LANDED) {
    renderer.drawWorld(world);
    drawHud(ctx, W, H, world);
    buttons = drawLanded(ctx, W, H, world);
  } else if (world.screen === SCREEN_CRASHED) {
    renderer.drawWorld(world);
    drawHud(ctx, W, H, world);
    buttons = drawCrashed(ctx, W, H, world);
  }
}

function doAction(action) {
  audio.unlock();
  audio.click();
  if (!action) return;
  if (action.type === 'mission') {
    startMission(world, action.index);
    announce(`Flying ${world.mission.name}.`);
  } else if (action.type === 'howto') {
    world.screen = SCREEN_HOWTO;
  } else if (action.type === 'menu') {
    world.screen = SCREEN_TITLE;
    world.flight = { ...world.flight, dist: 6 };
  } else if (action.type === 'resume') {
    world.screen = SCREEN_FLY;
  } else if (action.type === 'restart') {
    startMission(world, world.missionIndex);
  }
}

canvas.addEventListener('click', (e) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((e.clientX - rect.left) / rect.width) * renderer.W;
  const y = ((e.clientY - rect.top) / rect.height) * renderer.H;
  for (const b of buttons) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
      doAction(b.action);
      return;
    }
  }
  audio.unlock();
});

function runShot(name) {
  const staged = stageShot(name, world);
  world.best = staged.best;
  let painted = 0;
  function paint() {
    draw();
    painted += 1;
    if (painted < 3) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let last = performance.now();
  let accumulator = 0;
  const MAX_FRAME = 0.25;
  function frame(now) {
    const dt = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    // Edge-triggered keys
    if (pressed('KeyC') && (world.screen === SCREEN_FLY || world.screen === SCREEN_PAUSE)) {
      world.camera = world.camera === 'chase' ? 'cockpit' : 'chase';
      setMessage(world, world.camera === 'chase' ? 'Chase camera' : 'Cockpit camera');
    }
    if (pressed('KeyM')) {
      world.muted = !world.muted;
      audio.setMuted(world.muted);
    }
    if (pressed('KeyP') && (world.screen === SCREEN_FLY || world.screen === SCREEN_PAUSE)) {
      world.screen = world.screen === SCREEN_FLY ? SCREEN_PAUSE : SCREEN_FLY;
      announce(world.screen === SCREEN_PAUSE ? 'Paused.' : 'Flying.');
    }
    if (pressed('KeyR') && [SCREEN_FLY, SCREEN_PAUSE, SCREEN_LANDED, SCREEN_CRASHED].includes(world.screen)) {
      startMission(world, world.missionIndex);
    }
    if (world.screen === SCREEN_TITLE) {
      if (pressed('ArrowUp')) selectedMission = (selectedMission + 2) % 4;
      if (pressed('ArrowDown')) selectedMission = (selectedMission + 1) % 4;
      if (pressed('Enter') || pressed('Space')) {
        if (selectedMission < 3) doAction({ type: 'mission', index: selectedMission });
        else doAction({ type: 'howto' });
      }
    }
    snapshotKeys();
    if (world.screen === SCREEN_FLY) {
      const st = input.state;
      st.flapsPressed = input.consumeFlaps();
      stepWorld(world, st, dt);
      audio.engine(world.flight.throttle, world.flight.speed, true);
      if (world.screen === SCREEN_LANDED) {
        if (world.score > world.best) {
          world.best = world.score;
          saveBest(world.best);
        }
        announce(`Landed. Score ${world.score}. Best ${world.best}.`);
      } else if (world.screen === SCREEN_CRASHED) {
        announce(`Crashed. ${world.crashReason} Score ${world.score}.`);
      }
      playEvents();
    } else {
      audio.engine(0, 0, false);
    }
    world.lookX = input.state.lookX;
    world.lookY = input.state.lookY;
    accumulator += dt;
    draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
