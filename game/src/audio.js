// Ember Isle — audio: every sound is synthesized live with WebAudio.
// No audio files, no network: a few oscillators and noise bursts, mixed quietly.
export function createSounds() {
  let ctx = null;
  let muted = false;
  let nightDrone = null;

  function audio() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = audio();
    if (!c) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    gain.gain.setValueAtTime(vol || 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const c = audio();
    if (!c) return;
    const t = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1200;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol || 0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t);
  }

  const sounds = {
    unlock() { audio(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    chop() { noise(0.09, 0.2, 900); tone(140, 0.08, 'triangle', 0.1, 70); },
    chip() { tone(420, 0.06, 'square', 0.06, 220); noise(0.05, 0.1, 2400); },
    pick() { tone(660, 0.09, 'sine', 0.1, 990); },
    swing() { noise(0.12, 0.08, 2400); },
    hit() { noise(0.1, 0.18, 700); tone(180, 0.1, 'sawtooth', 0.08, 90); },
    slay() { tone(520, 0.16, 'sine', 0.1, 780); tone(780, 0.2, 'sine', 0.08, 1040); },
    hurt() { tone(220, 0.22, 'sawtooth', 0.14, 110); noise(0.15, 0.12, 600); },
    eat() { tone(500, 0.07, 'sine', 0.1, 700); tone(700, 0.09, 'sine', 0.09, 900); },
    craft() { tone(330, 0.1, 'triangle', 0.12, 440); tone(440, 0.12, 'triangle', 0.1, 660); },
    build() { tone(196, 0.12, 'triangle', 0.12); tone(294, 0.14, 'triangle', 0.1, 392); },
    dawn() { tone(392, 0.3, 'sine', 0.09, 523); tone(523, 0.4, 'sine', 0.08, 659); },
    dusk() { tone(330, 0.35, 'sine', 0.09, 220); tone(220, 0.4, 'sine', 0.08, 165); },
    growl() { tone(90, 0.5, 'sawtooth', 0.1, 60); noise(0.4, 0.06, 300); },
    gameover() { tone(392, 0.3, 'triangle', 0.12, 370); tone(370, 0.3, 'triangle', 0.12, 330); tone(330, 0.6, 'triangle', 0.12, 220); },
    // A soft wind bed that fades in at night; stopped at dawn.
    startNightDrone() {
      if (muted) return;
      const c = audio();
      if (!c || nightDrone) return;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.value = 55;
      gain.gain.value = 0.0;
      gain.gain.linearRampToValueAtTime(0.035, c.currentTime + 2);
      osc.connect(gain).connect(c.destination);
      osc.start();
      nightDrone = { osc, gain };
    },
    stopNightDrone() {
      if (!nightDrone || !ctx) return;
      const d = nightDrone;
      nightDrone = null;
      try {
        d.gain.gain.linearRampToValueAtTime(0.0, ctx.currentTime + 0.8);
        d.osc.stop(ctx.currentTime + 1);
      } catch { /* already stopped */ }
    },
  };
  return sounds;
}
