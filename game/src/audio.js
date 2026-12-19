// All sound is synthesised with WebAudio: engine, chimes, thuds. No files.
export function createAudio() {
  let ctx = null, engineOsc = null, engineGain = null, muted = false;
  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth'; engineOsc.frequency.value = 55;
    const sub = ctx.createOscillator();
    sub.type = 'square'; sub.frequency.value = 28;
    const subGain = ctx.createGain(); subGain.gain.value = 0.5;
    engineOsc.connect(filter); sub.connect(subGain); subGain.connect(filter);
    filter.connect(engineGain); engineGain.connect(ctx.destination);
    engineOsc.start(); sub.start();
    return true;
  }
  function tone(freq, dur, type = 'sine', vol = 0.16, slideTo) {
    if (!ensure() || muted) return;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(); o.stop(ctx.currentTime + dur + 0.02);
  }
  function noise(dur, vol, freq) {
    if (!ensure() || muted) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = freq;
    const g = ctx.createGain(); g.gain.value = vol;
    src.connect(filter); filter.connect(g); g.connect(ctx.destination);
    src.start();
  }
  return {
    start: ensure,
    setEngine(throttle, speedKt) {
      if (!ctx || !engineOsc) return;
      const target = muted ? 0 : 0.015 + throttle * 0.075;
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.12);
      engineOsc.frequency.setTargetAtTime(52 + throttle * 88 + speedKt * 0.12, ctx.currentTime, 0.12);
    },
    ring() { tone(880, 0.35, 'sine', 0.18); setTimeout(() => tone(1318, 0.45, 'sine', 0.16), 90); },
    drop() { tone(720, 0.7, 'sine', 0.12, 240); },
    thud() { noise(0.28, 0.32, 240); tone(72, 0.3, 'sine', 0.24, 44); },
    crash() { noise(0.8, 0.5, 700); tone(58, 0.8, 'sawtooth', 0.2, 30); },
    success() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.16), i * 130)); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
  };
}
