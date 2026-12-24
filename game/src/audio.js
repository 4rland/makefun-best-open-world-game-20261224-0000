// All sound is synthesised here with WebAudio: wind, the buggy's engine, chimes for shards
// and a low bell chord when a beacon catches. No audio files, no requests.

export function createAudio() {
  let ctx = null;
  let master = null;
  let engine = null;
  let engineGain = null;
  let wind = null;
  let windGain = null;
  let started = false;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.32;
    master.connect(ctx.destination);

    // Wind: filtered noise, slow swell.
    const noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 380;
    filter.Q.value = 0.6;
    windGain = ctx.createGain();
    windGain.gain.value = 0.12;
    noise.connect(filter).connect(windGain).connect(master);
    noise.start();
    wind = filter;

    // Engine: two detuned saws through a low-pass.
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 520;
    const oscA = ctx.createOscillator();
    oscA.type = 'sawtooth';
    oscA.frequency.value = 58;
    const oscB = ctx.createOscillator();
    oscB.type = 'square';
    oscB.frequency.value = 44;
    oscA.connect(lp);
    oscB.connect(lp);
    lp.connect(engineGain).connect(master);
    oscA.start();
    oscB.start();
    engine = { oscA, oscB, lp };
    started = true;
    return ctx;
  }

  function blip(kind) {
    const c = ensure();
    if (!c) return;
    if (c.state === 'suspended') c.resume();
    const t = c.currentTime;
    if (kind === 'pickup') {
      for (const [f, d] of [[784, 0], [1046, 0.09], [1318, 0.18]]) {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t + d);
        g.gain.exponentialRampToValueAtTime(0.25, t + d + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.5);
        o.connect(g).connect(master);
        o.start(t + d);
        o.stop(t + d + 0.55);
      }
    } else if (kind === 'beacon') {
      for (const f of [130.8, 196, 261.6, 392]) {
        const o = c.createOscillator();
        const g = c.createGain();
        o.type = f < 200 ? 'triangle' : 'sine';
        o.frequency.value = f;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.2, t + 0.06);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
        o.connect(g).connect(master);
        o.start(t);
        o.stop(t + 2.5);
      }
    } else if (kind === 'drive' || kind === 'leave') {
      const o = c.createOscillator();
      const g = c.createGain();
      o.type = 'square';
      o.frequency.setValueAtTime(kind === 'drive' ? 180 : 120, t);
      o.frequency.exponentialRampToValueAtTime(kind === 'drive' ? 90 : 60, t + 0.16);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g).connect(master);
      o.start(t);
      o.stop(t + 0.22);
    }
  }

  function setEngine(speed, driving) {
    if (!started || !engine) return;
    const c = ctx;
    const t = c.currentTime;
    const norm = Math.min(1, Math.abs(speed) / 520);
    const level = driving ? 0.05 + norm * 0.14 : 0;
    engineGain.gain.setTargetAtTime(level, t, 0.12);
    engine.oscA.frequency.setTargetAtTime(52 + norm * 88, t, 0.15);
    engine.oscB.frequency.setTargetAtTime(40 + norm * 62, t, 0.15);
    engine.lp.frequency.setTargetAtTime(360 + norm * 480, t, 0.2);
    if (wind) wind.frequency.setTargetAtTime(320 + norm * 240, t, 0.4);
  }

  return {
    blip,
    setEngine,
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume();
    },
  };
}
