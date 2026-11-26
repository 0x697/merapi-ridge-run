// The route over East Java: one valley, flown west to east at dawn.
// Distance runs 0..routeLength. The landmarks are placed by distance so
// the pilot always knows where she is: Merapi's cone, the rice terraces,
// the Progo river, the coastal town, then the sea and the dirt airstrip
// tucked against the foothills.
import { CONFIG } from './config.js';
import { createRandom, makeHills } from './random.js';

const LANDMARKS = [
  { at: 2, name: 'MERAPI AIRSTRIP', sub: 'departure · elev 1,480 ft' },
  { at: CONFIG.landmarks.merapi, name: 'MT MERAPI', sub: '2,930 m · active cone' },
  { at: CONFIG.landmarks.terracesStart, name: 'RICE TERRACES', sub: 'Selo valley paddies' },
  { at: CONFIG.landmarks.riverAt, name: 'KALI PROGO', sub: 'river crossing' },
  { at: CONFIG.landmarks.townStart, name: 'COASTAL TOWN', sub: 'fishing boats · elev 40 ft' },
  { at: CONFIG.landmarks.coastAt, name: 'JAVA SEA', sub: 'coastline' },
  { at: CONFIG.airstripAt, name: 'MERAPI AIRSTRIP', sub: 'dirt runway 09 · land here' },
];

export function createTerrain(seed) {
  const rnd = createRandom(seed ^ 0x9e3779b9);
  const hills = makeHills(seed, 3);
  // Terrace rows: fixed lateral bands so the paddies read as stripes.
  const terraceRows = [];
  for (let i = 0; i < 26; i += 1) terraceRows.push(rnd());
  // Town houses: fixed positions along the route.
  const houses = [];
  for (let i = 0; i < 46; i += 1) {
    houses.push({ at: 33 + rnd() * 11, x: (rnd() - 0.5) * 26, w: 0.5 + rnd() * 0.9, h: 0.5 + rnd() * 0.8, hue: rnd() });
  }
  // Clouds: slow drifters above the ridge.
  const clouds = [];
  for (let i = 0; i < 9; i += 1) {
    clouds.push({ x: rnd() * 2 - 1, y: 40 + rnd() * 150, s: 60 + rnd() * 130, v: 2 + rnd() * 4 });
  }

  // Ground elevation in feet under a point on the route. The valley floor
  // sits near 1,400 ft, Merapi's shoulder rises toward the cone, and the
  // land falls away to sea level past the town.
  function groundHeight(dist, lateral) {
    let h = 1400 + hills(dist * 0.9) * 0.45;
    // Merapi's cone rises off the route, not on it: the centreline threads
    // the valley, and the slope only bites when the pilot drifts wide.
    const cone = Math.max(0, 1 - Math.abs(dist - CONFIG.landmarks.merapi) / 7);
    const offRoute = Math.max(0, Math.min(1, (Math.abs(lateral) - 2) / 6));
    h += cone * cone * 3600 * offRoute;
    const fall = Math.max(0, (dist - 40) / 14);
    h = h * (1 - fall) + 60 * fall;
    // The airstrip is graded flat.
    if (dist >= CONFIG.airstripAt - 1 && Math.abs(lateral) < 4) h = 1480;
    return Math.max(40, h);
  }

  function nearestLandmark(dist) {
    let best = LANDMARKS[0];
    let bestD = Infinity;
    for (const lm of LANDMARKS) {
      const d = Math.abs(lm.at - dist);
      if (d < bestD) { bestD = d; best = lm; }
    }
    return { ...best, away: bestD };
  }

  return { groundHeight, nearestLandmark, terraceRows, houses, clouds, landmarks: LANDMARKS };
}
