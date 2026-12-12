// Festival music, synthesized in the browser with Web Audio: no audio files, nothing to license.
// Plus read-aloud of the card in its own language with the device's speech voices.

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12); // MIDI note -> Hz

// Each pattern: loop length in seconds, and events [time, instrument, midi note or null].
const PATTERNS = {
  // Christmas: celesta melody in C major over sleigh bells.
  snow: {
    length: 6.4, drone: null,
    events: [
      ...[[0, 76], [0.4, 79], [0.8, 81], [1.2, 79], [1.6, 76], [2.4, 74], [2.8, 72], [3.2, 74], [3.6, 76], [4.4, 79], [4.8, 77], [5.2, 76], [5.6, 74]]
        .map(([t, n]) => [t, "celesta", n]),
      ...[[0, 48], [1.6, 55], [3.2, 53], [4.8, 55]].map(([t, n]) => [t, "softBass", n]),
      ...Array.from({ length: 16 }, (_, i) => [i * 0.4, "jingle", null]),
    ],
  },
  // New Year: bright rising arpeggios with sparkle pops.
  fireworks: {
    length: 4.8, drone: null,
    events: [
      ...[60, 64, 67, 72, 76, 79, 84, 79, 76, 72, 67, 64].map((n, i) => [i * 0.2, "celesta", n]),
      ...[62, 65, 69, 74, 77, 81, 86, 81].map((n, i) => [2.4 + i * 0.2, "celesta", n]),
      ...[[0, 48], [1.2, 43], [2.4, 50], [3.6, 45]].map(([t, n]) => [t, "softBass", n]),
      ...[0.9, 2.1, 3.3, 4.2].map((t) => [t, "pop", null]),
    ],
  },
  // Pongal: veena-like plucks in raga Mohanam (Sa Ri Ga Pa Dha) on D, with thavil-style drum and a Sa-Pa drone.
  kolam: {
    length: 6.4, drone: [50, 57],
    events: [
      ...[[0, 62], [0.4, 64], [0.8, 66], [1.2, 69], [1.6, 71], [2.0, 69], [2.4, 66], [3.2, 64], [3.6, 66], [4.0, 69], [4.4, 74], [4.8, 71], [5.2, 69], [5.6, 66], [6.0, 64]]
        .map(([t, n]) => [t, "pluck", n]),
      ...[0, 0.8, 1.2, 1.6, 2.4, 3.2, 4.0, 4.4, 4.8, 5.6].map((t, i) => [t, "drum", i % 3 === 0 ? 1 : 0]),
    ],
  },
  // Festive greetings: temple bells and a few plucks over the drone.
  lights: {
    length: 8, drone: [48, 55],
    events: [
      [0, "bell", 72], [2, "bell", 79], [4, "bell", 72], [6, "bell", 76],
      ...[[1, 67], [1.4, 69], [3, 72], [3.4, 74], [5, 76], [5.4, 74], [7, 72]].map(([t, n]) => [t, "pluck", n]),
    ],
  },
};

