// A tiny seeded generator so the route, the gusts and the screenshot
// scenes are the same every run for the same seed, while a fresh game
// still feels different. Mulberry32: small, fast, good enough for terrain.
export function createRandom(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth 1-D noise from a seed: a few sines with seeded phases, so the
// hills roll instead of jittering.
export function makeHills(seed, count) {
  const rnd = createRandom(seed);
  const waves = [];
  for (let i = 0; i < count; i += 1) {
    waves.push({ freq: 0.05 + rnd() * 0.22, amp: 30 + rnd() * 90, phase: rnd() * Math.PI * 2 });
  }
  return function hillsAt(x) {
    let y = 0;
    for (const w of waves) y += Math.sin(x * w.freq + w.phase) * w.amp;
    return y;
  };
}
