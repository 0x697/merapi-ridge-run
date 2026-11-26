// Merapi Ridge Run — tuning constants. One place for every number the
// flight model, the missions and the renderer agree on, so a tweak here
// moves the whole game at once.
export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 720,
  // Flight envelope
  maxSpeed: 165, // knots at full throttle, clean
  cruiseSpeed: 118,
  stallSpeedClean: 62,
  stallSpeedFlaps: 48,
  climbRate: 950, // feet per minute at full power, best climb
  sinkRate: 420, // feet per minute gliding at idle
  turnRate: 14, // degrees per second at full bank
  maxBank: 32, // degrees
  maxPitch: 16, // degrees
  // Fuel: percent per second at full throttle
  fuelBurn: 0.55,
  fuelStart: 100,
  // Route: one sortie is 60 distance units long (~6 minutes at cruise)
  routeLength: 60,
  airstripAt: 54, // distance where the dirt runway begins
  runwayHalfWidth: 1.6, // lateral units either side of centreline
  // Rings
  ringScore: 100,
  ringTimeBonus: 12, // seconds added per ring on timed sorties
  landingBonus: 500,
  smoothLandingBonus: 250,
  // Wind
  windBase: 9, // knots
  windGust: 14,
  gustPeriod: 7, // seconds between gusts
  // Camera
  horizonRest: 330, // screen y of the horizon in level flight
  // Landmarks along the route (distance units)
  landmarks: {
    merapi: 9,
    terracesStart: 16,
    riverAt: 24,
    townStart: 33,
    coastAt: 45,
  },
};

export const MISSIONS = [
  {
    id: 'ridge-run',
    name: 'RIDGE RUN',
    blurb: 'Thread 8 rings over the volcano, then put her down on the dirt strip.',
    rings: 8,
    timeLimit: 0, // no clock, fly clean
    fuel: 100,
  },
  {
    id: 'courier-dash',
    name: 'COURIER DASH',
    blurb: 'Mail run against the clock. Every ring buys 12 seconds. Land before the fuel light.',
    rings: 10,
    timeLimit: 300,
    fuel: 100,
  },
  {
    id: 'dawn-patrol',
    name: 'DAWN PATROL',
    blurb: 'Easy morning: 5 rings, half a tank, no clock. Perfect for learning the strip.',
    rings: 5,
    timeLimit: 0,
    fuel: 60,
  },
];

export const BEST_KEY = 'merapi-ridge-run-best';
