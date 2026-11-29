// Ember Clash — every sound is synthesized with WebAudio: no audio files, no
// network. Short one-shot effects plus a quiet bass-and-hat loop for the fight.
export function createSoundBank() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  /** Call from a real user gesture (key or click) so the browser lets audio start. */
  function unlock() {
    const c = ensure();
    if (c && c.state === 'suspended') c.resume().catch(() => {});
    return c;
  }

  function tone({ freq = 440, freqEnd = null, type = 'sine', dur = 0.12, vol = 0.2, delay = 0 }) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const t0 = c.currentTime + delay;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain).connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch { /* sound is decoration; never break the game */ }
  }

  function noise({ dur = 0.1, vol = 0.25, low = 400, high = 3000, delay = 0 }) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    try {
      const t0 = c.currentTime + delay;
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = (low + high) / 2;
      filter.Q.value = 0.8;
      const gain = c.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter).connect(gain).connect(c.destination);
      src.start(t0);
    } catch { /* sound is decoration; never break the game */ }
  }

  // A quiet 8-step loop: low bass notes with a soft hat tick. Runs only while
  // a match is on, and stops on the title screen.
  const BASS = [55, 0, 65.41, 0, 49, 0, 58.27, 0];
  function startMusic() {
    if (musicTimer !== null) return;
    musicStep = 0;
    musicTimer = window.setInterval(() => {
      if (muted) return;
      const note = BASS[musicStep % BASS.length];
      if (note) tone({ freq: note, type: 'triangle', dur: 0.22, vol: 0.07 });
      if (musicStep % 2 === 0) noise({ dur: 0.03, vol: 0.03, low: 6000, high: 8000 });
      musicStep += 1;
    }, 190);
  }

  function stopMusic() {
    if (musicTimer !== null) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  return {
    unlock,
    startMusic,
    stopMusic,
    toggleMute() {
      muted = !muted;
      if (muted) stopMusic();
      return muted;
    },
    isMuted() { return muted; },
    click() { tone({ freq: 660, freqEnd: 880, type: 'square', dur: 0.07, vol: 0.1 }); },
    jump() { tone({ freq: 280, freqEnd: 620, type: 'sine', dur: 0.14, vol: 0.12 }); },
    punch() { noise({ dur: 0.09, vol: 0.3, low: 300, high: 1200 }); tone({ freq: 160, freqEnd: 70, type: 'sine', dur: 0.1, vol: 0.28 }); },
    kick() { noise({ dur: 0.13, vol: 0.34, low: 200, high: 900 }); tone({ freq: 120, freqEnd: 50, type: 'sine', dur: 0.16, vol: 0.32 }); },
    block() { tone({ freq: 920, freqEnd: 700, type: 'square', dur: 0.06, vol: 0.1 }); noise({ dur: 0.05, vol: 0.12, low: 2000, high: 4000 }); },
    special() { tone({ freq: 220, freqEnd: 990, type: 'sawtooth', dur: 0.3, vol: 0.16 }); noise({ dur: 0.25, vol: 0.14, low: 800, high: 3200 }); },
    hit() { noise({ dur: 0.08, vol: 0.26, low: 500, high: 2000 }); },
    ko() {
      noise({ dur: 0.6, vol: 0.4, low: 100, high: 800 });
      tone({ freq: 90, freqEnd: 30, type: 'sine', dur: 0.6, vol: 0.4 });
      tone({ freq: 440, freqEnd: 440, type: 'square', dur: 0.12, vol: 0.12, delay: 0.05 });
    },
    horn() { tone({ freq: 392, type: 'square', dur: 0.16, vol: 0.12 }); tone({ freq: 523, type: 'square', dur: 0.3, vol: 0.12, delay: 0.16 }); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.22, vol: 0.14, delay: i * 0.13 }));
    },
  };
}
