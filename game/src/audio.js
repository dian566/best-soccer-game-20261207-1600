// Synthesised sounds, WebAudio only: no audio files, no network requests.
// A kick thump, a pass tick, the goal cheer, the whistle and the sudden-death
// alarm are all oscillators and filtered noise.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const ac = ensure();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function noise(dur, gain, low) {
    const ac = ensure();
    if (!ac || muted) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const g = ac.createGain();
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start();
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    play(event) {
      if (!event) return;
      if (event.type === 'kick') tone(140 + event.power * 120, 0.12, 'sine', 0.25, 60);
      if (event.type === 'steal') tone(220, 0.08, 'square', 0.12, 140);
      if (event.type === 'goal') {
        noise(0.9, 0.3, 1200);
        tone(523, 0.5, 'triangle', 0.18);
        tone(659, 0.5, 'triangle', 0.18);
        tone(784, 0.7, 'triangle', 0.2);
      }
      if (event.type === 'whistle') {
        tone(2100, 0.18, 'square', 0.1);
        setTimeout(() => tone(2100, 0.3, 'square', 0.1), 220);
      }
      if (event.type === 'sudden') {
        tone(880, 0.15, 'square', 0.15);
        setTimeout(() => tone(880, 0.15, 'square', 0.15), 180);
        setTimeout(() => tone(1174, 0.3, 'square', 0.15), 360);
      }
    },
  };
}
