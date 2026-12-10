// All sounds are synthesized live with the Web Audio API — no third-party audio files.

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let lastTick = 0;

function audio(): { ctx: AudioContext; out: GainNode } | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.connect(ctx.destination);
  }
  if (ctx.state === "suspended") void ctx.resume().catch(() => undefined);
  return { ctx, out: master! };
}

function noise(c: AudioContext): AudioBuffer {
  if (noiseBuffer) return noiseBuffer;
  const len = c.sampleRate * 2;
  noiseBuffer = c.createBuffer(1, len, c.sampleRate);
  const d = noiseBuffer.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuffer;
}

/** Call from a user tap so mobile browsers allow audio. */
export function unlockAudio(volume: number) {
  const a = audio();
  if (a) a.out.gain.value = volume;
}

export function setVolume(volume: number) {
  if (master) master.gain.value = volume;
}

export function playTick() {
  const a = audio();
  if (!a) return;
  const { ctx: c, out } = a;
  const now = c.currentTime;
  if (now - lastTick < 0.028) return; // avoid a buzz at top speed
  lastTick = now;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = "square";
  osc.frequency.setValueAtTime(2200, now);
  osc.frequency.exponentialRampToValueAtTime(900, now + 0.03);
  g.gain.setValueAtTime(0.18, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
  osc.connect(g).connect(out);
  osc.start(now);
  osc.stop(now + 0.05);
}

function brass(
  c: AudioContext,
  out: AudioNode,
  freq: number,
  start: number,
  dur: number,
  vol = 0.12,
) {
  const filter = c.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(800, start);
  filter.frequency.linearRampToValueAtTime(3200, start + 0.06);
  filter.frequency.linearRampToValueAtTime(1800, start + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, start);
  g.gain.linearRampToValueAtTime(vol, start + 0.04);
  g.gain.setValueAtTime(vol * 0.85, start + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  filter.connect(g).connect(out);

  const vib = c.createOscillator();
  const vibGain = c.createGain();
  vib.frequency.value = 5.5;
  vibGain.gain.value = freq * 0.006;
  vib.connect(vibGain);

  for (const [type, detune] of [
    ["sawtooth", -6],
    ["sawtooth", 6],
    ["square", 0],
  ] as const) {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.detune.value = detune;
    vibGain.connect(o.frequency);
    o.connect(filter);
    o.start(start);
    o.stop(start + dur + 0.05);
  }
  vib.start(start);
  vib.stop(start + dur + 0.05);
}

function drum(c: AudioContext, out: AudioNode, start: number, vol = 0.35) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.frequency.setValueAtTime(140, start);
  o.frequency.exponentialRampToValueAtTime(50, start + 0.25);
  g.gain.setValueAtTime(vol, start);
  g.gain.exponentialRampToValueAtTime(0.0001, start + 0.3);
  o.connect(g).connect(out);
  o.start(start);
  o.stop(start + 0.32);
}

export function playFanfare() {
  const a = audio();
  if (!a) return;
  const { ctx: c, out } = a;
  const t = c.currentTime + 0.05;
  // G4 G4 G4 C5 ... E5 G5 — festive "ta-ta-ta-taaa"
  const n = (semi: number) => 261.63 * Math.pow(2, semi / 12);
  const seq: [number, number, number][] = [
    [n(-5), 0, 0.14],
    [n(-5), 0.16, 0.14],
    [n(-5), 0.32, 0.14],
    [n(0), 0.48, 0.42],
    [n(4), 0.92, 0.2],
    [n(7), 1.14, 0.9],
  ];
  for (const [f, at, d] of seq) brass(c, out, f, t + at, d);
  // final chord
  for (const s of [0, 4, 7, 12]) brass(c, out, n(s), t + 1.14, 1.4, 0.07);
  drum(c, out, t + 0.48);
  drum(c, out, t + 1.14, 0.45);
  // cymbal shimmer
  const src = c.createBufferSource();
  src.buffer = noise(c);
  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 6000;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t + 1.14);
  g.gain.linearRampToValueAtTime(0.12, t + 1.16);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
  src.connect(hp).connect(g).connect(out);
  src.start(t + 1.14);
  src.stop(t + 2.7);
}

