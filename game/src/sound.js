// Tiny WebAudio synth: no files, no network. A gobble is a fast falling
// square-wave warble, a jump is a rising blip, a pickup is two bright notes,
// a hit is a low thud, and escaping is a little fanfare. Created lazily on the
// first user gesture, so browsers allow it; muted state lives on the object.

export function createSound() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioCtx();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    unlock() {
      ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    jump() {
      tone(280, 0.16, 'sine', 0.16, 0, 620);
    },
    pickup() {
      tone(880, 0.09, 'triangle', 0.16);
      tone(1320, 0.12, 'triangle', 0.14, 0.07);
    },
    feather() {
      tone(660, 0.1, 'triangle', 0.16);
      tone(990, 0.1, 'triangle', 0.16, 0.08);
      tone(1480, 0.16, 'triangle', 0.16, 0.16);
    },
    hit() {
      tone(140, 0.28, 'sawtooth', 0.22, 0, 55);
      tone(90, 0.22, 'square', 0.12, 0, 45);
    },
    gobble() {
      // Five quick falling clucks.
      for (let i = 0; i < 5; i += 1) tone(420 - i * 55, 0.07, 'square', 0.09, i * 0.07, 180);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.18, i * 0.13));
    },
    click() {
      tone(520, 0.06, 'sine', 0.1);
    },
  };
}
