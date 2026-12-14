export const instruments =
  "Электрогитара|Акустика|Бас|Безладовый бас|Электропиано|Синтезатор|Орган|Рояль|Саксофон|Духовой синтезатор|Ударные|Электробарабаны|Перкуссия".split(
    "|",
  );
export const parts =
  "Интро|Тема A|Тема B|Переход|Соло гитары|Соло баса|Соло клавиш|Соло саксофона|Соло ударных|Дуэль|Унисон|Финал".split(
    "|",
  );
export const styles =
  "Japanese Jazz Fusion|Funk Fusion|City Pop|Latin Fusion|Smooth Jazz|Progressive Fusion|Jazz Rock|Electronic Fusion".split(
    "|",
  );
export const moods =
  "Солнечное Тропическое Романтичное Ночное Меланхоличное Весёлое Агрессивное Атмосферное Экспериментальное".split(
    " ",
  );
export const meters = ["4/4", "3/4", "5/4", "6/8", "7/8", "11/8"],
  keys = "C C♯ D E♭ E F F♯ G A♭ A B♭ B".split(" ");
export const steps = (s) => [16, 12, 20, 12, 14, 22][s.meter],
  sec = (s) => 15 / s.bpm;
export const family = (i) =>
  i < 2 ? 0 : i < 4 ? 1 : i < 8 ? 2 : i < 10 ? 3 : 4;
