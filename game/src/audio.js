// Sound, synthesized from nothing: a low ambient pad for the dark, filtered noise for the
// engine, a ping that answers a scan, and a chime when a discovery lands. No audio files,
// no network. The context wakes on the first user gesture, as browsers require; until
// then every call is a polite no-op.

export function createAudio() {
  let ctx = null;
  let master = null;
  let thrustGain = null;
  let thrustFilter = null;
  let muted = false;
  let lastWarning = 0;

  function unlock() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.55;
      master.connect(ctx.destination);

      // Ambient pad: two slow triangles breathing through a low-pass filter.
      const padGain = ctx.createGain();
      padGain.gain.value = 0.032;
      const padFilter = ctx.createBiquadFilter();
      padFilter.type = 'lowpass';
      padFilter.frequency.value = 420;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.07;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 170;
      lfo.connect(lfoGain);
      lfoGain.connect(padFilter.frequency);
      lfo.start();
      for (const freq of [110, 164.81, 220.5]) {
        const osc = ctx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.value = freq;
        osc.detune.value = (freq % 7) - 3;
        osc.connect(padFilter);
        osc.start();
      }
      padFilter.connect(padGain);
      padGain.connect(master);

      // Engine: looped noise through a band-pass, gain driven by the burn.
      const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = noise.getChannelData(0);
      let last = 0;
      for (let i = 0; i < data.length; i += 1) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.04 * white) / 1.04; // brown-ish rumble
        data[i] = last * 3.2;
      }
      const source = ctx.createBufferSource();
      source.buffer = noise;
      source.loop = true;
      thrustFilter = ctx.createBiquadFilter();
      thrustFilter.type = 'bandpass';
      thrustFilter.frequency.value = 420;
      thrustFilter.Q.value = 0.7;
      thrustGain = ctx.createGain();
      thrustGain.gain.value = 0;
      source.connect(thrustFilter);
      thrustFilter.connect(thrustGain);
      thrustGain.connect(master);
      source.start();
    } catch {
      ctx = null;
    }
  }

  function tone(freq, { type = 'sine', at = 0, dur = 0.4, gain = 0.16, slideTo = null } = {}) {
    if (!ctx) return;
    const start = ctx.currentTime + at;
    const osc = ctx.createOscillator();
    const env = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(gain, start + 0.02);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(env);
    env.connect(master);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  return {
    unlock,
    /** Engine loudness 0..1 (boost is the top of the range). */
    setThrust(level) {
      if (!ctx || !thrustGain) return;
      const t = ctx.currentTime;
      thrustGain.gain.setTargetAtTime(level * 0.34, t, 0.09);
      thrustFilter.frequency.setTargetAtTime(380 + level * 620, t, 0.12);
    },
    scanPing() {
      tone(880, { dur: 0.5, gain: 0.1, slideTo: 1318 });
      tone(1760, { at: 0.08, dur: 0.42, gain: 0.045, slideTo: 2637 });
    },
    discovery() {
      for (const [i, freq] of [659.25, 830.61, 987.77, 1318.5].entries()) {
        tone(freq, { at: i * 0.09, dur: 0.85, gain: 0.13 });
      }
    },
    beaconUnlocked() {
      for (const [i, freq] of [440, 659.25, 880, 1108.7].entries()) {
        tone(freq, { at: i * 0.13, dur: 1.3, gain: 0.14, type: 'triangle' });
      }
    },
    hit() {
      tone(72, { dur: 0.32, gain: 0.3, slideTo: 44 });
      tone(190, { type: 'square', dur: 0.12, gain: 0.05, slideTo: 90 });
    },
    warning() {
      if (!ctx) return;
      const now = performance.now();
      if (now - lastWarning < 2400) return;
      lastWarning = now;
      tone(660, { type: 'square', dur: 0.11, gain: 0.045 });
      tone(660, { type: 'square', at: 0.17, dur: 0.11, gain: 0.045 });
    },
    win() {
      for (const [i, freq] of [523.25, 659.25, 783.99, 1046.5, 1318.5].entries()) {
        tone(freq, { at: i * 0.16, dur: 1.9, gain: 0.15, type: 'triangle' });
      }
    },
    lose() {
      for (const [i, freq] of [392, 311.1, 261.6, 196].entries()) {
        tone(freq, { at: i * 0.24, dur: 1.1, gain: 0.13, type: 'triangle' });
      }
    },
    click() {
      tone(1180, { dur: 0.09, gain: 0.06 });
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.55;
      return muted;
    },
  };
}
