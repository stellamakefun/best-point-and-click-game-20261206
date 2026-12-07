// Every sound the game makes, synthesised live with WebAudio — no audio files are shipped, so
// the game stays offline and self-contained. Sounds start only after a first gesture, as the
// browser requires, and the speaker button in the corner mutes them all.
export function createSound() {
  let context = null;
  let muted = false;
  let rain = null;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  /** A short tone that slides from `from` Hz to `to` Hz over `seconds`. */
  function tone(from, to, seconds, gainValue, type = 'sine', when = 0) {
    const audio = ensure();
    if (!audio || muted) return;
    const start = audio.currentTime + when;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), start + seconds);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(gainValue, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  /** A burst of filtered noise, for rain, a struck match or a thunder roll. */
  function noise(seconds, gainValue, frequency, when = 0) {
    const audio = ensure();
    if (!audio || muted) return;
    const start = audio.currentTime + when;
    const length = Math.max(1, Math.floor(audio.sampleRate * seconds));
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = frequency;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(gainValue, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter).connect(gain).connect(audio.destination);
    source.start(start);
  }

  return {
    /** Call on the first pointer or key gesture so the browser unlocks audio. */
    unlock() {
      const audio = ensure();
      if (audio && audio.state === 'suspended') audio.resume().catch(() => {});
      if (audio && !rain) {
        // Soft rain, looped from a two-second noise buffer, barely above a whisper.
        const length = audio.sampleRate * 2;
        const buffer = audio.createBuffer(1, length, audio.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * 0.5;
        const source = audio.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        const filter = audio.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 900;
        const gain = audio.createGain();
        gain.gain.value = 0.035;
        source.connect(filter).connect(gain).connect(audio.destination);
        source.start();
        rain = { source, gain };
      }
      if (rain) rain.gain.gain.value = muted ? 0 : 0.035;
    },
    toggleMuted() {
      muted = !muted;
      if (rain) rain.gain.gain.value = muted ? 0 : 0.035;
      return muted;
    },
    isMuted() {
      return muted;
    },
    click() {
      tone(660, 520, 0.07, 0.08, 'triangle');
    },
    pickup() {
      tone(523, 523, 0.12, 0.1, 'sine');
      tone(659, 659, 0.12, 0.1, 'sine', 0.09);
      tone(784, 784, 0.18, 0.1, 'sine', 0.18);
    },
    unlockChest() {
      tone(180, 90, 0.25, 0.14, 'square');
      noise(0.15, 0.1, 800, 0.05);
    },
    strike() {
      noise(0.25, 0.16, 3200);
      tone(1200, 300, 0.2, 0.05, 'sawtooth', 0.05);
    },
    lampLit() {
      tone(220, 440, 0.5, 0.08, 'sine');
      tone(330, 660, 0.5, 0.06, 'sine', 0.15);
    },
    meow() {
      tone(700, 950, 0.22, 0.09, 'sine');
      tone(950, 620, 0.25, 0.09, 'sine', 0.2);
    },
    thunder() {
      noise(1.4, 0.12, 220);
    },
    horn() {
      tone(196, 196, 1.1, 0.16, 'sawtooth');
      tone(147, 147, 1.1, 0.12, 'sawtooth', 0.05);
      tone(196, 185, 0.9, 0.1, 'sine', 0.15);
    },
  };
}