export const id = () => Math.floor(Math.random() * 1e8);
export function rand(seed) {
  return () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
export function player(i, j) {
  return {
    id: id(),
    i,
    name: ["Аки", "Рё", "Мики", "Кэн", "Юки", "Кэй", "Сора", "Нао"][j],
    last: "Мори",
    gender: j % 2,
    face: j % 3,
    skin: "#ffba8d",
    eyes: 0,
    iris: "#312033",
    brow: 0,
    nose: 0,
    mouth: 0,
    hair: j % 4,
    dye: ["#422337", "#241d35", "#983f28", "#2b1d21"][j % 4],
    beard: 0,
    glasses: j === 1 ? 2 : 0,
    height: 50,
    body: 50,
    shirt: ["#f15246", "#20beb9", "#ffc144", "#6985fc", "#ff72a1"][j % 5],
    shoes: "#fff2d6",
    extra: j % 3,
    outfit: j % 3,
    skill: 55,
    song: 70,
    time: 80,
    imp: 35,
    power: 65,
    weird: 18,
    slap: i === 2 ? 60 : 0,
    vib: 30,
    fill: 50,
    tone: 0,
    seed: j * 123,
    vol: 75,
    pan: [22, 50, 73, 50, 65, 20, 80, 40][j],
    eq: 50,
    verb: i >= 2 && i <= 3 ? 2 : 18,
    echo: i === 0 ? 13 : 0,
    chorus: i === 4 ? 30 : 0,
    comp: 15,
    drive: 0,
  };
}
export const block = (k, n = 4) => ({ k, n, seed: 0, chords: {}, tracks: {} });
export function initial() {
  let s = {
    band: "Pacific Line",
    title: "Закат в Сибуе",
    style: 0,
    mood: 0,
    bpm: 116,
    key: 2,
    mode: 0,
    meter: 0,
    energy: 65,
    complex: 45,
    melody: 80,
    improv: 28,
    groove: 57,
    seed: 86,
    team: [0, 2, 4, 10].map(player),
    blocks: [0, 1, 2, 4, 1, 11].map((k) =>
      block(k, k === 11 ? 2 : k === 1 ? 8 : 4),
    ),
  };
  generate(s);
  return s;
}
const scales = [
  [0, 2, 4, 5, 7, 9, 11],
  [0, 2, 3, 5, 7, 8, 10],
  [0, 2, 3, 5, 7, 9, 10],
  [0, 2, 4, 6, 7, 9, 11],
  [0, 2, 4, 5, 7, 9, 10],
];
const paths = [
  [3, 4, 2, 5, 1, 4, 0, 0],
  [1, 1, 3, 4, 1, 1, 5, 4],
  [3, 4, 2, 5, 3, 4, 0, 0],
  [0, 5, 1, 4, 2, 5, 1, 4],
  [1, 4, 0, 5, 1, 4, 0, 0],
  [5, 3, 1, 4, 2, 3, 6, 4],
  [5, 5, 3, 4, 5, 2, 3, 4],
  [0, 0, 5, 3, 1, 1, 4, 4],
];
export function harmony(s, b, a) {
  let d =
    b.chords[a] ??
    (b.k === 11
      ? 0
      : b.k === 3
        ? [5, 3, 1, 4][a % 4]
        : paths[s.style][(a + (b.k === 2 ? 4 : 0) + 2 * (s.seed % 2)) % 8]);
  let scale = scales[s.mode],
    base = 48 + s.key + (b.k === 2 ? 2 : 0),
    at = (n) => base + scale[(n + d) % 7] + 12 * Math.floor((n + d) / 7);
  let root = at(0),
    notes = [0, 2, 4, 6, 8, 12].map(at);
  return {
    root,
    notes,
    at,
    label:
      keys[root % 12] +
      (notes[2] - root === 6
        ? "ø7"
        : notes[1] - root === 3
          ? "m9"
          : notes[3] - root === 11
            ? "maj9"
            : "13"),
  };
}
const hooks = [
  [2, 4, 6, 8, 6, 4, 2, 1],
  [4, 6, 8, 4, 2, 1, 0, 2],
  [8, 6, 4, 6, 2, 4, 1, 0],
  [0, 2, 4, 2, 6, 8, 9, 8],
  [6, 4, 2, 1, 0, 2, 4, 6],
];
const rhythms = [
  [0, 3, 6, 8, 11, 14],
  [0, 2, 3, 6, 9, 11, 15],
  [0, 4, 7, 10, 14],
  [0, 3, 6, 10, 12, 15],
  [0, 5, 7, 12],
  [0, 3, 5, 8, 10, 13, 15],
  [0, 2, 4, 7, 8, 12, 14],
  [0, 2, 6, 8, 10, 14],
];
export function generate(s, only, section) {
  const size = steps(s),
    leader =
      s.team.find((p) => [0, 3].includes(family(p.i))) ||
      s.team.find((p) => p.i < 10);
  for (let b of section ? [section] : s.blocks)
    for (let p of s.team) {
      if ((only && only !== p) || (p.lock && b.tracks[p.id])) continue;
      const events = (b.tracks[p.id] = []),
        f = family(p.i),
        R = rand(
          s.seed * 991 + p.seed * 37 + b.seed * 71 + b.k * 19 + s.mood * 13,
        );
      for (let a = 0; a < b.n; a++) {
        let { at, root, notes } = harmony(s, b, a),
          bass = 36 + (root % 12) - (root % 12 > 7 ? 12 : 0);
        let solo = b.who
          ? b.who === p.id
          : b.k - 4 === f || (b.k === 9 && (a % 2 ? f === 1 : p === leader));
        let end = b.k === 11 && a === b.n - 1,
          fill = a % 4 === 3 || a === b.n - 1;
        let intensity = ((s.energy + p.power) / 200) * (b.dynamics ?? 1),
          skill = (s.complex + p.skill) / 200,
          im = (s.improv + p.imp) / 200;
        let group =
          s.meter === 3 ? 6 : s.meter >= 4 ? (size === 14 ? 8 : 16) : 4;
        function add(t, n, l, v = 1, art = "normal") {
          if (t >= size || (end && t > 0)) return;
          let swing =
            (t % 2 ? s.groove * 0.003 : 0) +
            (R() - 0.5) * (100 - p.time) * 0.0015;
          events.push({
            t: a * size + Math.max(0, t + swing),
            n,
            l: Math.min(size - t, l),
            v:
              v *
              (0.48 + 0.65 * intensity) *
              (0.92 + R() * 0.08) *
              (b.k === 0 ? 0.8 : 1),
            art,
          });
        }
        let rhythm = rhythms[s.style].filter((t) => t < size);
        if (size > 16) rhythm.push(16, size - 2);
        if (f === 4) {
          for (let t = 0; t < size; t++) {
            if (p.i === 12) {
              if (t % 4 === 2 || t % 6 === 3) add(t, t % 2 ? 64 : 63, 1, 0.65);
              continue;
            }
            if (
              t === 0 ||
              t === group * 2 ||
              (s.style === 7 && t % 4 === 0) ||
              (rhythm.includes(t) && t % 4 && R() < skill * 0.65)
            )
              add(t, 36, 1);
            if (t % (group * 2) === group) add(t, 38, 1, 0.94);
            else if (t % 4 === 3 && R() < skill * 0.35)
              add(t, 38, 1, 0.22, "ghost");
            if (t % 2 === 0 || R() < skill * intensity * 0.39)
              add(t, t === size - 2 ? 46 : 42, 1, t % 4 ? 0.44 : 0.65);
            if (
              (solo || (fill && R() < p.fill / 100)) &&
              t >= size - (solo ? size : 5)
            )
              add(t, [38, 47, 45, 41][t % 4], 1, 0.6 + (0.4 * t) / size);
          }
        } else if (
          (solo ||
            b.k === 10 ||
            (p === leader && ![4, 5, 6, 7, 8].includes(b.k))) &&
          !(b.k === 0 && a < 2 && s.team.length > 1)
        ) {
          let motif =
            hooks[
              (s.seed +
                s.mood +
                (b.k === 2 ? 2 : 0) +
                (b.k === 10 ? 0 : p.seed)) %
                hooks.length
            ];
          let ts = end
            ? [0]
            : solo
              ? Array.from({ length: size }, (_, i) => i).filter(
                  (i) => !i || R() < 0.25 + skill * 0.48,
                )
              : rhythm.filter(
                  (t, i) => !i || b.k === 10 || R() < 0.56 + intensity * 0.55,
                );
          ts.forEach((t, j) => {
            let idx = motif[(j + (a % 2) * 2) % 8];
            if (b.k !== 10 && (solo || a % 4 === 3) && R() < im + 0.18)
              idx = Math.max(0, idx + Math.floor(R() * 5) - 2);
            if (t === 0) idx = end ? 0 : idx & ~1;
            if (b.k !== 10 && R() < p.weird * 0.0009) idx += 7;
            let n = at(idx);
            while (n > 81) n -= 12;
            if (n < 60) n += 12;
            let l = (ts[j + 1] ?? size) - t;
            add(
              t,
              n - (f === 1 ? 24 : 0),
              end ? size * 0.92 : l * (0.49 + (s.melody + p.song) * 0.00265),
              0.9,
              t && R() < 0.17 ? "bend" : l > 2 ? "legato" : "normal",
            );
          });
        } else if (f === 1) {
          let ts = [
            ...new Set([
              0,
              ...rhythm.filter((t) => R() < 0.24 + skill * 0.66),
              ...(fill ? [size - 2, size - 1] : []),
            ]),
          ].sort((a, b) => a - b);
          ts.forEach((t, j) => {
            let pop = t && R() < p.slap / 140,
              muted = t % 2 && R() < 0.38;
            add(
              t,
              bass +
                (pop
                  ? 12
                  : t && R() < p.song * 0.0065
                    ? [7, 12, notes[1] - root, notes[3] - root][j % 4]
                    : 0),
              end
                ? size
                : muted
                  ? 0.55
                  : Math.min(3, (ts[j + 1] ?? size) - t) * 0.85,
              1.08,
              muted
                ? "mute"
                : pop
                  ? "pop"
                  : R() < p.slap / 100
                    ? "slap"
                    : p.i === 3 || fill
                      ? "slide"
                      : "finger",
            );
          });
        } else if (f === 2 || f === 0) {
          let ts =
            s.style === 1
              ? [0, 3, 6, 11, 14]
              : s.style === 3
                ? [0, 6, 10]
                : s.style === 4 || s.mood === 7
                  ? [0, 9]
                  : [0, 6, 11];
          if (R() < skill * 0.6) ts.push(size - 2);
          ts.forEach((t) =>
            [
              notes[1],
              notes[3],
              notes[4],
              skill > 0.62 ? notes[5] : notes[2],
            ].forEach((n, j) => {
              while (n > 69) n -= 12;
              add(
                t + j * (end ? 0 : 0.027),
                n,
                end ? size : s.style === 1 ? 1.4 : t ? 3 : 5,
                0.45,
              );
            }),
          );
        } else if (a % 2) add(size - 5, at(4), 4, 0.72);
      }
      events.sort((x, y) => x.t - y.t);
    }
}
export function score(s) {
  let total = 0,
    events = [],
    starts = [];
  for (let b of s.blocks) {
    starts.push(total);
    s.team.forEach((p, i) => {
      for (let e of b.tracks[p.id] || [])
        events.push({ ...e, i, t: e.t + total });
    });
    total += steps(s) * b.n;
  }
  return { total, starts, events: events.sort((a, b) => a.t - b.t) };
}