export function playApplause(duration = 3.2) {
  const a = audio();
  if (!a) return;
  const { ctx: c, out } = a;
  const buf = noise(c);
  const t0 = c.currentTime + 0.6;
  const bus = c.createGain();
  bus.gain.setValueAtTime(0.0001, t0);
  bus.gain.linearRampToValueAtTime(1, t0 + 0.5);
  bus.gain.setValueAtTime(1, t0 + duration * 0.6);
  bus.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
  bus.connect(out);
  const claps = Math.floor(duration * 70);
  for (let i = 0; i < claps; i++) {
    const at = t0 + Math.random() * duration;
    const src = c.createBufferSource();
    src.buffer = buf;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 900 + Math.random() * 1800;
    bp.Q.value = 1.2;
    const g = c.createGain();
    const v = 0.05 + Math.random() * 0.08;
    g.gain.setValueAtTime(v, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + 0.05 + Math.random() * 0.04);
    src.connect(bp).connect(g).connect(bus);
    src.start(at, Math.random() * 1.5, 0.12);
  }
}

function snareHit(c: AudioContext, out: AudioNode, at: number, vol: number) {
  const src = c.createBufferSource();
  src.buffer = noise(c);
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 2400;
  bp.Q.value = 0.8;
  const g = c.createGain();
  g.gain.setValueAtTime(vol, at);
  g.gain.exponentialRampToValueAtTime(0.0001, at + 0.07);
  src.connect(bp).connect(g).connect(out);
  src.start(at, Math.random() * 1.5, 0.09);
}

/** Snare roll that speeds up and grows louder for `seconds`. */
export function playDrumRoll(seconds: number) {
  const a = audio();
  if (!a || seconds <= 0) return;
  const { ctx: c, out } = a;
  const t0 = c.currentTime + 0.02;
  let t = 0;
  while (t < seconds) {
    const p = t / seconds;
    snareHit(c, out, t0 + t, 0.08 + p * 0.16);
    t += 0.17 - p * 0.135; // ~6 hits/s → ~28 hits/s
  }
}

/** Strong hit for each countdown number. */
export function playCountBeat() {
  const a = audio();
  if (!a) return;
  const { ctx: c, out } = a;
  const t = c.currentTime + 0.01;
  drum(c, out, t, 0.6);
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(220, t);
  o.frequency.exponentialRampToValueAtTime(110, t + 0.18);
  g.gain.setValueAtTime(0.25, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + 0.25);
  snareHit(c, out, t, 0.22);
}

/** Lively "VALENDO!" sting: quick rising brass + crash. */
export function playCountGo() {
  const a = audio();
  if (!a) return;
  const { ctx: c, out } = a;
  const t = c.currentTime + 0.01;
  const n = (semi: number) => 261.63 * Math.pow(2, semi / 12);
  brass(c, out, n(0), t, 0.1, 0.1);
  brass(c, out, n(4), t + 0.08, 0.1, 0.1);
  brass(c, out, n(7), t + 0.16, 0.1, 0.1);
  for (const s of [12, 16, 19]) brass(c, out, n(s), t + 0.24, 0.6, 0.07);
  drum(c, out, t, 0.6);
  drum(c, out, t + 0.24, 0.5);
  const src = c.createBufferSource();
  src.buffer = noise(c);
  const hp = c.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = 5000;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t + 0.24);
  g.gain.linearRampToValueAtTime(0.14, t + 0.26);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
  src.connect(hp).connect(g).connect(out);
  src.start(t + 0.24);
  src.stop(t + 1.5);
}

export function vibrate(pattern: number | number[]) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // ignore
    }
  }
}

/** Shared audio graph, so a recording can tap the same output the speaker hears. */
export function getAudioGraph(): { ctx: AudioContext; out: GainNode } | null {
  return audio();
}
