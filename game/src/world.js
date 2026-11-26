// The sortie: mission setup, rings, scoring and the landing verdict.
// The world owns the flight state plus the mission; the renderer and the
// HUD only read it.
import { CONFIG, MISSIONS } from './config.js';
import { createFlight, stepFlight } from './physics.js';
import { createTerrain } from './terrain.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_FLY = 'fly';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_LANDED = 'landed';
export const SCREEN_CRASHED = 'crashed';
export const SCREEN_HOWTO = 'howto';

export function createWorld(seed) {
  const terrain = createTerrain(seed);
  const rnd = createRandom(seed ^ 0x51ab);
  return {
    seed,
    terrain,
    flight: createFlight(),
    screen: SCREEN_TITLE,
    camera: 'chase', // 'chase' | 'cockpit'
    mission: MISSIONS[0],
    missionIndex: 0,
    rings: [],
    ringsPassed: 0,
    score: 0,
    time: 0,
    timeLeft: 0,
    message: '',
    messageAt: 0,
    best: 0,
    muted: false,
    lookX: 0, // mouse-look offset, -1..1
    lookY: 0,
    landing: null, // {smooth, bonus} on a good landing
    crashReason: '',
    events: [],
    _rnd: rnd,
  };
}

export function startMission(world, index) {
  const mission = MISSIONS[index % MISSIONS.length];
  world.mission = mission;
  world.missionIndex = index % MISSIONS.length;
  world.flight = createFlight();
  world.flight.fuel = mission.fuel;
  world.screen = SCREEN_FLY;
  world.score = 0;
  world.time = 0;
  world.timeLeft = mission.timeLimit;
  world.ringsPassed = 0;
  world.landing = null;
  world.crashReason = '';
  world.events = [];
  // Rings strung along the route before the strip, alternating sides so
  // the pilot has to fly the aeroplane, not just hold the stick still.
  const rings = [];
  const span = CONFIG.airstripAt - 6;
  for (let i = 0; i < mission.rings; i += 1) {
    const at = 4 + (span * (i + 1)) / (mission.rings + 1);
    rings.push({
      dist: at,
      x: (i % 2 === 0 ? -1 : 1) * (1.2 + (i % 3) * 0.9),
      alt: 1750 + Math.sin(i * 1.7) * 320,
      passed: false,
      missed: false,
    });
  }
  world.rings = rings;
  setMessage(world, `${mission.name} — ${mission.rings} rings, then land on runway 09.`);
}

export function setMessage(world, text) {
  world.message = text;
  world.messageAt = world.time;
}

function ringCheck(world) {
  const f = world.flight;
  for (const ring of world.rings) {
    if (ring.passed || ring.missed || f.dist < ring.dist) continue;
    const dx = Math.abs(f.lateral - ring.x);
    const dy = Math.abs(f.alt - ring.alt);
    if (dx < 2.2 && dy < 260) {
      ring.passed = true;
      world.ringsPassed += 1;
      world.score += CONFIG.ringScore;
      if (world.mission.timeLimit > 0) world.timeLeft += CONFIG.ringTimeBonus;
      world.events.push({ type: 'ring' });
      setMessage(world, `Ring ${world.ringsPassed}/${world.rings.length} — +${CONFIG.ringScore} pts`);
    } else {
      ring.missed = true;
      world.events.push({ type: 'miss' });
      setMessage(world, `Ring missed — line up earlier next time.`);
    }
  }
}

function landingCheck(world, ground) {
  const f = world.flight;
  const onStrip = f.dist >= CONFIG.airstripAt - 0.5 && Math.abs(f.lateral) <= CONFIG.runwayHalfWidth;
  if (!onStrip) return false;
  const gentle = f.vs > -480;
  const slow = f.speed < 105;
  if (f.alt <= ground + 6 && gentle && slow) {
    const smooth = f.vs > -260 && f.speed < 85;
    const bonus = CONFIG.landingBonus + (smooth ? CONFIG.smoothLandingBonus : 0);
    world.score += bonus;
    world.landing = { smooth, bonus };
    world.screen = SCREEN_LANDED;
    world.events.push({ type: 'landed', smooth });
    return true;
  }
  return false;
}

// Advance the world one frame. Returns nothing; sounds and messages are
// queued on world.events for the loop to play.
export function stepWorld(world, input, dt) {
  if (world.screen !== SCREEN_FLY) return;
  world.time += dt;
  if (world.mission.timeLimit > 0) {
    world.timeLeft -= dt;
    if (world.timeLeft <= 0) {
      world.timeLeft = 0;
      world.crashReason = 'Out of time — the mail went by road.';
      world.screen = SCREEN_CRASHED;
      world.events.push({ type: 'crash' });
      return;
    }
  }
  const f = world.flight;
  const flightEvents = stepFlight(f, input, dt, world.time);
  world.events.push(...flightEvents);
  ringCheck(world);
  const ground = world.terrain.groundHeight(f.dist, f.lateral);
  // Touching the ground: a good landing only on the strip, slow and gentle.
  if (f.alt <= ground + 4) {
    if (landingCheck(world, ground)) return;
    world.crashReason =
      f.dist >= CONFIG.airstripAt - 0.5 && Math.abs(f.lateral) <= CONFIG.runwayHalfWidth
        ? 'Too fast / too hard on the strip — the gear folded.'
        : f.alt <= 60
          ? 'Ditched in the sea.'
          : 'Terrain strike — the ridge wins this one.';
    world.screen = SCREEN_CRASHED;
    world.events.push({ type: 'crash' });
    return;
  }
  // Fuel out over the hills: a dead-stick glide that ends where it ends.
  if (f.fuel <= 0 && f.alt <= ground + 120 && f.vs < -300) {
    world.crashReason = 'Fuel starvation — forced landing in the paddies.';
    world.screen = SCREEN_CRASHED;
    world.events.push({ type: 'crash' });
  }
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}
