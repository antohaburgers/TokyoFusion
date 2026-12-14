import {
  instruments,
  parts,
  styles,
  moods,
  meters,
  keys,
  steps,
  sec,
  family,
  id,
  player,
  block,
  initial,
  harmony,
  generate,
  score,
} from "./music";
import { unlock, mixer, render, midi } from "./audio";
import { zipSync, strToU8 } from "fflate";
const $ = (q) => document.querySelector(q),
  copy = structuredClone,
  esc = (x) =>
    String(x)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;");
let stage,
  db,
  D = {
    s: initial(),
    songs: [],
    people: [],
    albums: [],
    live: [],
    quality: 1,
    venue: 1,
    light: 0,
    album: "Tokyo Sunset",
    year: "1986",
    font: 0,
    paper: "#ea654f",
    ink: "#fff1d2",
    format: 0,
    art: "",
    list: [],
  };
try {
  db = await new Promise((ok, no) => {
    let r = indexedDB.open("Tokyo86", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("studio");
    r.onsuccess = () => ok(r.result);
    r.onerror = no;
  });
  let saved = await new Promise((ok, no) => {
    let r = db.transaction("studio").objectStore("studio").get("all");
    r.onsuccess = () => ok(r.result);
    r.onerror = no;
  });
  if (saved) Object.assign(D, saved);
} catch {
  alert("Автосохранение недоступно. Скачай резервную копию перед выходом.");
}
let s = D.s,
  sc = score(s),
  page = 0,
  tab = 0,
  pi = 0,
  bi = 0,
  bar = 0,
  cam = 0,
  ctx,
  mix,
  preview,
  playing = false,
  base = 0,
  pos = 0,
  index = 0,
  loop = false,
  jam = false,
  queue = [],
  undo = [],
  redo = [],
  handlers = [],
  msgTimer,
  oct = 4,
  length = 2,
  record = false,
  zoom = 1,
  clip,
  rec,
  stream,
  liveAudio = new Audio(),
  jamCounter = 0;
const person = () => s.team[pi],
  section = () => s.blocks[bi],
  time = (t) =>
    Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
function toast(t) {
  clearTimeout(msgTimer);
  $("output").textContent = t;
  $("output").style.display = "block";
  msgTimer = setTimeout(() => ($("output").style.display = "none"), 3100);
}
function persist() {
  D.s = s;
  if (db) {
    let tx = db.transaction("studio", "readwrite");
    tx.onabort = () => toast("Не удалось сохранить. Сделай резервную копию");
    tx.objectStore("studio").put(D, "all");
  }
}
function remember() {
  undo.push(copy(s));
  if (undo.length > 24) undo.shift();
  redo = [];
}
function redraw() {
  stage?.build(s, page === 2 ? D.venue : 0, D.quality, D.light);
  stage?.view(cam, pi);
}
function locationAt(t) {
  return Math.max(
    0,
    sc.starts.findLastIndex((x) => x <= t),
  );
}
function cursor() {
  return playing ? Math.max(0, (ctx.currentTime - base) / sec(s)) : pos;
}
function halt(reset = true) {
  pos = reset ? 0 : cursor();
  playing = false;
  mix?.dispose();
  mix = null;
  if (reset) {
    queue = [];
    loop = false;
    jam = false;
    liveAudio.pause();
  }
  $("#play").textContent = "▶ Играть";
}
function startAt(t = 0) {
  mix?.dispose();
  preview?.dispose();
  preview = null;
  pos = Math.max(0, t >= sc.total ? 0 : t);
  base = ctx.currentTime + 0.065 - pos * sec(s);
  index = sc.events.findIndex((e) => e.t >= pos - 0.001);
  if (index < 0) index = sc.events.length;
  mix = mixer(ctx, s);
  if (stream) mix.out.connect(stream);
  playing = true;
  $("#play").textContent = "Ⅱ Пауза";
  tick();
}
async function run(t = 0, cycle = false, freestyle = false) {
  halt();
  ctx = await unlock();
  loop = cycle;
  jam = freestyle;
  startAt(t);
  ui();
}
function change(fn, { model = false, gen = false } = {}) {
  preview?.dispose();
  preview = null;
  let t = cursor();
  remember();
  fn();
  if (gen) generate(s);
  sc = score(s);
  if (playing) startAt(t);
  else pos = Math.min(pos, sc.total);
  if (model) redraw();
  persist();
  ui();
}
function loadSong(song, keep = false) {
  preview?.dispose();
  preview = null;
  if (!keep) halt();
  s = copy(song);
  bi = pi = bar = 0;
  sc = score(s);
  redraw();
  ui();
  persist();
}
async function playList(list) {
  if (!list.length) return toast("Добавь треки в список");
  halt();
  ctx = await unlock();
  queue = copy(list);
  remember();
  next();
}
function next() {
  let song = queue.shift();
  loadSong(song, true);
  startAt();
}
function applause() {
  if (page !== 2) return;
  let b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate),
    x = b.getChannelData(0);
  for (let i = 0; i < 240; i++) {
    let t = Math.floor(Math.random() * x.length * 0.95);
    for (let j = 0; j < 1300; j++)
      x[t + j] +=
        (Math.random() - 0.5) * 0.084 * Math.exp(-j / 365) * (1 - t / x.length);
  }
  let a = ctx.createBufferSource();
  a.buffer = b;
  a.connect(ctx.destination);
  if (stream) a.connect(stream);
  a.start();
}
function tick() {
  if (!playing) return;
  let t = cursor(),
    end = loop ? sc.starts[bi] + section().n * steps(s) : sc.total;
  if (jam && t > sc.total - steps(s)) {
    let j = ++jamCounter,
      b = block(
        j % 4 === 0
          ? 1
          : j % 3 === 0
            ? 9
            : 4 + family(s.team[j % s.team.length].i),
      );
    b.seed = id();
    b.dynamics = [0.82, 1, 1.14, 0.94][j % 4];
    if (b.k >= 4 && b.k <= 8) b.who = s.team[j % s.team.length].id;
    s.blocks.push(b);
    generate(s, null, b);
    sc = score(s);
    end = sc.total;
    if (
      sc.total * sec(s) > 150 &&
      s.blocks.length > 2 &&
      (sc.total - s.blocks[0].n * steps(s)) * sec(s) > 125
    ) {
      let drop = s.blocks.shift(),
        delta = drop.n * steps(s);
      base += delta * sec(s);
      index -= s.team.reduce((n, p) => n + (drop.tracks[p.id]?.length || 0), 0);
      sc = score(s);
      t -= delta;
      end = sc.total;
      bi = 0;
    }
  }
  if (t >= end) {
    if (loop) {
      startAt(sc.starts[bi]);
      return;
    }
    applause();
    if (queue.length) next();
    else {
      halt();
      ui();
    }
    return;
  }
  while (index < sc.events.length) {
    let e = sc.events[index],
      when = base + e.t * sec(s);
    if (when > ctx.currentTime + 0.21 || e.t >= end) break;
    if (when >= ctx.currentTime - 0.08) {
      mix.play(e, Math.max(when, ctx.currentTime));
      if (
        !s.team[e.i].mute &&
        (!s.team.some((p) => p.solo) || s.team[e.i].solo)
      )
        stage?.hit(e.i, e, when);
    }
    index++;
  }
}
setInterval(tick, 27);
function frame(now) {
  requestAnimationFrame(frame);
  let t = cursor(),
    j = locationAt(t),
    a = Math.floor((t - sc.starts[j]) / steps(s)),
    ch = harmony(s, s.blocks[j], Math.max(0, a));
  $("#clock").textContent = time(t * sec(s));
  $("#badge").textContent =
    (rec ? "● REC  " : jam ? "JAM  " : page === 2 ? "LIVE  " : "STUDIO  ") +
    parts[s.blocks[j].k] +
    "  /  " +
    ch.label +
    "  •  " +
    s.bpm;
  if (!$("#seek").matches(":active")) $("#seek").value = (1000 * t) / sc.total;
  if (mix)
    document.querySelectorAll("meter").forEach((m, i) => {
      let data = new Float32Array(256);
      mix.nodes[i]?.meter.getFloatTimeDomainData(data);
      m.value = Math.max(...data) * 3;
    });
  stage?.animate(now, ctx?.currentTime, t / 4, playing);
}
$("#play").onclick = async () => {
  if (playing) halt(false);
  else {
    ctx = await unlock();
    liveAudio.pause();
    startAt(pos);
  }
};
$("#stop").onclick = () => {
  halt();
  ui();
};
$("#seek").oninput = (e) => {
  pos = (sc.total * e.target.value) / 1000;
  loop = false;
  if (playing) startAt(pos);
};
$("#fold").onclick = () => {
  if (document.body.classList.contains("full")) {
    document.body.classList.remove("full");
    document.exitFullscreen?.().catch(() => {});
    return;
  }
  document.body.classList.toggle("fold");
};
$("#save").onclick = () => {
  D.songs.push(copy(s));
  persist();
  ui();
  toast("Сохранено в фонотеку · № " + D.songs.length);
};
document.onvisibilitychange = () => {
  if (document.hidden) {
    if (playing) halt(false);
    persist();
  }
};
function action(fn) {
  return ' data-act="' + (handlers.push(fn) - 1) + '" ';
}
function btn(t, fn, on = false, attr = "") {
  return (
    "<button " +
    action(fn) +
    'class="' +
    (on === true ? "on" : on || "") +
    '" ' +
    attr +
    ">" +
    esc(t) +
    "</button>"
  );
}
function row(...a) {
  return '<div class="row">' + a.join("") + "</div>";
}
function grid(...a) {
  return '<div class="grid">' + a.join("") + "</div>";
}
function select(arr, k, fn) {
  return (
    "<select " +
    action((e) => fn(+e.target.value)) +
    ">" +
    arr
      .map(
        (t, i) =>
          '<option value="' +
          i +
          '" ' +
          (i === k ? "selected" : "") +
          ">" +
          esc(t) +
          "</option>",
      )
      .join("") +
    "</select>"
  );
}
function field(name, o, k, options, fn, min = 0, max = 100) {
  let commit = (v) => {
    if (fn) fn(v);
    else {
      o[k] = v;
      persist();
      ui();
    }
  };
  return (
    "<label>" +
    name +
    (options
      ? select(options, o[k], commit)
      : "<input " +
        action((e) =>
          commit(typeof o[k] === "number" ? +e.target.value : e.target.value),
        ) +
        ' type="' +
        (typeof o[k] === "number"
          ? "range"
          : k === "ink" ||
              k === "paper" ||
              ["shirt", "skin", "iris", "dye", "shoes"].includes(k)
            ? "color"
            : "text") +
        '" value="' +
        esc(o[k]) +
        '" min="' +
        min +
        '" max="' +
        max +
        '">') +
    "</label>"
  );
}
function upload(t, fn, type) {
  return (
    '<label class="upload">' +
    t +
    '<input type="file" accept="' +
    type +
    '" ' +
    action((e) => e.target.files[0] && fn(e.target.files[0])) +
    "></label>"
  );
}
document.addEventListener("click", (e) => {
  if (e.target.matches("button[data-act]")) handlers[e.target.dataset.act](e);
});
document.addEventListener("change", (e) => {
  if (e.target.matches("input[data-act],select[data-act]"))
    handlers[e.target.dataset.act](e);
});
function musician() {
  return select(
    s.team.map((p) => p.name + " · " + instruments[p.i]),
    pi,
    (i) => {
      pi = i;
      stage?.view(cam, pi);
      ui();
    },
  );
}
function locked(p = person()) {
  if (p.lock) toast("Сначала сними фиксацию партии");
  return p.lock;
}
function historyStep(from, to) {
  if (!from.length) return toast("Больше нет версий");
  to.push(copy(s));
  let t = cursor(),
    was = playing;
  loadSong(from.pop());
  if (was) startAt(t);
}
function beginJam() {
  remember();
  jamCounter = 0;
  if (s.team.some((p) => p.lock)) {
    run(0, false, true);
    return;
  }
  D.songs.push(copy(s));
  let song = copy(s);
  song.title = s.title + " · Джем";
  song.blocks = [block(1, 4)];
  generate(song);
  loadSong(song);
  run(0, false, true);
}
function compose() {
  function setting(name, k, options, min, max) {
    return field(
      name,
      s,
      k,
      options,
      (v) => {
        if (
          ["key", "mode", "meter", "mood", "style"].includes(k) &&
          s.team.some((p) => p.lock)
        )
          return (
            toast("Сними фиксацию перед сменой гармонии или размера"),
            ui()
          );
        change(
          () => {
            s[k] = v;
            if (k === "mood") {
              s.mode = [0, 4, 0, 2, 1, 0, 1, 3, 2][v];
              s.energy = [68, 81, 39, 50, 32, 89, 99, 21, 76][v];
              s.bpm = [116, 122, 89, 103, 84, 133, 146, 78, 127][v];
            }
          },
          { gen: k !== "bpm" },
        );
      },
      min,
      max,
    );
  }
  return (
    row(
      btn(
        "✦ Новый вариант",
        () => {
          change(() => (s.seed = id()), { gen: true });
          run();
        },
        "hot",
      ),
      btn(
        jam ? "Закончить джем" : "▶ Джем",
        () => {
          if (jam) {
            halt();
            ui();
          } else {
            beginJam();
          }
        },
        jam,
      ),
      btn("↶ Назад", () => historyStep(undo, redo)),
      btn("↷ Вперёд", () => historyStep(redo, undo)),
      btn("С чистого листа", () => {
        remember();
        let fresh = copy(s);
        fresh.title = "Новая композиция";
        fresh.blocks = [block(1, 8)];
        fresh.seed = id();
        generate(fresh);
        loadSong(fresh);
      }),
    ) +
    grid(
      field("Название трека", s, "title"),
      setting("Направление", "style", styles),
      setting("Настроение", "mood", moods),
      setting("Темп · " + s.bpm, "bpm", null, 55, 195),
      ...["energy", "complex", "melody", "improv", "groove"].map((k, i) =>
        setting(
          ["Энергия", "Сложность", "Мелодичность", "Импровизация", "Грув"][i],
          k,
        ),
      ),
      setting("Размер", "meter", meters),
      setting("Тоника", "key", keys),
      setting("Лад", "mode", [
        "Мажор",
        "Минор",
        "Дорийский",
        "Лидийский",
        "Миксолидийский",
      ]),
    ) +
    "<p>Выбери настроение и нажми «Играть». В разделе «Партии» можно попросить басиста добавить слэп. «Сохранить» создаёт отдельную версию.</p>"
  );
}
function solo(p) {
  change(() => {
    let b = block(4 + family(p.i));
    b.who = p.id;
    bi = locationAt(cursor()) + 1;
    s.blocks.splice(bi, 0, b);
    generate(s, null, b);
  });
  run(sc.starts[bi]);
}
function commands() {
  let p = person(),
    f = family(p.i);
  function edit(vals) {
    if (locked()) return ui();
    change(() => {
      Object.assign(p, vals);
      generate(s, p);
    });
  }
  return (
    row(
      musician(),
      btn(
        p.lock ? "Снять фиксацию" : "Зафиксировать",
        () => change(() => (p.lock = !p.lock)),
        p.lock,
      ),
      btn("Переиграть", () => edit({ seed: id() })),
      btn("Сыграть соло", () => solo(p), "hot"),
      btn("↶ Сравнить", () => historyStep(undo, redo)),
      btn("↷ Вернуть", () => historyStep(redo, undo)),
    ) +
    row(
      btn("Активнее", () =>
        edit({ power: 95, skill: 95, imp: 85, seed: id() }),
      ),
      btn("Спокойнее", () => edit({ power: 20, skill: 10, imp: 8 })),
      btn("Мелодичнее", () => edit({ song: 100, weird: 0 })),
      btn(
        ["Вибрато", "Больше слэпа", "Тёплый тембр", "Вибрато", "Больше сбивок"][
          f
        ],
        () =>
          edit(
            [
              { vib: 96 },
              { slap: 100 },
              { tone: 2 },
              { vib: 90 },
              { fill: 100 },
            ][f],
          ),
      ),
      btn("Перегруз", () => edit({ drive: p.drive ? 0 : 68 }), !!p.drive),
      switches(p),
    ) +
    grid(
      field("Тембр", p, "tone", ["Классика", "Яркий", "Мягкий"], (v) =>
        edit({ tone: v }),
      ),
      ...[
        "skill",
        "song",
        "time",
        "imp",
        "power",
        "weird",
        "slap",
        "vib",
        "fill",
      ]
        .map((k, i) =>
          field(
            [
              "Техника",
              "Мелодичность",
              "Точность ритма",
              "Импровизация",
              "Энергия",
              "Эксперименты",
              "Слэп",
              "Вибрато",
              "Сбивки",
            ][i],
            p,
            k,
            null,
            (v) => edit({ [k]: v }),
          ),
        )
        .filter(
          (_, i) =>
            i < 6 ||
            (i === 6 && f === 1) ||
            (i === 7 && f !== 4) ||
            (i === 8 && f === 4),
        ),
    )
  );
}
function switches(p) {
  return ["mute", "solo"]
    .map((k, i) =>
      btn(
        i ? "Соло" : "Выкл",
        () => {
          p[k] = !p[k];
          mix?.update();
          persist();
          ui();
        },
        !!p[k],
      ),
    )
    .join("");
}
function channels() {
  return grid(
    ...s.team.map(
      (p) =>
        '<div class="card"><b>' +
        esc(p.name) +
        "</b> · " +
        instruments[p.i] +
        '<meter value="0"></meter>' +
        row(switches(p)) +
        ["vol", "pan", "eq", "verb", "echo", "chorus", "comp", "drive"]
          .map(
            (k, i) =>
              "<label>" +
              [
                "Громкость",
                "Панорама",
                "Высокие",
                "Пространство",
                "Эхо",
                "Хорус",
                "Компрессия",
                "Перегруз",
              ][i] +
              '<input type="range" value="' +
              p[k] +
              '" ' +
              action((e) => {
                p[k] = +e.target.value;
                mix?.update();
                persist();
              }) +
              "></label>",
          )
          .join("") +
        "</div>",
    ),
  );
}
document.oninput = (e) => {
  if (e.target.matches(".card input[type=range][data-act]"))
    handlers[e.target.dataset.act](e);
};
function arrange() {
  let b = section();
  function shift(d) {
    let j = bi + d;
    if (!s.blocks[j]) return;
    change(() => {
      s.blocks.splice(bi, 1);
      s.blocks.splice(j, 0, b);
      bi = j;
    });
  }
  function insert(a) {
    change(() => {
      s.blocks.splice(++bi, 0, a);
      if (!Object.keys(a.tracks).length) generate(s, null, a);
    });
  }
  let tracks =
    '<div class="scroll"><div class="track">' +
    btn("＋ Масштаб", () => {
      zoom = zoom === 2 ? 0.65 : zoom + 0.25;
      ui();
    }) +
    s.blocks
      .map((a, j) =>
        btn(
          parts[a.k] + " · " + a.n,
          () => {
            bi = j;
            bar = 0;
            ui();
          },
          j === bi,
          'style="width:' + Math.max(99, a.n * 29 * zoom) + 'px"',
        ),
      )
      .join("") +
    "</div>" +
    s.team
      .map(
        (p, i) =>
          '<div class="track">' +
          btn(p.name, () => {
            pi = i;
            tab = 1;
            ui();
          }) +
          s.blocks
            .map((a, j) =>
              btn(
                "▥  " + a.tracks[p.id].length + " нот",
                () => {
                  pi = i;
                  bi = j;
                  bar = 0;
                  tab = 3;
                  ui();
                },
                "clip " + (bi === j ? "on" : ""),
                'style="--c:' +
                  ["#ff987f", "#65efd3", "#f9d376", "#b697ff"][i % 4] +
                  ";width:" +
                  Math.max(99, a.n * 29 * zoom) +
                  'px"',
              ),
            )
            .join("") +
          "</div>",
      )
      .join("") +
    "</div>";
  return (
    row(
      btn("▶ Отсюда", () => run(sc.starts[bi])),
      btn("↻ Цикл", () => run(sc.starts[bi], true), loop),
      select(
        ["＋ Добавить блок", ...parts],
        0,
        (k) => k && insert(block(k - 1)),
      ),
      btn("Копия", () => insert(copy(b))),
      btn("←", () => shift(-1)),
      btn("→", () => shift(1)),
      btn("Удалить", () => {
        if (s.blocks.length > 1)
          change(() => {
            s.blocks.splice(bi, 1);
            bi = Math.max(0, bi - 1);
          });
      }),
      btn("↶", () => historyStep(undo, redo)),
    ) +
    tracks +
    row(
      "<b>" + parts[b.k] + "</b>",
      select(
        Array.from({ length: 32 }, (_, i) => i + 1 + " такт."),
        b.n - 1,
        (v) => {
          if (s.team.some((p) => p.lock))
            return (toast("Сними фиксацию"), ui());
          change(() => {
            b.n = v + 1;
            generate(s, null, b);
          });
        },
      ),
      btn("Переиграть блок", () =>
        change(() => {
          b.seed = id();
          b.dynamics = [0.82, 1, 1.14, 0.94][j % 4];
          generate(s, null, b);
        }),
      ),
      btn("Ноты →", () => {
        tab = 3;
        ui();
      }),
    )
  );
}
function roll() {
  let p = person(),
    b = section(),
    size = steps(s);
  bar = Math.min(bar, b.n - 1);
  let a = b.tracks[p.id],
    dr = p.i >= 10,
    offset = bar * size,
    h = harmony(s, b, bar),
    pitches = dr
      ? [46, 42, 38, 36, 47, 45, 41, 63, 64]
      : Array.from({ length: 24 }, (_, j) => oct * 12 + 35 - j);
  let inBar = (e) => e.t >= offset && e.t < offset + size;
  async function sound(n, save) {
    ctx = await unlock();
    let e = { n, t: 0, l: length, v: 1, art: "normal", i: pi };
    if (!mix && !preview) preview = mixer(ctx, s);
    (mix || preview).play(e, ctx.currentTime);
    if (save && !locked()) {
      let t = playing ? cursor() : sc.starts[bi] + offset,
        j = locationAt(t),
        a = s.blocks[j];
      remember();
      a.tracks[p.id].push({
        ...e,
        t: Math.min(a.n * size - 1, Math.round(t - sc.starts[j])),
      });
      sc = score(s);
      index = sc.events.findIndex((e) => e.t > cursor() + 0.21 / sec(s));
      if (index < 0) index = sc.events.length;
      persist();
      ui();
    }
  }
  let smart = dr ? pitches : [0, 1, 2, 4, 5, 6, 8, 9];
  function smartKey(n) {
    if (dr) return n;
    let t = cursor(),
      j = locationAt(t);
    return (
      (playing
        ? harmony(s, s.blocks[j], Math.floor((t - sc.starts[j]) / size))
        : h
      ).at(n) + 12
    );
  }
  let gridHTML = pitches
    .map((n, j) => {
      let notes = a.filter((e) => inBar(e) && e.n === n);
      return (
        "<span>" +
        (dr
          ? [
              "Откр.",
              "Хэт",
              "Малый",
              "Бочка",
              "Том 1",
              "Том 2",
              "Том 3",
              "Конга",
              "Бонго",
            ][j]
          : keys[n % 12] + (Math.floor(n / 12) - 1)) +
        "</span>" +
        Array.from({ length: size }, (_, i) => {
          let note = notes.find((e) => Math.round(e.t - offset) === i),
            tail = notes.some(
              (e) => e.t < offset + i && e.t + e.l > offset + i,
            );
          return btn(
            "",
            () => {
              if (locked()) return;
              change(() => {
                if (note) a.splice(a.indexOf(note), 1);
                else
                  a.push({
                    n,
                    t: i + offset,
                    l: Math.min(length, size - i),
                    v: 0.86,
                    art: "normal",
                  });
              });
              if (!note) sound(n);
            },
            note ? "note" : tail ? "tail" : "",
            'aria-label="' + n + " / " + (i + 1) + '"',
          );
        }).join("")
      );
    })
    .join("");
  return (
    row(
      musician(),
      select(
        s.blocks.map((x, j) => j + 1 + " · " + parts[x.k]),
        bi,
        (i) => {
          bi = i;
          bar = 0;
          ui();
        },
      ),
      select(
        Array.from({ length: b.n }, (_, i) => "Такт " + (i + 1)),
        bar,
        (j) => {
          bar = j;
          ui();
        },
      ),
      btn("↻ Блок", () => run(sc.starts[bi], true)),
      btn("↶", () => historyStep(undo, redo)),
      btn("Развернуть", () => document.body.classList.toggle("big")),
    ) +
    row(
      "Аккорд",
      select(
        Array.from(
          { length: 7 },
          (_, i) => harmony(s, { ...b, chords: { [bar]: i } }, bar).label,
        ),
        b.chords[bar] ??
          Array.from({ length: 7 }, (_, i) => i).find(
            (i) =>
              harmony(s, { ...b, chords: { [bar]: i } }, bar).root === h.root,
          ),
        (v) =>
          change(() => {
            b.chords[bar] = v;
            generate(s, null, b);
          }),
      ),
      btn(
        "Копировать такт",
        () =>
          (clip = copy(a.filter(inBar)).map((e) => ({
            ...e,
            t: e.t - offset,
          }))),
      ),
      btn(
        "Вставить",
        () =>
          clip &&
          !locked() &&
          change(
            () =>
              (b.tracks[p.id] = a
                .filter((e) => !inBar(e))
                .concat(
                  clip
                    .filter((e) => e.t < size)
                    .map((e) => ({ ...e, t: e.t + offset })),
                )),
          ),
      ),
      btn(
        "Выровнять",
        () =>
          !locked() &&
          change(() => a.filter(inBar).forEach((e) => (e.t = Math.round(e.t)))),
      ),
      btn(
        "Очистить",
        () =>
          !locked() &&
          change(() => (b.tracks[p.id] = a.filter((e) => !inBar(e)))),
      ),
    ) +
    row(
      btn(
        "● Запись",
        () => {
          record = !record;
          if (record && !playing) run(sc.starts[bi], true);
          ui();
        },
        record ? "hot" : "",
      ),
      '<div class="keys">' +
        smart
          .map((n) =>
            btn(dr ? n : "♪ " + (smart.indexOf(n) + 1), () =>
              sound(smartKey(n), record),
            ),
          )
          .join("") +
        "</div>",
    ) +
    row(
      "Длина ноты",
      select(
        [1, 2, 4, 6, 8, 12, 16].map((x) => x + "/16"),
        [1, 2, 4, 6, 8, 12, 16].indexOf(length),
        (j) => {
          length = [1, 2, 4, 6, 8, 12, 16][j];
          ui();
        },
      ),
      dr
        ? ""
        : select(
            ["Октава 1", "Октава 2", "Октава 3", "Октава 4", "Октава 5"],
            oct - 1,
            (j) => {
              oct = j + 1;
              ui();
            },
          ),
    ) +
    '<p>Нажми на ячейку, чтобы добавить или убрать ноту. Для замены выбери новую длину и поставь ноту заново. При записи клавиши следуют текущему аккорду.</p><div class="scroll"><div class="roll" style="grid-template-columns:52px repeat(' +
    size +
    ',27px)">' +
    gridHTML +
    "</div></div>"
  );
}
function groupPanel() {
  let p = person();
  function add(q) {
    if (s.team.length >= 8) return toast("В группе уже восемь музыкантов");
    change(
      () => {
        q.id = id();
        q.lock = false;
        pi = s.team.push(q) - 1;
        generate(s, q);
      },
      { model: true },
    );
  }
  function store() {
    let j = D.people.findIndex((a) => a.id === p.id);
    if (j < 0) D.people.push(copy(p));
    else D.people[j] = copy(p);
    persist();
    toast("Музыкант в коллекции");
    ui();
  }
  function prop(n, k, opts) {
    return field(n, p, k, opts, (v) => {
      if (k === "i" && locked()) return ui();
      change(
        () => {
          p[k] = v;
          if (k === "i") generate(s, p);
        },
        { model: true },
      );
    });
  }
  return (
    row(
      musician(),
      btn("＋ Участник", () => add(player(5, s.team.length)), "go"),
      btn("В коллекцию", store),
      select(
        ["Из коллекции…", ...D.people.map((q) => q.name + " " + q.last)],
        0,
        (v) => v && add(copy(D.people[v - 1])),
      ),
      btn("Убрать", () => {
        if (s.team.length > 1) {
          store();
          change(
            () => {
              s.team.splice(pi, 1);
              pi = 0;
            },
            { model: true },
          );
        }
      }),
      btn("Случайный облик", () =>
        change(
          () => {
            for (let k of [
              "face",
              "eyes",
              "nose",
              "mouth",
              "brow",
              "beard",
              "glasses",
              "extra",
              "outfit",
            ])
              p[k] = id() % 3;
            p.hair = id() % 5;
            p.shirt = "#" + (id() % 16777216).toString(16).padStart(6, "0");
            p.dye = ["#19172b", "#994e36", "#ebac47", "#4c2b5e"][id() % 4];
            p.height = id() % 100;
            p.body = id() % 100;
          },
          { model: true },
        ),
      ),
    ) +
    grid(
      field("Группа", s, "band"),
      prop("Имя", "name"),
      prop("Фамилия", "last"),
      prop("Инструмент", "i", instruments),
      prop("Пол", "gender", ["Женский", "Мужской"]),
      prop("Лицо", "face", ["Круглое", "Овал", "Широкое"]),
      prop("Кожа", "skin"),
      prop("Глаза", "eyes", ["Круглые", "Прищур", "Большие"]),
      prop("Цвет глаз", "iris"),
      prop("Брови", "brow", ["Мягкие", "Прямые", "Густые"]),
      prop("Нос", "nose", ["Маленький", "Средний", "Крупный"]),
      prop("Рот", "mouth", ["Улыбка", "Прямой", "Открытый"]),
      prop("Причёска", "hair", [
        "Чёлка",
        "Длинные",
        "Кудри",
        "Пучок",
        "Без волос",
      ]),
      prop("Волосы", "dye"),
      prop("Борода", "beard", ["Нет", "Усы", "Борода"]),
      prop("Очки", "glasses", ["Нет", "Круглые", "Тёмные"]),
      prop("Рост", "height"),
      prop("Телосложение", "body"),
      prop("Одежда", "outfit", ["Футболка", "Жакет", "Полоска"]),
      prop("Цвет одежды", "shirt"),
      prop("Обувь", "shoes"),
      prop("Аксессуар", "extra", ["Нет", "Кулон", "Серьги"]),
    )
  );
}
function download(name, data, type = "application/octet-stream") {
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    data instanceof Blob ? data : new Blob([data], { type }),
  );
  a.download = name.replace(/[\\/:*?"<>|]/g, "-");
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
async function wav(track = false) {
  let song = copy(s);
  if (track) {
    song.team = [song.team[pi]];
    song.team[0].mute = false;
  }
  toast("Сведение WAV…");
  try {
    download(
      song.title + (track ? " " + person().name : "") + ".wav",
      await render(song),
      "audio/wav",
    );
    toast("WAV готов");
  } catch {
    toast("Не хватило памяти. Сохрани короткий фрагмент.");
  }
}
async function importFile(file) {
  try {
    let data = JSON.parse(await file.text()),
      a = data.s || data;
    if (
      !a.team.length ||
      a.team.length > 8 ||
      !a.blocks.length ||
      !steps(a) ||
      !(a.bpm >= 55 && a.bpm <= 195) ||
      !a.blocks.every(
        (b) =>
          b.n > 0 &&
          b.n <= 32 &&
          parts[b.k] &&
          a.team.every(
            (p) => instruments[p.i] && Array.isArray(b.tracks[p.id]),
          ),
      )
    )
      throw Error();
    score(a);
    if (data.s) {
      if (!confirm("Заменить коллекцию резервной копией?")) return;
      for (let l of data.live) {
        if (!/^data:(audio|video)\//.test(l.blob)) throw Error();
        let r = await fetch(l.blob);
        l.blob = await r.blob();
      }
      D = data;
    }
    remember();
    loadSong(a);
    toast("Проект открыт");
  } catch {
    toast("Не удалось прочитать файл проекта");
  }
}
const dataURL = (blob) =>
  new Promise((resolve) => {
    let f = new FileReader();
    f.onload = () => resolve(f.result);
    f.readAsDataURL(blob);
  });
async function backup() {
  let d = copy(D);
  for (let l of d.live) l.blob = await dataURL(l.blob);
  download("Tokyo86.json", JSON.stringify(d), "application/json");
}
function saveTail(seconds) {
  let end = cursor() || sc.total,
    size = steps(s),
    from = Math.max(0, Math.floor((end - seconds / sec(s)) / size)),
    to = Math.ceil(end / size),
    song = copy(s);
  song.title = "Джем · " + time(end * sec(s));
  song.blocks = [];
  s.blocks.forEach((b, j) => {
    let start = sc.starts[j] / size,
      l = Math.max(0, from - start),
      r = Math.min(b.n, to - start);
    if (r <= l) return;
    let a = copy(b);
    a.n = r - l;
    a.chords = {};
    for (let k = l; k < r; k++)
      a.chords[k - l] = Array.from({ length: 7 }, (_, i) => i).find(
        (i) =>
          harmony(s, { ...b, chords: { [k]: i } }, k).root ===
          harmony(s, b, k).root,
      );
    for (let p of s.team)
      a.tracks[p.id] = b.tracks[p.id]
        .filter((e) => e.t >= l * size && e.t < r * size)
        .map((e) => ({ ...e, t: e.t - l * size }));
    song.blocks.push(a);
  });
  D.songs.push(song);
  persist();
  ui();
  toast("Фрагмент добавлен в фонотеку");
}
function files() {
  return (
    row(
      btn("WAV · весь трек", () => wav(), "go"),
      btn("WAV · партия", () => wav(true)),
      musician(),
      btn("MIDI", () => download(s.title + ".mid", midi(s), "audio/midi")),
      btn("Проект", () => download(s.title + ".json", JSON.stringify(s))),
      btn("Резервная копия", backup),
      upload("Открыть файл", importFile, ".json"),
    ) +
    row(
      "Сохранить последние такты",
      ...[30, 60, 120].map((t) => btn("≈ " + t + " с", () => saveTail(t))),
    ) +
    "<h3>Фонотека</h3>" +
    grid(
      ...D.songs.map(
        (a, i) =>
          '<div class="card"><b>' +
          esc(a.title) +
          "</b><p>№ " +
          (i + 1) +
          " · " +
          esc(a.band) +
          " · " +
          time(score(a).total * sec(a)) +
          "</p>" +
          row(
            btn("Открыть", () => {
              remember();
              loadSong(a);
            }),
            btn("▶", () => playList([a])),
            btn("＋ В список", () => addTrack(i)),
          ) +
          "</div>",
      ),
    )
  );
}
function addTrack(i) {
  D.list.push(i);
  persist();
  ui();
  toast("Трек добавлен в сет-лист и черновик альбома");
}
function playlist() {
  let list = D.list.map((i) => D.songs[i]);
  return (
    row(
      select(
        ["＋ Из фонотеки", ...D.songs.map((a, i) => i + 1 + " · " + a.title)],
        0,
        (v) => v && addTrack(v - 1),
      ),
      btn("＋ Текущий трек", () => {
        D.songs.push(copy(s));
        addTrack(D.songs.length - 1);
      }),
      btn("▶ Весь список", () => playList(list), "go"),
      time(list.reduce((t, a) => t + score(a).total * sec(a), 0)),
    ) +
    list
      .map((a, j) =>
        row(
          esc(j + 1 + ". " + a.title),
          btn("↑", () => {
            if (j) D.list.splice(j - 1, 0, ...D.list.splice(j, 1));
            persist();
            ui();
          }),
          btn("↓", () => {
            D.list.splice(j + 1, 0, ...D.list.splice(j, 1));
            persist();
            ui();
          }),
          btn("×", () => {
            D.list.splice(j, 1);
            persist();
            ui();
          }),
        ),
      )
      .join("")
  );
}
async function tape() {
  if (rec) {
    rec.stop();
    rec = null;
    ui();
    return;
  }
  ctx = await unlock();
  stream = ctx.createMediaStreamDestination();
  mix?.out.connect(stream);
  let chunks = [],
    name = s.band + " Live " + (D.live.length + 1),
    r = (rec = new MediaRecorder(stream.stream));
  r.ondataavailable = (e) => chunks.push(e.data);
  r.onstop = () => {
    D.live.push({ name, blob: new Blob(chunks, { type: r.mimeType }) });
    stream = null;
    persist();
    ui();
    toast("Запись в дискографии");
  };
  r.start();
  ui();
}
function concert() {
  return (
    row(
      select(
        ["Клуб", "Летняя сцена", "Концертный зал", "Телестудия", "Фестиваль"],
        D.venue - 1,
        (i) => {
          D.venue = i + 1;
          persist();
          redraw();
        },
      ),
      select(["Розовый", "Лазурь", "Янтарь", "Фиолетовый"], D.light, (i) => {
        D.light = i;
        persist();
        redraw();
      }),
      btn("На весь экран", () => {
        document.body.classList.add("full");
        document.documentElement.requestFullscreen?.().catch(() => {});
      }),
      btn(rec ? "■ Закончить запись" : "● Запись", tape, "hot"),
    ) +
    row(
      musician(),
      btn("Соло", () => solo(person())),
      btn("Повторить часть", () =>
        change(() => {
          let j = locationAt(cursor());
          s.blocks.splice(j + 1, 0, copy(s.blocks[j]));
        }),
      ),
      btn("Джем", beginJam),
      btn("− 5", () => change(() => (s.bpm = Math.max(55, s.bpm - 5)))),
      btn("+ 5", () => change(() => (s.bpm = Math.min(195, s.bpm + 5)))),
    ) +
    "<h3>Сет-лист</h3>" +
    playlist() +
    commands()
  );
}
const fonts = ["Arial", "Georgia", "monospace"];
function paint() {
  let c = $("#cover");
  if (!c) return;
  let g = c.getContext("2d");
  g.fillStyle = D.paper;
  g.fillRect(0, 0, 900, 900);
  function title() {
    g.fillStyle = D.ink;
    g.font = "bold italic 91px " + fonts[D.font];
    g.fillText(D.album, 48, 122, 802);
    g.font = "bold 41px " + fonts[D.font];
    g.fillText(s.band + "   /   " + D.year, 48, 843, 803);
  }
  if (D.art) {
    let img = new Image();
    img.onload = () => {
      g.drawImage(img, 34, 168, 832, 587);
      title();
    };
    img.src = D.art;
  } else {
    g.fillStyle = D.ink;
    g.beginPath();
    g.arc(450, 451, 279, 0, 7);
    g.fill();
    g.fillStyle = D.paper;
    for (let i = 0; i < 15; i++) g.fillRect(100, 409 + i * 22, 700, i + 4);
    title();
  }
}
async function albumZip(a) {
  toast("Сведение альбома…");
  let data = {
    "cover.png": new Uint8Array(await (await fetch(a.cover)).arrayBuffer()),
    "album.json": strToU8(JSON.stringify(a)),
  };
  try {
    for (let [i, x] of a.tracks.entries())
      data[i + 1 + ".wav"] = await render(x);
    if (a.live != null) {
      let b = D.live[a.live].blob;
      data["live." + ext(b)] = new Uint8Array(await b.arrayBuffer());
    }
    download(a.name + ".zip", zipSync(data, { level: 0 }), "application/zip");
    toast("Альбом готов");
  } catch {
    toast("Ошибка сведения. Попробуй экспорт треков по одному");
  }
}
function release(live) {
  if (live == null && !D.list.length) return toast("Добавь треки");
  D.albums.push({
    name: D.album,
    band: s.band,
    year: D.year,
    format: D.format,
    tracks: live == null ? copy(D.list.map((i) => D.songs[i])) : [],
    live,
    cover: $("#cover").toDataURL(),
  });
  persist();
  ui();
  toast("Альбом выпущен");
}
const ext = (b) => (b.type.includes("mp4") ? "m4a" : "webm");
function listen(i) {
  halt();
  liveAudio.src = URL.createObjectURL(D.live[i].blob);
  liveAudio.play();
}
function disc() {
  return (
    '<div class="album"><canvas width="900" height="900" id="cover"></canvas><div>' +
    grid(
      field("Альбом", D, "album"),
      field("Группа", s, "band"),
      field("Год", D, "year"),
      field("Носитель", D, "format", ["Винил", "CD"]),
      field("Шрифт", D, "font", fonts),
      field("Фон", D, "paper"),
      field("Текст", D, "ink"),
    ) +
    "<br>" +
    row(
      btn("Фото группы", () => {
        D.art = $("#stage").toDataURL("image/jpeg", 0.88);
        persist();
        paint();
      }),
      upload(
        "Картинка",
        async (f) => {
          D.art = await dataURL(f);
          persist();
          paint();
        },
        "image/*",
      ),
      btn("Сброс", () => {
        D.art = "";
        paint();
        persist();
      }),
      btn("PNG", () =>
        $("#cover").toBlob((b) => download(D.album + ".png", b)),
      ),
      btn("Выпустить", () => release(), "hot"),
    ) +
    playlist() +
    "</div></div>" +
    "<h3>Концертные записи</h3>" +
    D.live
      .map((a, i) =>
        row(
          esc(a.name),
          btn("▶", () => listen(i)),
          btn("Выпустить Live", () => release(i)),
          btn("Скачать", () => download(a.name + "." + ext(a.blob), a.blob)),
        ),
      )
      .join("") +
    "<h3>Коллекция</h3>" +
    grid(
      ...D.albums.map(
        (a) =>
          '<div class="card"><img src="' +
          esc(a.cover) +
          '"><h3>' +
          esc(a.name) +
          "</h3><p>" +
          esc(a.band + " · " + a.year + " · " + (a.format ? "CD" : "LP")) +
          "</p>" +
          a.tracks.map((t) => esc(t.title)).join("<br>") +
          row(
            btn("▶ Слушать", () =>
              a.live != null ? listen(a.live) : playList(a.tracks),
            ),
            btn("ZIP", () => albumZip(a)),
          ) +
          "</div>",
      ),
    )
  );
}
function ui(reset = false) {
  let article = $("article"),
    y = reset ? 0 : article.scrollTop,
    x = [...article.querySelectorAll(".scroll")].map((e) => e.scrollLeft);
  handlers = [];
  $("#nav").innerHTML = ["Студия", "Группа", "Концерты", "Дискография"]
    .map((t, i) =>
      btn(
        t,
        () => {
          page = i;
          cam = i === 1 ? 1 : 0;
          document.body.className = "";
          redraw();
          ui(true);
        },
        page === i,
      ),
    )
    .join("");
  $("#cam").innerHTML =
    select(["Общий план", "Музыкант", "Свободная", "Кино"], cam, (i) => {
      cam = i;
      stage?.view(i, pi);
      ui();
    }) +
    btn(D.quality ? "HD" : "SD", () => {
      D.quality = 1 - D.quality;
      persist();
      redraw();
      ui();
    });
  $("#song").innerHTML =
    esc(s.title) +
    "<small>" +
    esc(s.band) +
    " · " +
    time(sc.total * sec(s)) +
    "</small>";
  $("#tabs").style.display = page ? "none" : "flex";
  $("#tabs").innerHTML = [
    "Создание",
    "Партии",
    "Аранжировка",
    "Ноты",
    "Микшер",
    "Фонотека и экспорт",
  ]
    .map((t, i) =>
      btn(
        t,
        () => {
          tab = i;
          document.body.classList.remove("big");
          ui(true);
        },
        i === tab,
      ),
    )
    .join("");
  article.innerHTML = (
    page
      ? [null, groupPanel, concert, disc][page]
      : [compose, commands, arrange, roll, channels, files][tab]
  )();
  article.scrollTop = y;
  article
    .querySelectorAll(".scroll")
    .forEach((a, i) => (a.scrollLeft = x[i] || 0));
  paint();
}
ui();
requestAnimationFrame(frame);
import("./stage")
  .then((m) => {
    stage = m;
    redraw();
  })
  .catch((e) => {
    console.error(e);
    toast("3D недоступно. Проверь WebGL 2");
  });
if (import.meta.env.PROD)
  navigator.serviceWorker
    ?.register("./sw.js")
    .catch(() => toast("Офлайн-режим недоступен. Студия работает онлайн."));