export function createMusic(theme) {
  const pattern = PATTERNS[theme] || PATTERNS.snow;
  let ctx, master, timer, nextLoop = 0, droneNodes = [], noise;
  let playing = false;

  function noiseBuffer() {
    if (noise) return noise;
    noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return noise;
  }

  function envGain(t, attack, peak, decay) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    g.connect(master);
    return g;
  }

  function osc(type, freq, t, dur, dest) {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    o.connect(dest); o.start(t); o.stop(t + dur + 0.05);
    return o;
  }

  const instruments = {
    celesta(t, n) {
      const g = envGain(t, 0.005, 0.32, 1.3);
      osc("sine", NOTE(n), t, 1.4, g);
      const g2 = envGain(t, 0.005, 0.08, 0.5);
      osc("sine", NOTE(n) * 4, t, 0.6, g2);
    },
    softBass(t, n) {
      const g = envGain(t, 0.03, 0.18, 1.4);
      osc("triangle", NOTE(n), t, 1.5, g);
    },
    jingle(t) {
      for (let k = 0; k < 3; k++) {
        const s = ctx.createBufferSource(); s.buffer = noiseBuffer();
        const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 7000 + k * 900; f.Q.value = 6;
        const g = envGain(t + k * 0.025, 0.002, 0.12, 0.12);
        s.connect(f); f.connect(g); s.start(t + k * 0.025); s.stop(t + k * 0.025 + 0.2);
      }
    },
    pop(t) {
      const s = ctx.createBufferSource(); s.buffer = noiseBuffer();
      const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = 2500;
      const g = envGain(t, 0.002, 0.2, 0.35);
      s.connect(f); f.connect(g); s.start(t); s.stop(t + 0.4);
    },
    pluck(t, n) {
      const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.Q.value = 4;
      f.frequency.setValueAtTime(4200, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.9);
      const g = envGain(t, 0.004, 0.28, 1.2);
      f.connect(g);
      const o = osc("sawtooth", NOTE(n), t, 1.3, f);
      // a small slide into the note, like a gamaka on veena
      o.frequency.setValueAtTime(NOTE(n) * 0.97, t);
      o.frequency.exponentialRampToValueAtTime(NOTE(n), t + 0.07);
    },
    drum(t, accent) {
      const g = envGain(t, 0.003, accent ? 0.55 : 0.32, 0.28);
      const o = osc("sine", 150, t, 0.35, g);
      o.frequency.exponentialRampToValueAtTime(55, t + 0.25);
    },
    bell(t, n) {
      [[1, 0.3, 3.2], [2.76, 0.12, 2.0], [5.4, 0.06, 1.1], [8.93, 0.03, 0.6]].forEach(([ratio, peak, decay]) => {
        const g = envGain(t, 0.003, peak, decay);
        osc("sine", NOTE(n) * ratio, t, decay + 0.1, g);
      });
    },
  };

  function scheduleLoop() {
    // Schedule one loop ahead so playback never gaps.
    while (nextLoop < ctx.currentTime + 1.5) {
      for (const [time, name, note] of pattern.events) instruments[name](nextLoop + time, note);
      nextLoop += pattern.length;
    }
  }

  function startDrone() {
    if (!pattern.drone) return;
    pattern.drone.forEach((n, i) => {
      const g = ctx.createGain(); g.gain.value = 0.0001;
      g.gain.exponentialRampToValueAtTime(i ? 0.035 : 0.05, ctx.currentTime + 2);
      g.connect(master);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.15 + i * 0.07;
      const depth = ctx.createGain(); depth.gain.value = 0.015; lfo.connect(depth); depth.connect(g.gain); lfo.start();
      const o = ctx.createOscillator(); o.type = "triangle"; o.frequency.value = NOTE(n); o.connect(g); o.start();
      droneNodes.push(o, lfo);
    });
  }

  return {
    get playing() { return playing; },
    start() {
      if (playing) return;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = ctx || new AC();
      ctx.resume();
      master = ctx.createGain();
      master.gain.value = 0.0001;
      master.gain.exponentialRampToValueAtTime(0.55, ctx.currentTime + 0.6);
      master.connect(ctx.destination);
      nextLoop = ctx.currentTime + 0.1;
      scheduleLoop();
      timer = setInterval(scheduleLoop, 500);
      startDrone();
      playing = true;
    },
    stop() {
      if (!playing) return;
      clearInterval(timer);
      const m = master;
      m.gain.cancelScheduledValues(ctx.currentTime);
      m.gain.setValueAtTime(m.gain.value, ctx.currentTime);
      m.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
      setTimeout(() => m.disconnect(), 500);
      droneNodes.forEach((n) => { try { n.stop(ctx.currentTime + 0.45); } catch {} });
      droneNodes = [];
      playing = false;
    },
    duck(on) {
      if (!playing) return;
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(on ? 0.12 : 0.55, ctx.currentTime + 0.3);
    },
  };
}

// Read-aloud with the device's own voices. Returns null if this device has no voice for the language.
const LOCALES = { en: "en-IN", ta: "ta-IN", hi: "hi-IN", te: "te-IN", kn: "kn-IN", ml: "ml-IN" };

export function findVoice(lang) {
  if (!("speechSynthesis" in window)) return null;
  const voices = speechSynthesis.getVoices();
  const locale = LOCALES[lang] || "en-IN";
  return voices.find((v) => v.lang.replace("_", "-") === locale)
    || voices.find((v) => v.lang.toLowerCase().startsWith(lang))
    || null;
}

export function voicesReady() {
  return new Promise((resolve) => {
    if (!("speechSynthesis" in window)) return resolve();
    if (speechSynthesis.getVoices().length) return resolve();
    speechSynthesis.addEventListener("voiceschanged", () => resolve(), { once: true });
    setTimeout(resolve, 1500);
  });
}

export function speak(text, lang, { onstart, onend } = {}) {
  const voice = findVoice(lang);
  if (!voice) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = voice; u.lang = voice.lang; u.rate = 0.92; u.pitch = 1;
  u.onstart = onstart; u.onend = onend; u.onerror = onend;
  speechSynthesis.speak(u);
  return true;
}
