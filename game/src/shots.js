// Staged scenes for the screenshots: the same renderer and the same
// flight state the player sees, posed at four moments of a sortie so
// each screenshot shows the game at its best — chase view, cockpit,
// low pass, landing flare.
import { CONFIG } from './config.js';
import { SCREEN_FLY, startMission } from './world.js';

function pose(world, patch) {
  Object.assign(world.flight, patch);
  world.screen = SCREEN_FLY;
}

// Rings already flown through are marked passed so they do not render
// in front of the aeroplane in a staged scene.
function markPassed(world, n) {
  world.rings.forEach((r, i) => {
    r.passed = i < n;
  });
}

export function stageShot(name, world) {
  startMission(world, 0);
  const f = world.flight;
  if (name === '1-cover') {
    world.camera = 'chase';
    world.ringsPassed = 2;
    markPassed(world, 2);
    world.score = 240;
    world.time = 74;
    pose(world, { dist: 8.2, lateral: 0.4, alt: 2150, speed: 122, heading: 90, pitch: 2, roll: -6, throttle: 0.72, flaps: 0, fuel: 88, vs: 180 });
    world.message = 'Ring 3/8 — +100 pts';
    world.messageAt = world.time;
    return { screen: SCREEN_FLY, best: world.best };
  }
  if (name === '2-cockpit') {
    world.camera = 'cockpit';
    world.ringsPassed = 4;
    markPassed(world, 4);
    world.score = 480;
    world.time = 142;
    // Put the next ring dead ahead so the windscreen frames it.
    world.rings[4].dist = 12.6;
    world.rings[4].x = 0.2;
    world.rings[4].alt = 1950;
    pose(world, { dist: 11.4, lateral: 0.1, alt: 1930, speed: 118, heading: 90, pitch: 1, roll: 3, throttle: 0.68, flaps: 0, fuel: 76, vs: 60 });
    return { screen: SCREEN_FLY, best: world.best };
  }
  if (name === '3-lowpass') {
    world.camera = 'chase';
    world.ringsPassed = 6;
    markPassed(world, 6);
    world.score = 760;
    world.time = 218;
    pose(world, { dist: 36.5, lateral: -1.2, alt: 1500, speed: 141, heading: 88, pitch: -3, roll: 10, throttle: 0.8, flaps: 0, fuel: 58, vs: -320 });
    world.message = 'Low over the town — watch the roofs';
    world.messageAt = world.time;
    return { screen: SCREEN_FLY, best: world.best };
  }
  // 4-landing: on final for runway 09, flaps full, strip filling the view.
  world.camera = 'chase';
  world.ringsPassed = 8;
  markPassed(world, 8);
  world.score = 940;
  world.time = 296;
  pose(world, { dist: 53.2, lateral: 0.2, alt: 1560, speed: 78, heading: 90, pitch: -2, roll: 0, throttle: 0.32, flaps: 2, fuel: 31, vs: -240 });
  world.message = 'Final — runway 09 in sight, flaps full';
  world.messageAt = world.time;
  return { screen: SCREEN_FLY, best: world.best };
}

export const SHOT_NAMES = ['1-cover', '2-cockpit', '3-lowpass', '4-landing'];
