// The flight model: a light bush plane, forgiving at cruise and honest
// near the stall. Speed follows throttle with drag; pitch trades speed
// for altitude; bank turns the nose and the ground track with it. Wind
// gusts push the nose sideways and show on the HUD so the pilot can
// correct instead of wondering why the strip drifted.
import { CONFIG } from './config.js';

export function createFlight() {
  return {
    alt: 1850, // feet above sea level
    speed: 95, // knots
    heading: 90, // degrees, east along the route
    pitch: 0, // degrees, + nose up
    roll: 0, // degrees, + right wing down
    vs: 0, // feet per minute
    throttle: 0.55,
    flaps: 0, // 0 clean, 1 approach, 2 full
    fuel: 100,
    dist: 0, // distance units along the route
    lateral: 0, // units off the route centreline
    windDir: 250,
    windSpeed: CONFIG.windBase,
    gust: 0,
  };
}

// One simulation step. input: {pitchUp,pitchDown,rollLeft,rollRight,
// throttleUp,throttleDown,flaps,brake} as booleans. Returns events the
// game loop turns into sounds and messages.
export function stepFlight(f, input, dt, time) {
  const events = [];
  // Throttle
  if (input.throttleUp) f.throttle = Math.min(1, f.throttle + dt * 0.45);
  if (input.throttleDown) f.throttle = Math.max(0, f.throttle - dt * 0.45);
  // Flaps: one press cycles clean -> approach -> full -> clean
  if (input.flapsPressed) {
    f.flaps = (f.flaps + 1) % 3;
    events.push({ type: 'flaps', value: f.flaps });
  }
  // Pitch and bank ease toward the commanded attitude.
  const pitchTarget = (input.pitchUp ? CONFIG.maxPitch : 0) + (input.pitchDown ? -CONFIG.maxPitch * 0.8 : 0);
  const rollTarget = (input.rollRight ? CONFIG.maxBank : 0) + (input.rollLeft ? -CONFIG.maxBank : 0);
  f.pitch += (pitchTarget - f.pitch) * Math.min(1, dt * 2.2);
  f.roll += (rollTarget - f.roll) * Math.min(1, dt * 2.6);
  // Gusts: a slow sine swell, strongest mid-route over the ridge.
  const gustPhase = Math.sin((time / CONFIG.gustPeriod) * Math.PI * 2);
  f.gust = gustPhase * CONFIG.windGust * (0.5 + 0.5 * Math.sin(time * 0.11));
  f.windSpeed = CONFIG.windBase + Math.abs(f.gust) * 0.4;
  // Speed: throttle pulls it up, drag and flaps pull it down, climbing bleeds it.
  const stall = f.flaps === 0 ? CONFIG.stallSpeedClean : CONFIG.stallSpeedFlaps;
  const targetSpeed = 42 + f.throttle * (CONFIG.maxSpeed - 42) - f.flaps * 16 - Math.max(0, f.pitch) * 2.2;
  f.speed += (targetSpeed - f.speed) * Math.min(1, dt * 0.55);
  if (input.brake) f.speed = Math.max(0, f.speed - dt * 55);
  // Vertical speed from pitch and power; near the stall the nose drops.
  const stalling = f.speed < stall;
  let vsTarget = f.speed * Math.sin((f.pitch * Math.PI) / 180) * 60;
  vsTarget += (f.throttle - 0.45) * 320;
  if (stalling) vsTarget -= (stall - f.speed) * 26;
  f.vs += (vsTarget - f.vs) * Math.min(1, dt * 1.8);
  f.alt += (f.vs / 60) * dt;
  if (f.alt < 30) f.alt = 30;
  // Turn: bank swings the heading, and the track follows the nose.
  const turn = (f.roll / CONFIG.maxBank) * CONFIG.turnRate * (f.speed / CONFIG.cruiseSpeed);
  f.heading = (f.heading + turn * dt + 360) % 360;
  // Wind pushes the track sideways; gusts nudge the heading too.
  const headingRad = ((f.heading - 90) * Math.PI) / 180;
  const trackSpeed = f.speed * 0.014; // distance units per second at cruise
  f.dist += Math.cos(headingRad) * trackSpeed * dt;
  f.lateral += Math.sin(headingRad) * trackSpeed * dt * 3.2;
  f.lateral += (f.gust / CONFIG.windGust) * dt * 0.35;
  // Fuel
  f.fuel = Math.max(0, f.fuel - f.throttle * CONFIG.fuelBurn * dt);
  if (f.fuel <= 0 && f.throttle > 0.1) {
    f.throttle = 0.08;
    events.push({ type: 'fuel-empty' });
  }
  if (stalling && !f._stallWarned) {
    f._stallWarned = true;
    events.push({ type: 'stall' });
  } else if (!stalling) {
    f._stallWarned = false;
  }
  return events;
}
