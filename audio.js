import { mtof } from "tone/build/esm/core/type/Conversions.js";
import { sec, score, rand } from "./music";
let device;
// Use the browser's native graph for playback, just like the offline renderer.
// Create and resume it inside the user gesture, including after iOS interruptions.
export async function unlock() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = "playback";
  } catch {}
  if (!device || device.state === "closed") {
    const Context = window.AudioContext || window.webkitAudioContext;
    device = new Context({ latencyHint: "interactive" });
  }
  if (device.state !== "running") {
    const ready = device.resume();
    const prime = device.createBufferSource();
    prime.buffer = device.createBuffer(1, 1, device.sampleRate);
    prime.connect(device.destination);
    prime.start();
    await ready;
  }
  return device;
}
const cache = new Map(),
  rate = 32000,
  tau = Math.PI * 2;
// Original multisamples, rendered on first use and shared by live and offline voices
function sample(c, p, e) {
  let i = p.i,
    dr = i >= 10,
    n = e.n,
    art = e.art,
    key = [i, n, art, p.tone, p.vib].join("/");
  if (cache.has(key)) return cache.get(key);
  let len = dr ? (n === 46 ? 0.54 : n === 42 ? 0.11 : 0.42) : 3.6,
    b = c.createBuffer(1, Math.floor(rate * len), rate),
    x = b.getChannelData(0),
    R = rand(n + 86);
  let freq = mtof(n),
    phase = 0,
    prev = 0,
    low = 0,
    bright = [1, 1.55, 0.47][p.tone],
    slap = ["pop", "slap"].includes(art),
    sin = Math.sin,
    exp = Math.exp;
  for (let j = 0; j < x.length; j++) {
    let t = j / rate,
      white = R() * 2 - 1,
      high = white - prev;
    prev = white;
    low += 0.38 * (white - low);
    if (dr) {
      let u = t * tau * (i === 11 ? 1.13 : 1),
        tail = exp(-t * 14);
      x[j] =
        n === 36
          ? sin(51 * u + 6 * (1 - exp(-t * 115))) * exp(-t * 10) +
            white * 0.23 * exp(-t * 330)
          : n === 38
            ? 0.55 * sin(189 * u) * exp(-t * 25) +
              (i === 11 ? white : low * 1.7) * 0.8 * tail
            : n === 42 || n === 46
              ? (high * 0.25 + 0.1 * sin(u * 6100) * sin(u * 4100)) *
                exp(-t * (n === 42 ? 52 : 10))
              : (0.8 *
                  sin(
                    u * (n > 60 ? 290 + (n - 63) * 90 : 92 + (n - 41) * 12) +
                      2 * (1 - exp(-80 * t)),
                  ) +
                  0.09 * white) *
                tail;
      continue;
    }
    phase +=
      ((tau * freq) / rate) *
      (1 +
        (art === "bend"
          ? -0.094 * exp(-18 * t)
          : art === "slide"
            ? -0.16 * exp(-36 * t)
            : 0) +
        0.0001 * p.vib * sin(34 * t) * Math.min(t * 5, 1));
    let a = phase,
      f = sin(a),
      h = sin(2 * a),
      z = exp(-6 * t) * bright,
      attack = 1 - exp(-t * (i === 8 ? 39 : i === 5 && p.tone === 2 ? 9 : 520)),
      v;
    if (i <= 1)
      v =
        (sin(a + (0.18 + z * 0.75) * sin(2.003 * a)) +
          0.32 * h +
          0.19 * sin(3 * a) +
          0.14 * z * white) *
        exp(-t * (i ? 2.4 : 1.04));
    else if (i <= 3)
      v =
        (sin(a + z * (slap ? 1.36 : 0.36) * h) +
          0.29 * sin(2 * a + 0.2 * f) +
          0.12 * sin(3 * a) +
          (slap ? 0.68 : 0.1) * high * exp(-90 * t)) *
        exp(-1.3 * t);
    else if (i === 4)
      v =
        (sin(a + bright * (1.15 * exp(-4 * t) + 0.18) * sin(2.001 * a)) +
          0.19 * sin(4.01 * a) * z) *
        exp(-1.35 * t);
    else if (i === 5)
      v =
        0.64 * sin(a + 0.45 * bright * h) +
        0.38 * sin(a * 1.007) +
        0.15 * sin(3 * a);
    else if (i === 6)
      v =
        0.72 * f +
        0.44 * h +
        0.28 * sin(3 * a) +
        0.12 * sin(4 * a) +
        0.08 * sin(6 * a);
    else if (i === 7)
      v =
        (0.75 * f +
          0.23 * sin(1.002 * a) +
          0.33 * sin(2.001 * a) +
          0.24 * z * sin(3.003 * a) +
          0.15 * z * sin(5.007 * a)) *
        exp(-1.87 * t);
    else
      v =
        0.73 * sin(a + (0.37 + z * 0.32) * f) +
        0.22 * h +
        0.21 * sin(3 * a) +
        0.1 * sin(4 * a) +
        (i === 8 ? 0.08 * low : 0.14 * sin(5 * a));
    x[j] = v * attack * (art === "mute" ? exp(-28 * t) : 1);
  }
  if (cache.size > 180) cache.delete(cache.keys().next().value);
  cache.set(key, b);
  return b;
}
export function mixer(c, s, dest = c.destination) {
  let master = c.createDynamicsCompressor(),
    out = c.createGain();
  master.threshold.value = -10;
  master.ratio.value = 14;
  master.attack.value = 0.002;
  master.knee.value = 6;
  master.release.value = 0.15;
  out.gain.value = 0.89;
  master.connect(out);
  out.connect(dest);
  let ir = c.createBuffer(2, c.sampleRate * 1.3, c.sampleRate),
    r = rand(86);
  for (let x of [ir.getChannelData(0), ir.getChannelData(1)])
    for (let j = 0; j < x.length; j++)
      x[j] = (r() * 2 - 1) * (1 - j / x.length) ** 3;
  let room = c.createConvolver();
  room.buffer = ir;
  room.connect(master);
  let nodes = s.team.map((p) => {
    let input = c.createGain(),
      eq = c.createBiquadFilter(),
      pan = c.createStereoPanner(),
      gain = c.createGain(),
      comp = c.createDynamicsCompressor(),
      drive = c.createWaveShaper(),
      meter = c.createAnalyser();
    meter.fftSize = 256;
    eq.type = "highshelf";
    eq.frequency.value = 1300;
    input
      .connect(eq)
      .connect(drive)
      .connect(comp)
      .connect(pan)
      .connect(gain)
      .connect(meter)
      .connect(master);
    let verb = c.createGain();
    gain.connect(verb).connect(room);
    function tap(time) {
      let d = c.createDelay(),
        g = c.createGain();
      d.delayTime.value = time;
      gain.connect(d).connect(g).connect(master);
      return [d, g];
    }
    let [, echo] = tap(sec(s) * 3),
      [delay, chorus] = tap(0.017),
      lfo = c.createOscillator(),
      depth = c.createGain();
    lfo.frequency.value = 0.93;
    depth.gain.value = 0.003;
    lfo.connect(depth).connect(delay.delayTime);
    lfo.start();
    let last;
    function update() {
      gain.gain.setTargetAtTime(
        p.mute || (s.team.some((q) => q.solo) && !p.solo) ? 0 : p.vol / 80,
        c.currentTime,
        0.007,
      );
      pan.pan.value = p.pan / 50 - 1;
      eq.gain.value = (p.eq - 50) * 0.24;
      comp.threshold.value = -p.comp * 0.39;
      comp.ratio.value = 1 + p.comp * 0.1;
      verb.gain.value = p.verb * 0.009;
      echo.gain.value = p.echo * 0.006;
      chorus.gain.value = p.chorus * 0.007;
      if (last !== p.drive) {
        last = p.drive;
        drive.curve = last
          ? Float32Array.from(
              { length: 1025 },
              (_, i) =>
                Math.tanh((i / 512 - 1) * (1 + last * 0.22)) /
                (1 + last * 0.035),
            )
          : null;
      }
    }
    update();
    return { input, meter, update, lfo };
  });
  function play(e, t) {
    let p = s.team[e.i],
      src = c.createBufferSource(),
      g = c.createGain(),
      dr = p.i >= 10;
    src.buffer = sample(c, p, e);
    let d = dr ? src.buffer.duration : e.l * sec(s),
      v =
        e.v *
        (dr
          ? e.n === 36
            ? 0.41
            : 0.26
          : [0.165, 0.17, 0.27, 0.25, 0.137, 0.138, 0.12, 0.15, 0.16, 0.135][
              p.i
            ]);
    g.gain.setValueAtTime(v, t);
    g.gain.setValueAtTime(v, t + d * 0.91);
    g.gain.exponentialRampToValueAtTime(
      0.0001,
      t + d + (dr ? 0.005 : e.art === "legato" ? 0.13 : 0.052),
    );
    src.connect(g).connect(nodes[e.i].input);
    src.start(t);
    src.stop(t + d + 0.15);
  }
  return {
    play,
    nodes,
    out,
    update: () => nodes.forEach((n) => n.update()),
    dispose() {
      out.disconnect();
      nodes.forEach((n) => n.lfo.stop());
    },
  };
}
export async function render(s) {
  let { total, events } = score(s),
    hz = 44100,
    c = new OfflineAudioContext(2, Math.ceil(hz * (total * sec(s) + 1.4)), hz),
    m = mixer(c, s);
  events.forEach((e) => m.play(e, e.t * sec(s)));
  let buf = await c.startRendering(),
    size = buf.length * 4,
    arr = new Uint8Array(size + 44),
    v = new DataView(arr.buffer);
  arr.set(new TextEncoder().encode("RIFF....WAVEfmt ....................data"));
  for (let [pos, value] of [
    [4, size + 36],
    [16, 16],
    [20, 131073],
    [24, hz],
    [28, hz * 4],
    [32, 1048580],
    [40, size],
  ])
    v.setUint32(pos, value, true);
  for (let i = 0; i < 2; i++)
    buf
      .getChannelData(i)
      .forEach((a, j) =>
        v.setInt16(
          44 + 4 * j + 2 * i,
          32767 * Math.min(1, Math.max(-1, a)),
          true,
        ),
      );
  return arr;
}
export function midi(s) {
  let { events, total } = score(s),
    u = (n) => [n >> 24, (n >> 16) & 255, (n >> 8) & 255, n & 255],
    vl = (n) => {
      let a = [n & 127];
      while ((n >>= 7)) a.unshift(128 | (n & 127));
      return a;
    };
  let file = [77, 84, 104, 100, 0, 0, 0, 6, 0, 1, 0, s.team.length, 1, 224];
  s.team.forEach((p, i) => {
    let ch = p.i >= 10 ? 9 : i,
      k = 0,
      b = [
        0,
        255,
        81,
        3,
        ...u(Math.round(6e7 / s.bpm)).slice(1),
        0,
        255,
        88,
        4,
        [4, 3, 5, 6, 7, 11][s.meter],
        s.meter < 3 ? 2 : 3,
        24,
        8,
        0,
        192 + ch,
        [27, 25, 33, 35, 4, 81, 17, 0, 65, 87, 0, 0, 0][p.i],
      ];
    events
      .filter((e) => e.i === i)
      .flatMap((e) => [
        [e.t, 144, e.n, Math.min(127, Math.round(e.v * 110))],
        [e.t + e.l, 128, e.n, 0],
      ])
      .sort((a, b) => a[0] - b[0])
      .forEach(([t, m, n, v]) => {
        let l = Math.round(t * 120);
        b.push(...vl(l - k), m + ch, n, v);
        k = l;
      });
    b.push(...vl(Math.max(0, total * 120 - k)), 255, 47, 0);
    file.push(77, 84, 114, 107, ...u(b.length));
    file = file.concat(b);
  });
  return new Uint8Array(file);
}
