// Short stereo recordings share a compressor so sustained fire leaves headroom.
const shots = new Set();
const clips = {},
  loops = {};
let ctx,
  master,
  muted = false,
  active = false,
  boosting = false,
  speed = 1,
  jumping = false;
const names = [
  "drift",
  "drive",
  "boost",
  "ignition",
  "ion",
  "jump",
  "blast",
  "hit",
];
const files = names.map(async (name) => {
  try {
    const response = await fetch("/sfx/" + name + ".mp3");
    if (response.ok) return await response.arrayBuffer();
  } catch {
    /* Flight remains playable offline. */
  }
});
function voice(name, level, rate = 1, pan = 0, loop = false) {
  if (!clips[name] || (!loop && (muted || !active))) return;
  const source = ctx.createBufferSource(),
    gain = ctx.createGain(),
    stereo = ctx.createStereoPanner();
  source.buffer = clips[name];
  source.loop = loop;
  source.playbackRate.value = rate;
  stereo.pan.value = pan;
  gain.gain.value = level;
  source.connect(stereo).connect(gain).connect(master);
  if (!loop) {
    shots.add(source);
    source.onended = () => shots.delete(source);
  }
  source.start();
  return { source, gain };
}
function mix() {
  if (!ctx) return;
  const n = Math.min(1, speed / 28);
  for (const [name, { source, gain }] of Object.entries(loops)) {
    if (name === "drift") {
      // Continuous cabin soundscape independent of speed, including jump transit.
      gain.gain.setTargetAtTime(jumping ? 0.18 : 0.35, ctx.currentTime, 0.28);
      continue;
    }
    const burn = name === "boost";
    gain.gain.setTargetAtTime(
      jumping ? 0.045 : burn ? (boosting ? 0.86 : 0) : 0.32 + 0.39 * n,
      ctx.currentTime,
      burn ? 0.11 : 0.23,
    );
    source.playbackRate.setTargetAtTime(
      burn ? 0.88 + n * 0.23 : 0.74 + n * 0.53,
      ctx.currentTime,
      0.18,
    );
  }
}
function sync() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  if (!active || muted) {
    ctx?.suspend();
    return;
  }
  if (!ctx) {
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.84;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -14;
    limiter.knee.value = 10;
    limiter.ratio.value = 6;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.18;
    master.connect(limiter).connect(ctx.destination);
    names.forEach(async (name, i) => {
      const data = await files[i];
      if (!data) return;
      try {
        clips[name] = await ctx.decodeAudioData(data);
        if (["drive", "boost", "drift"].includes(name)) {
          loops[name] = voice(name, 0, 1, 0, true);
          mix();
        }
      } catch {
        console.warn("Unavailable sound", name);
      }
    });
  }
  ctx.resume();
}
export const audio = {
  reset() {
    for (const s of shots) s.stop();
    jumping = boosting = false;
    speed = 1;
    mix();
  },
  isMuted: () => muted,
  setMuted(v) {
    if (v) for (const s of shots) s.stop();
    muted = v;
    sync();
  },
  play(v) {
    active = v;
    sync();
  },
  setSpeed(v) {
    speed = v;
    mix();
  },
  boost(v) {
    if (v === boosting) return;
    boosting = v;
    if (v) voice("ignition", 1.25);
    else voice("ignition", 0.34, 0.61);
    mix();
  },
  jump() {
    jumping = true;
    mix();
    voice("jump", 0.98);
  },
  exit() {
    jumping = false;
    mix();
    voice("blast", 0.43, 1.46);
  },
  pass(pan) {
    const jet = voice("ignition", 0.81, 1.42, pan);
    jet?.source.playbackRate.exponentialRampToValueAtTime(
      0.62,
      ctx.currentTime + 0.68,
    );
  },
  fire() {
    voice(
      "ion",
      0.68,
      0.73 + Math.random() * 0.15,
      Math.random() * 0.32 - 0.16,
    );
  },
  hit() {
    voice("hit", 0.85, 0.78 + Math.random() * 0.35);
  },
  enemy(pan, distance) {
    voice("ion", 0.44 / (1 + distance / 210), 1.24, pan);
  },
  blast(pan, distance) {
    voice(
      "blast",
      0.98 / (1 + distance / 410),
      0.86 + Math.random() * 0.28,
      pan,
    );
  },
};
