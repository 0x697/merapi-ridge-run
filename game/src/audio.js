// All sound is synthesized with WebAudio — no audio files, no network.
// An engine drone that follows the throttle, a chime for rings, a thud
// for touchdown and a low rumble for a crash.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let windGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 62;
    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 420;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(lowpass).connect(engineGain).connect(ctx.destination);
    engineOsc.start();
    // Wind: filtered noise loop.
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const band = ctx.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = 480;
    band.Q.value = 0.6;
    windGain = ctx.createGain();
    windGain.gain.value = 0;
    noise.connect(band).connect(windGain).connect(ctx.destination);
    noise.start();
    return ctx;
  }

  function blip(freq, dur, type, vol, when = 0) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  return {
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume();
    },
    setMuted(m) {
      muted = m;
      if (engineGain) engineGain.gain.value = 0;
      if (windGain) windGain.gain.value = 0;
    },
    engine(throttle, speed, flying) {
      if (!ctx || muted) return;
      const target = flying ? 0.02 + throttle * 0.05 : 0;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.1);
      engineOsc.frequency.setTargetAtTime(52 + throttle * 58 + speed * 0.12, ctx.currentTime, 0.1);
      windGain.gain.setTargetAtTime(flying ? Math.min(0.05, speed * 0.00028) : 0, ctx.currentTime, 0.2);
    },
    ring() {
      blip(880, 0.35, 'sine', 0.16);
      blip(1318, 0.5, 'sine', 0.12, 0.09);
    },
    miss() {
      blip(220, 0.3, 'triangle', 0.1);
    },
    click() {
      blip(660, 0.07, 'square', 0.05);
    },
    stall() {
      blip(440, 0.18, 'square', 0.08);
      blip(440, 0.18, 'square', 0.08, 0.22);
    },
    landed(smooth) {
      blip(120, 0.25, 'sine', 0.25);
      if (smooth) {
        blip(523, 0.4, 'sine', 0.12, 0.1);
        blip(784, 0.6, 'sine', 0.12, 0.22);
      }
    },
    crash() {
      if (!ctx || muted) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(90, t);
      o.frequency.exponentialRampToValueAtTime(28, t + 0.7);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.3, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.85);
    },
  };
}
