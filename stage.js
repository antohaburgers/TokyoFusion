import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { rand, family } from "./music";
const canvas = document.querySelector("#stage"),
  renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    preserveDrawingBuffer: true,
  }),
  camera = new T.PerspectiveCamera(36, 1, 0.05, 110);
renderer.outputColorSpace = T.SRGBColorSpace;
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 20, 13),
  tube = new T.CylinderGeometry(1, 1, 1, 20),
  ring = new T.TorusGeometry(1, 0.09, 7, 24),
  mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 });
let scene,
  actors = [],
  crowd = [],
  beam,
  focus = 0,
  mode = 0,
  angle = 0,
  zoom = 1,
  drag,
  live,
  low,
  last = 0,
  glow = 0,
  light = 0;
export function view(v, i = 0) {
  mode = v;
  focus = i;
  angle = 0;
  zoom = 1;
}
canvas.onpointerdown = (e) => {
  drag = e.clientX;
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = (e) => {
  if (drag != null) {
    angle += (e.clientX - drag) * 0.011;
    drag = e.clientX;
    if (!mode) mode = 2;
  }
};
canvas.onpointerup = canvas.onpointercancel = () => (drag = null);
canvas.onwheel = (e) => {
  zoom = Math.min(2, Math.max(0.5, zoom + e.deltaY * 0.001));
};
function group(parent, x = 0, y = 0, z = 0) {
  let a = new T.Group();
  a.position.set(x, y, z);
  parent.add(a);
  a.bits = [];
  return a;
}
function part(o, g, col, x, y, z, w, h, d, r = 0, rx = 0) {
  let a = g.clone(),
    c = new T.Color(col),
    arr = [];
  a.scale(w, h, d);
  a.rotateX(rx);
  a.rotateZ(r);
  a.translate(x, y, z);
  for (let i = 0; i < a.attributes.position.count; i++) arr.push(c.r, c.g, c.b);
  a.setAttribute("color", new T.Float32BufferAttribute(arr, 3));
  o.bits.push(a);
}
const box = (o, ...args) => part(o, cube, ...args),
  orb = (o, ...args) => part(o, ball, ...args),
  rod = (o, ...args) => part(o, tube, ...args);
function bake(o) {
  if (o.bits.length) {
    o.add(new T.Mesh(mergeGeometries(o.bits), mat));
    o.bits.forEach((b) => b.dispose());
    o.bits = [];
  }
}
const ink = 0x211c36,
  ivory = 0xfff1cc,
  gold = 0xffb93c,
  steel = 0x99a9c2;
function actor(p, x, z) {
  let root = group(scene, x, 0, z),
    body = group(root, 0, 0.92),
    head = group(body, 0, 0.94),
    f = family(p.i);
  root.rotation.y = -x * 0.09;
  root.scale.setScalar(0.9 + p.height * 0.002);
  let w = 0.25 + 0.002 * p.body;
  for (let d of [-1, 1]) {
    rod(root, ink, d * 0.16, 0.39, 0, 0.126, 0.65, 0.13);
    orb(root, p.shoes, d * 0.17, 0.112, 0.062, 0.157, 0.115, 0.23);
    orb(head, p.skin, d * 0.51, 0, 0, 0.105, 0.139, 0.09);
  }
  orb(body, p.shirt, 0, 0.1, 0, w, 0.49, 0.25);
  if (p.outfit === 1) box(body, ivory, 0, 0.13, 0.242, 0.14, 0.56, 0.035);
  if (p.outfit === 2)
    for (let y of [0.05, 0.17, 0.29])
      box(body, ink, 0, y, 0.235, w * 1.52, 0.04, 0.028);
  if (p.extra === 1) box(body, gold, 0, 0.23, 0.27, 0.11, 0.14, 0.04);
  head.scale.set([1, 0.88, 1.08][p.face], [1, 1.07, 0.91][p.face], 1);
  orb(head, p.skin, 0, 0, 0, 0.54, 0.56, 0.49);
  let hair = p.dye;
  if (p.hair !== 4) {
    orb(head, hair, 0, 0.283, -0.072, 0.596, 0.417, 0.512);
    for (let d of [-1, 1])
      orb(
        head,
        hair,
        d * 0.49,
        p.hair === 1 ? -0.08 : 0.22,
        -0.08,
        0.12,
        p.hair === 1 ? 0.58 : 0.31,
        0.34,
      );
    if (p.hair === 2)
      for (let j = -3; j <= 3; j++)
        orb(head, hair, j * 0.16, 0.48 - 0.02 * j * j, 0.17, 0.2, 0.2, 0.24);
    else orb(head, hair, -0.157, 0.405, 0.302, 0.39, 0.148, 0.18, 0.38);
    if (p.hair === 3) orb(head, hair, 0.21, 0.65, -0.08, 0.28, 0.28, 0.27);
  }
  for (let d of [-1, 1]) {
    let X = d * 0.203;
    orb(
      head,
      p.iris,
      X,
      0.006,
      0.452,
      0.059,
      [0.088, 0.032, 0.113][p.eyes],
      0.027,
    );
    orb(head, ivory, X - 0.012, 0.036, 0.478, 0.016, 0.018, 0.009);
    orb(
      head,
      hair,
      X,
      0.157,
      0.448,
      0.096,
      0.018 + p.brow * 0.008,
      0.018,
      d * (p.brow - 1) * 0.23,
    );
    orb(head, 0xf58176, d * 0.304, -0.101, 0.392, 0.071, 0.028, 0.024);
    if (p.gender === 0)
      box(head, ink, X + d * 0.047, 0.06, 0.467, 0.06, 0.015, 0.013, d * 0.4);
    if (p.glasses)
      part(
        head,
        p.glasses === 1 ? ring : ball,
        ink,
        X,
        0.01,
        0.49,
        0.15,
        0.123,
        p.glasses === 1 ? 0.15 : 0.033,
      );
    if (p.extra === 2)
      orb(head, gold, d * 0.546, -0.127, 0.075, 0.043, 0.08, 0.05);
  }
  if (p.glasses) box(head, ink, 0, 0.015, 0.49, 0.13, 0.025, 0.02);
  orb(head, p.skin, 0, -0.071, 0.485, 0.041 + p.nose * 0.018, 0.047, 0.061);
  if (p.beard === 2) orb(head, hair, 0, -0.364, 0.247, 0.346, 0.192, 0.15);
  if (p.beard)
    for (let d of [-1, 1])
      orb(head, hair, d * 0.071, -0.147, 0.47, 0.093, 0.028, 0.021, -d * 0.2);
  for (let d of [-1, 1])
    orb(
      head,
      ink,
      d * 0.043,
      -0.222,
      0.449,
      0.057,
      p.mouth === 2 ? 0.049 : 0.015,
      0.015,
      d * (p.mouth === 1 ? 0 : 0.32),
    );
  let hands = [-1, 1].map((d) => {
    let arm = group(body, d * w * 0.91, 0.26, 0);
    orb(arm, p.shirt, 0, -0.086, 0.1, 0.117, 0.18, 0.135);
    orb(arm, p.skin, 0, -0.177, 0.301, 0.091, 0.101, 0.224, -0.06);
    orb(arm, p.skin, 0, -0.168, 0.499, 0.104, 0.104, 0.105);
    if (f === 4)
      rod(arm, ivory, 0, 0.014, 0.61, 0.018, 0.55, 0.018, -d * 0.31, 0.47);
    bake(arm);
    return arm;
  });
  if (f < 2) {
    let g = group(body, -0.14, -0.058, 0.362);
    g.rotation.z = 0.36;
    let col = [0x08b99f, 0xe68c3c, 0xfe335b, 0x732ce0][p.i];
    orb(g, col, -0.151, 0, 0, 0.36, 0.307, 0.083);
    orb(g, col, 0.128, 0, 0, 0.193, 0.235, 0.081);
    orb(g, p.i === 1 ? ink : ivory, -0.044, 0.013, 0.067, 0.153, 0.143, 0.024);
    box(g, 0x502832, 0.624, 0, 0, 1.12, 0.119, 0.078);
    box(g, col, 1.23, 0, 0, 0.25, 0.167, 0.081);
    for (let j = 0; j < 13; j++)
      box(g, steel, 0.232 + 0.07 * j, 0, 0.046, 0.008, 0.113, 0.008);
    for (let d of [-1, 0, 1])
      box(g, ivory, 0.454, d * 0.027, 0.098, 1.54, 0.006, 0.005);
    box(g, ink, -0.246, 0, 0.088, 0.071, 0.2, 0.022);
    bake(g);
  } else if (f === 2) {
    box(root, 0xbb263d, 0, 0.884, 0.6, 1.73, 0.19, 0.531);
    for (let j = -10; j <= 10; j++) {
      box(root, ivory, j * 0.076, 1, 0.62, 0.07, 0.07, 0.367);
      if (j % 3)
        box(root, ink, j * 0.076 + 0.035, 1.044, 0.53, 0.041, 0.066, 0.19);
    }
    for (let d of [-1, 1])
      box(root, ink, 0, 0.46, 0.58, 0.064, 1.57, 0.081, d * 0.961);
  } else if (f === 3) {
    rod(body, gold, 0.04, 0.084, 0.524, 0.043, 0.6, 0.043, 0.15, -0.31);
    orb(body, gold, 0.105, -0.162, 0.694, 0.131, 0.115, 0.161);
    rod(body, gold, 0.15, -0.027, 0.761, 0.131, 0.26, 0.131, -0.25);
    orb(body, ink, 0.15, 0.108, 0.761, 0.117, 0.012, 0.117);
  } else {
    rod(root, ink, 0, 0.4, 0.685, 0.4, 0.45, 0.4, 0, Math.PI / 2);
    orb(root, ivory, 0, 0.401, 0.919, 0.192, 0.192, 0.01);
    for (let d of [-1, 1]) {
      rod(root, p.shirt, d * 0.437, 0.811, 0.58, 0.244, 0.326, 0.244);
      rod(root, ivory, d * 0.437, 0.98, 0.58, 0.253, 0.03, 0.253);
      rod(root, steel, d * 0.76, 0.69, 0.37, 0.017, 1.38, 0.017);
      orb(root, gold, d * 0.76, 1.33, 0.37, 0.34, 0.029, 0.34, d * 0.14);
    }
  }
  orb(root, 0x392136, 0, 0.009, 0, 0.66, 0.01, 0.48);
  [root, body, head].forEach(bake);
  return { root, body, head, hands, f, hits: [] };
}
function skyline(o, v) {
  let c = document.createElement("canvas");
  c.width = 1536;
  c.height = 640;
  let ctx = c.getContext("2d"),
    R = rand(86),
    g = ctx.createLinearGradient(0, 0, 0, 615);
  [v === 4 ? "#19aef1" : "#342875", "#ae5496", "#ff8271", "#ffd693"].forEach(
    (a, i) => g.addColorStop(i / 3, a),
  );
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1536, 640);
  ctx.fillStyle = "#ffedb3";
  ctx.beginPath();
  ctx.arc(1030, 322, 135, 0, 7);
  ctx.fill();
  for (let j = 0; j < 9; j++) {
    ctx.fillStyle = "#ff9679";
    ctx.fillRect(884, 346 + j * 14, 290, j + 1);
  }
  for (let i = 0; i < 38; i++) {
    ctx.fillStyle = "#ffeece55";
    ctx.fillRect(R() * 1536, 130 + R() * 250, 30 + R() * 180, 1 + R() * 5);
  }
  for (let l = 0; l < 3; l++)
    for (let x = 0; x < 1536;) {
      let w = 18 + R() * 76,
        y = 400 + l * 80 - R() * 113;
      ctx.fillStyle = ["#a25783", "#633d77", "#302957"][l];
      ctx.fillRect(x, y, w, 640);
      for (let i = x + 7; i < x + w - 6; i += 10)
        for (let j = y + 8; j < 640; j += 13)
          if (R() > 0.63) {
            ctx.fillStyle = "#ffcb95";
            ctx.fillRect(i, j, 4, 5);
          }
      x += w + 1;
    }
  ctx.strokeStyle = "#ff5a39";
  for (let d of [-1, 1]) {
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(506, 134);
    ctx.lineTo(506 + d * 16, 338);
    ctx.lineTo(506 + d * 79, 558);
    ctx.stroke();
  }
  for (let y = 216; y < 550; y += 18) {
    let w = 12 + Math.max(0, y - 330) * 0.28;
    ctx.fillStyle = y % 54 ? "#ff6435" : "#fff2bf";
    ctx.fillRect(506 - w, y, w * 2, 5);
  }
  ctx.fillStyle = "#282043";
  ctx.fillRect(473, 315, 66, 21);
  ctx.fillRect(489, 217, 34, 11);
  let mesh = new T.Mesh(
    new T.PlaneGeometry(19, 7.9),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(c) }),
  );
  mesh.material.map.colorSpace = T.SRGBColorSpace;
  mesh.position.set(0, 3, -4.2);
  o.add(mesh);
}
export function build(s, v = 0, q = 1, color = 0) {
  if (scene)
    scene.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        if (o.material !== mat) {
          o.material.map?.dispose();
          o.material.dispose();
        }
      }
    });
  scene = new T.Scene();
  low = !q;
  live = v;
  light = color;
  crowd = [];
  let room = group(scene),
    R = rand(11);
  scene.background = new T.Color(0x261731);
  scene.add(new T.HemisphereLight(0xffeadf, 0xffcbce, 1.87));
  beam = new T.DirectionalLight(0xffe1b4, 2.14);
  beam.position.set(-4, 7, 5);
  scene.add(beam);
  skyline(room, v);
  for (let i = -16; i < 17; i++)
    box(
      room,
      v
        ? [0, 0x512649, 0x97513e, 0x312646, 0x292b58, 0x1e1733][v]
        : i % 2
          ? 0xa05c48
          : 0x965340,
      i * 0.59,
      -0.09,
      0,
      0.585,
      0.17,
      16,
    );
  for (let d of [-1, 1]) {
    if (!v || v === 1 || v === 3) {
      for (let i = 0; i < 21; i++)
        box(
          room,
          v ? 0x772545 : i % 2 ? 0x693442 : 0x442437,
          d * (4.25 + i * 0.224),
          3,
          -3.91,
          0.213,
          6,
          0.25,
        );
      box(room, ink, d * 2.08, 3, -4, 0.09, 6, 0.12);
      box(room, ink, d * 4.17, 3, -4, 0.13, 6, 0.12);
    }
    box(room, ink, d * 5.01, 1.14, -2.62, 1.15, 2.28, 0.72);
    for (let j of [0.62, 1.62]) {
      orb(room, 0x453754, d * 5.01, j, -2.25, 0.443, 0.443, 0.06);
      orb(room, ink, d * 5.01, j, -2.19, 0.224, 0.224, 0.052);
    }
    for (let j = 0; j < 8; j++)
      box(
        room,
        v ? [0x39e8dc, 0xff4c94][j % 2] : gold,
        d * (5.96 + j * 0.21),
        1.84,
        -3.4,
        0.069,
        3.54,
        0.06,
        v === 4 ? d * 0.39 : 0,
      );
  }
  box(room, ink, 0, 0.446, -3.883, 18, 0.89, 0.26);
  box(room, gold, 0, 0.91, -3.88, 18, 0.034, 0.26);
  if (v) {
    for (let j = 0; j < 36 + v * 6; j++) {
      let a = group(scene, (R() - 0.5) * 16, 0, 2.74 + R() * 2);
      orb(a, ink, 0, 0.67, 0, 0.24, 0.286, 0.24);
      orb(a, 0x291734, 0, 0.13, 0, 0.34, 0.44, 0.27);
      bake(a);
      crowd.push(a);
    }
    if (v === 5 || v === 4)
      for (let i = -8; i <= 8; i++)
        box(room, i % 2 ? 0x94ecff : 0xf761ec, i, 3.64, -3, 0.72, 0.13, 0.25);
  }
  bake(room);
  let n = s.team.length,
    order = s.team
      .map((p, i) => i)
      .sort((a, b) => family(s.team[a].i) - family(s.team[b].i)),
    front = n <= 3 ? n : n === 4 ? 2 : Math.ceil(n / 2);
  actors = s.team.map((p, i) => {
    let j = order.indexOf(i),
      back = j >= front,
      count = back ? n - front : front;
    return actor(
      p,
      (j - (back ? front : 0) - (count - 1) / 2) *
        (back && count === 2 ? 5.65 : 2.13),
      back ? -1.35 : 0.54,
    );
  });
}
export function hit(i, e, t) {
  actors[i]?.hits.push({ e, t });
}
export function animate(now, clock, beat, playing) {
  if (!scene || now - last < (low ? 48 : 25)) return;
  last = now;
  let w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !h) return;
  let scale = low ? 0.76 : Math.min(devicePixelRatio, 1.6);
  if (
    canvas.width !== Math.floor(w * scale) ||
    canvas.height !== Math.floor(h * scale)
  )
    renderer.setSize(w * scale, h * scale, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  let a = actors[focus] || actors[0],
    close = mode === 1,
    theta = mode === 3 ? 0.48 * Math.sin(now * 0.00032) : angle;
  let dist =
    zoom *
    (close
      ? Math.max(4.65, 3 / camera.aspect)
      : Math.max(
          live ? 9 : 7.7,
          ([0, 2, 4, 5, 5.85, 5.6, 6, 7.3, 7.3][actors.length] /
            camera.aspect) *
            2,
        ));
  let x = close ? a.root.position.x : 0,
    z = close ? a.root.position.z : 0;
  camera.position.set(
    x + dist * Math.sin(theta),
    1.35 + dist * (close ? 0.1 : 0.208),
    z + dist * Math.cos(theta),
  );
  camera.lookAt(x, 1.37, z);
  let pulse = playing ? Math.cos(beat * tau) : 0;
  actors.forEach(({ body, head, hands, hits, f }, i) => {
    while (hits.length && hits[0].t <= clock) {
      let { e, t } = hits.shift();
      let hand = hands[f === 4 ? (e.n === 38 ? 0 : 1) : 0];
      hand.userData = { t, n: e.n };
      if (f !== 4) hands[1].userData = { t, n: e.n };
    }
    head.rotation.z = 0.055 * Math.sin(now * 0.002 + i);
    head.rotation.x = 0.06 * pulse;
    body.position.y = 0.92 + 0.033 * pulse;
    body.rotation.z = 0.04 * Math.sin(now * 0.003 + i);
    hands.forEach((arm, j) => {
      let { t, n } = arm.userData,
        u = playing && t ? Math.max(0, 1 - (clock - t) * 6) : 0;
      arm.rotation.x =
        f === 4 ? -0.6 + u * 0.88 : f < 2 && j ? -0.46 : 0.06 + u * 0.22;
      arm.rotation.y =
        f === 3
          ? j
            ? -0.51
            : 0.51
          : f === 4
            ? n === 42 || n === 46
              ? 0.62
              : -0.07
            : j && f < 2
              ? 0.31 + 0.12 * Math.sin(n || 0)
              : 0.08 * u;
    });
  });
  glow = glow * 0.92 + Number(playing) * 0.08;
  crowd.forEach(
    (a, i) => (a.position.y = -0.28 + glow * 0.21 * Math.sin(beat * 3 + i)),
  );
  if (live) {
    beam.color.setHSL([0.91, 0.51, 0.08, 0.7][light], 0.71, 0.69);
    beam.intensity = 2.7 + glow * pulse;
  }
  renderer.render(scene, camera);
}
const tau = 2 * Math.PI;
