"use strict";
const $ = (s) => document.getElementById(s),
  T = THREE;
const clamp = (v, l, h) => Math.max(l, Math.min(h, v)),
  rnd = (l, h) => l + Math.random() * (h - l);
const ledges = [-7.45, 5.1],
  topY = 3.12,
  span = 1.47;
// The fortress occupies the first screen. The second half is a walkable approach.
const portalX = 39,
  lastCam = 28,
  boundary = 42;
const outposts = [16.4, 23.1, 30.5];
function standable(x, pad = 0) {
  return (
    ledges.some((l, i) => Math.abs(x - l) < span + pad) || outposts.some((l) => Math.abs(x - l) < span + pad)
  );
}
const torInk = $("torEbene").getContext("2d");
const art = new Image();
art.src = ATLAS_URL;
const guns = new Image();
guns.src = "riss/guns.png";
const runs = new Image(),
  mobs = new Image(),
  bridge = new Image();
runs.src = RUN_URL;
mobs.src = MOB_URL;
bridge.src = "riss/bridge.png";
const frames = [
  [38, 9, 434, 472],
  [485, 19, 532, 453],
  [1064, 85, 463, 394],
  [7, 550, 433, 461],
  [412, 545, 584, 383],
  [962, 518, 570, 490],
  [59, 6, 539, 608],
  [608, 30, 635, 527],
  [68, 649, 552, 506],
  [750, 736, 437, 391],
  [89, 37, 353, 456],
  [577, 101, 356, 380],
  [1101, 2, 402, 486],
  [20, 645, 461, 303],
  [502, 530, 512, 469],
  [1036, 532, 494, 457],
];
const colors = { aqua: 0x54fce5, gold: 0xffb522, pink: 0xff2476, purple: 0xbd59ff, red: 0xff3d23 };
let H,
  base,
  R,
  unit,
  camShake = 0,
  perf = 1,
  fps = 60;
const ink = $("ink").getContext("2d"),
  ground = $("ground").getContext("2d");
const renderer = (() => {
  try {
    return new T.WebGLRenderer({
      canvas: $("gl"),
      alpha: true,
      antialias: false,
      powerPreference: "high-performance",
    });
  } catch {
    return null;
  }
})();
const scene = new T.Scene(),
  camera = new T.OrthographicCamera(-14, 14, 12, -4, 0.1, 120);
camera.position.z = 45;
const fpsInfo = { calls: 0, triangles: 0, particles: 0 };
const cuts = [],
  uvTable = [],
  fxRect = [0, 1, 0, 1];
// A small 3D pair of rune beacons, rotating and hovering in the camera layer.
const beacons = new T.Group();
if (renderer) {
  let gems = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshStandardMaterial({
      color: 0x5bfffa,
      emissive: 0x13567c,
      flatShading: true,
      metalness: 0.31,
      roughness: 0.36,
    }),
    2,
  );
  gems.frustumCulled = false;
  beacons.add(gems);
  let sun = new T.DirectionalLight(0xfffcdd, 2.6);
  sun.position.set(-5, 9, 3);
  scene.add(beacons, sun, new T.HemisphereLight(0x82eafc, 0x963c9f, 1.8));
}
const beaconMatrix = new T.Object3D();
function animateGems(t) {
  if (!renderer) return;
  for (let i = 0; i < 2; i++) {
    const x = i ? 12.96 : -13.55,
      y = 3.48 + Math.sin(t * 2 + i) * 0.16;
    beaconMatrix.position.set(x, y, 0);
    beaconMatrix.rotation.y = t * 1.3 + i;
    beaconMatrix.scale.set(0.31, 0.56, 0.31);
    beaconMatrix.updateMatrix();
    beacons.children[0].setMatrixAt(i, beaconMatrix.matrix);
    glow(x, y, 2, 2, colors.aqua, 0.54);
  }
  beacons.children[0].instanceMatrix.needsUpdate = true;
}
const sheets = [KEEP_URL, TOWER_URL, STEPS_URL, MARCH_URL, GEARS_URL, BASES_URL].map((url) => {
  let img = new Image();
  img.src = url;
  return img;
});
function prepareAtlas() {
  // Clip the two interlocking wing margins at their original coordinates.
  const c = document.createElement("canvas");
  c.width = 2688;
  c.height = 3100;
  let k = c.getContext("2d");
  frames.forEach(([x, y, w, h], i) => {
    let ox = (i % 4) * 672 + 8,
      oy = Math.floor(i / 4) * 640 + 8;
    k.save();
    k.scale(0.5, 0.5);
    k.translate(ox - x, oy - y);
    if (i >= 3 && i < 6) {
      let poly = [
        [
          [0, 510],
          [399, 510],
          [406, 712],
          [450, 980],
          [450, 1024],
          [0, 1024],
        ],
        [
          [406, 510],
          [1002, 510],
          [1002, 658],
          [950, 705],
          [951, 1000],
          [445, 1000],
          [415, 730],
        ],
        [
          [1002, 510],
          [1536, 510],
          [1536, 1024],
          [954, 1024],
          [955, 706],
          [1000, 658],
        ],
      ][i - 3];
      k.beginPath();
      for (let [u, v] of poly) k.lineTo(u, v);
      k.closePath();
      k.clip();
    }
    k.drawImage(i < 6 ? art : i < 10 ? runs : mobs, x, y, w, h, x, y, w, h);
    k.restore();
    cuts.push([ox / 2, oy / 2, w / 2, h / 2]);
  });
  let g = k.createRadialGradient(131, 2630, 0, 131, 2630, 126);
  g.addColorStop(0, "rgba(22,9,38,.85)");
  g.addColorStop(0.68, "rgba(22,9,38,.53)");
  g.addColorStop(1, "rgba(22,9,38,0)");
  k.save();
  k.translate(0, 2630);
  k.scale(1, 0.46);
  k.translate(0, -2630);
  k.fillStyle = g;
  k.fillRect(4, 2504, 254, 252);
  k.restore();
  cuts.push([4, 2570, 254, 120]);
  // Slots 17..20 are the keep, 21..28 the artillery and 29..64 the walking cycles.
  k.imageSmoothingQuality = "high";
  function putCell(img, x, y, w, h, dx, dy, maxW, maxH) {
    let r = Math.min(maxW / w, maxH / h);
    let width = Math.round(w * r),
      height = Math.round(h * r);
    k.drawImage(img, x, y, w, h, dx, dy, width, height);
    cuts.push([dx, dy, width, height]);
  }
  const blocks = [
    [205, 0, 222, 595],
    [779, 0, 321, 598],
    [111, 621, 391, 628],
    [683, 603, 516, 650],
  ];
  for (let i = 0; i < 4; i++) putCell(sheets[0], ...blocks[i], 1350 + i * 334, 4, 324, 407);
  for (let i = 0; i < 8; i++) {
    const row = +(i >= 4),
      a = [0, 443, 890, 1330, 1774],
      col = i % 4;
    putCell(
      sheets[1],
      a[col],
      row ? 431 : 0,
      a[col + 1] - a[col],
      row ? 456 : 431,
      1350 + col * 334,
      423 + row * 420,
      325,
      407,
    );
  }
  let yCuts = [
    [4, 288],
    [296, 551],
    [586, 882],
    [30, 242],
    [284, 579],
    [590, 865],
  ];
  for (let i = 0; i < 36; i++) {
    let col = i % 6,
      group = Math.floor(i / 6),
      [y, b] = yCuts[group],
      x = Math.round((col * 1774) / 6),
      end = Math.round(((col + 1) * 1774) / 6);
    putCell(
      sheets[2 + Math.floor(i / 18)],
      x,
      y,
      end - x,
      b - y,
      5 + (i % 9) * 298,
      1290 + Math.floor(i / 9) * 311,
      288,
      299,
    );
  }
  // Independent weapons, reinforced bases and perk badges (slots 65-81).
  for (let i = 0; i < 8; i++) {
    const col = i % 4,
      row = +(i >= 4);
    putCell(
      sheets[4],
      Math.round(col * 443.5),
      row ? 455 : 50,
      443,
      row ? 375 : 350,
      5 + col * 336,
      2710 + row * 193,
      309,
      180,
    );
  }
  for (let i = 0; i < 9; i++) {
    let col = i % 3,
      row = ~~(i / 3);
    putCell(
      sheets[5],
      418 * col,
      row === 0 ? 60 : row * 418 + 5,
      418,
      row === 0 ? 345 : 397,
      1350 + (i % 5) * 259,
      2710 + ~~(i / 5) * 193,
      248,
      179,
    );
  }
  for (let [x, y, w, h] of cuts) uvTable.push([x / 2688, (x + w) / 2688, 1 - (y + h) / 3100, 1 - y / 3100]);
  return c;
}
let atlas,
  bodies,
  lights,
  soft,
  ready = false;
// Dynamic indexed quads. One texture for all actors, analytic radial falloff for FX.
class Batch {
  constructor(max, fx) {
    this.fx = fx;
    this.count = 0;
    this.max = max;
    let g = (this.geo = new T.BufferGeometry()),
      indices = [];
    this.p = new Float32Array(max * 12);
    this.u = new Float32Array(max * 8);
    this.t = new Float32Array(max * 16);
    for (let i = 0; i < max * 4; i += 4) indices.push(i, i + 1, i + 2, i, i + 2, i + 3);
    g.setIndex(indices);
    for (let [n, a, s] of [
      ["position", this.p, 3],
      ["uv", this.u, 2],
      ["tone", this.t, 4],
    ])
      g.setAttribute(n, new T.BufferAttribute(a, s).setUsage(T.DynamicDrawUsage));
    this.attrs = Object.values(g.attributes);
    let mat = new T.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      blending: fx ? T.AdditiveBlending : T.NormalBlending,
      uniforms: { sheet: { value: fx ? null : new T.CanvasTexture(atlas) } },
      vertexShader:
        "attribute vec4 tone; varying vec4 tint;varying vec2 v;void main(){v=uv;tint=tone;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader:
        "varying vec4 tint; varying vec2 v; uniform sampler2D sheet; void main(){" +
        (fx
          ? "vec2 d=v*2.-1.;float a=max(0.,1.-dot(d,d));gl_FragColor=vec4(tint.rgb,tint.a*a*a*a);"
          : "vec4 col=texture2D(sheet,v,-0.48);gl_FragColor=vec4(tint.b>tint.r?vec3(.07,.025,.13):mix(col.rgb,vec3(1.,.91,.73),tint.r*.48),col.a*tint.a);") +
        "}",
    });
    let mesh = new T.Mesh(g, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = fx ? 4 : 2;
    scene.add(mesh);
  }
  push(x, y, w, h, r, col, alpha, frame = 0, mirror = false) {
    if (this.count >= this.max || alpha <= 0) return;
    if (this.fx && w < 1 && h < 1 && (Math.abs(x - soft) > 14.6 || y < -base - 0.6 || y > H - base + 0.6))
      return;
    let i = this.count++ * 4,
      c = Math.cos(r),
      s = Math.sin(r),
      a = w * 0.5 * c,
      b = w * 0.5 * s,
      d = -h * 0.5 * s,
      e = h * 0.5 * c;
    let rect = this.fx ? fxRect : uvTable[frame],
      u0 = rect[0],
      u1 = rect[1],
      v0 = rect[2],
      v1 = rect[3];
    if (mirror) {
      let m = u0;
      u0 = u1;
      u1 = m;
    }
    let l = i * 3,
      j = i * 2,
      f = i * 4;
    const p = this.p,
      z = this.u,
      t = this.t;
    p[l] = x - a - d;
    p[l + 1] = y - b - e;
    p[l + 3] = x + a - d;
    p[l + 4] = y + b - e;
    p[l + 6] = x + a + d;
    p[l + 7] = y + b + e;
    p[l + 9] = x - a + d;
    p[l + 10] = y - b + e;
    z[j] = z[j + 6] = u0;
    z[j + 2] = z[j + 4] = u1;
    z[j + 1] = z[j + 3] = v0;
    z[j + 5] = z[j + 7] = v1;
    let cr = (col >> 16) / 255,
      cg = ((col >> 8) & 255) / 255,
      cb = (col & 255) / 255;
    for (let n = 0; n < 4; n++) {
      t[f++] = cr;
      t[f++] = cg;
      t[f++] = cb;
      t[f++] = alpha;
    }
  }
  flush() {
    this.geo.setDrawRange(0, this.count * 6);
    for (let a of this.attrs) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.count * 4 * a.itemSize);
      a.needsUpdate = true;
    }
    this.count = 0;
  }
}
// A raised mosaic bridge, two jump-through shelves and faceted mineral clusters.
// The camera stays side-on, so the static 3D scenery is baked only on resize.
function stage() {
  const s = new T.Scene(),
    root = new T.Group();
  s.add(root);
  root.rotation.x = 0.39;
  let seed = 127,
    rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  function mesh(geo, color, x, y, z, rough = 0) {
    let mat = new T.MeshStandardMaterial({ color, flatShading: true, roughness: 0.92, metalness: rough });
    let m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    root.add(m);
    return m;
  }
  function gems(x, y, z, big) {
    for (let i = -1; i <= 1; i++) {
      let size = (i === 0 ? 1.42 : 0.85 + rand() * 0.31) * big;
      let m = mesh(
        new T.OctahedronGeometry(1),
        [0x37ceda, 0x71fff3, 0x12b3ee][i + 1],
        x + i * big * 0.34,
        y + size * 0.35,
        z + 0.05 * i,
      );
      m.scale.set(size * 0.21, size * 0.69, size * 0.21);
      m.rotation.z = -i * 0.44;
      let e = new T.LineSegments(
        new T.EdgesGeometry(m.geometry),
        new T.LineBasicMaterial({ color: 0x154067 }),
      );
      m.add(e);
    }
  }
  for (let i of [-1, 1]) {
    gems(13.45 * i, 0, -1.7, 1.33);
    gems(12.28 * i, 0.1, -1.7, 0.74);
    gems(2.8 * i, -0.12, -1.8, 0.52);
  }
  let sun = new T.DirectionalLight(0xffefd8, 2.4);
  sun.position.set(-5, 10, 4);
  s.add(sun, new T.HemisphereLight(0xffe8fd, 0x6750bc, 1.78));
  let rim = new T.DirectionalLight(0x58ddff, 1.95);
  rim.position.set(6, 5, -4);
  s.add(rim);
  ground.clearRect(0, 0, ground.canvas.width, ground.canvas.height);
  if (renderer) {
    renderer.render(s, camera);
    for (let panel = 0; panel < 2; panel++) {
      ground.drawImage(
        renderer.domElement,
        (panel * ground.canvas.width) / 2,
        0,
        ground.canvas.width / 2,
        ground.canvas.height,
      );
    }
  }
  ground.save();
  ground.scale(unit, unit);
  ground.translate(14, H - base);
  ground.drawImage(bridge, 0, 207, 2172, 399, -14.53, -0.94, 29.06, 5.63);
  // Mirror the same bridge across its edge, so neither the stones nor vines open at the seam.
  ground.save();
  ground.translate(28, 0);
  ground.scale(-1, 1);
  ground.drawImage(bridge, 0, 207, 2172, 399, -14.53, -0.94, 29.06, 5.63);
  ground.restore();
  for (const x of outposts) Fundament.draw(ground, x, true, 1);
  signs(ground);
  ground.restore();
  cacheStone();
  layBases(true);
  s.traverse((m) => {
    m.geometry?.dispose();
    m.material?.dispose();
  });
}
// Dorfkulisse bei einem Ausbau oder Tageswechsel aktualisieren.
let stoneLayer = document.createElement("canvas"),
  baseKey = -1;
function cacheStone() {
  stoneLayer.width = ground.canvas.width / 2;
  stoneLayer.height = ground.canvas.height;
  stoneLayer.getContext("2d").drawImage(ground.canvas, 0, 0);
}
function layBases(force = false) {
  if (!fest || !ready) return;
  let key = ((fest.chapter * 9 + fest.level) * 3 + fest.castle) * 2 + (sky?.night ? 1 : 0);
  for (let tower of fest.towers) key = key * 6 + (tower?.level || 0);
  if (!force && key === baseKey) return;
  baseKey = key;
  ground.save();
  ground.clearRect(0, 0, stoneLayer.width, stoneLayer.height);
  ground.drawImage(stoneLayer, 0, 0);
  ground.scale(unit, unit);
  ground.translate(14, H - base);
  Stufen.draw(
    ground,
    fest.chapter % 3,
    fest.level,
    fest.castle,
    fest.towers.map((a) => a?.level || 0),
    !!sky?.night,
  );
  ground.restore();
}
function resize() {
  H = (28 * innerHeight) / innerWidth;
  base = clamp(H * 0.222, 2.05, 4.8);
  R = Math.min(devicePixelRatio, 1920 / innerWidth, 1440 / innerHeight);
  unit = (innerWidth * R) / 28;
  for (let c of [ground.canvas, ink.canvas, torInk.canvas]) {
    c.width = Math.round(innerWidth * R) * (c === ground.canvas ? 2 : 1);
    c.height = Math.round(innerHeight * R);
  }
  camera.top = H - base;
  camera.bottom = -base;
  camera.position.x = camera.position.y = 0;
  camera.updateProjectionMatrix();
  if (renderer) renderer.setSize(Math.ceil(innerWidth * R * perf), Math.ceil(innerHeight * R * perf), false);
  if (ready) {
    stage();
    if (mode === "build") Bau.resize();
  }
}
async function initStage() {
  if (ready) return;
  await Promise.all([art, runs, mobs, bridge, guns, ...sheets].map((i) => i.decode()));
  atlas = prepareAtlas();
  await Promise.all([
    Gegner.prepare(),
    window.Portal?.ready?.(),
    window.Gefolge?.ready?.(),
    Lauf.ready(),
    Dorfkunst.ready(),
    Stufen.ready(),
    Helden.ready(),
    Bosse.ready(),
  ]);
  if (renderer) {
    bodies = new Batch(360, false);
    lights = new Batch(1400, true);
  }
  ready = true;
  resize();
}
addEventListener("resize", resize);
function shadow(x, y, w) {
  let floor = y >= topY - 0.01 && standable(x) ? topY : 0;
  let a = clamp(1 - (y - floor) * 0.17, 0.23, 1);
  if (renderer) bodies.push(x, floor, w, 0.24 * w, 0, 0, a, 16);
  else {
    ink.fillStyle = "rgba(15,9,20,.46)";
    ink.beginPath();
    ink.ellipse(x, floor, w * 0.5, 0.15, 0, 0, Math.PI * 2);
    ink.fill();
  }
}
function actor(id, x, y, h, mirror = false, r = 0, flash = 0, opacity = 1) {
  let [sx, sy, sw, sh] = cuts[id],
    w = (h * sw) / sh;
  if (renderer) bodies.push(x, y + h / 2, w, h, r, flash ? 0xffffff : 0, opacity, id, mirror);
  else {
    ink.save();
    ink.translate(x, y + h * 0.5);
    ink.rotate(r);
    ink.scale(mirror ? -1 : 1, -1);
    ink.globalAlpha = opacity;
    ink.drawImage(atlas, sx, sy, sw, sh, -w / 2, -h / 2, w, h);
    ink.restore();
  }
}
function glow(x, y, w, h, col, a, r = 0) {
  if (renderer) lights.push(x, y, w, h, r, col, a);
  else {
    ink.fillStyle = "#" + col.toString(16).padStart(6, "0");
    ink.globalAlpha = Math.min(1, a);
    ink.beginPath();
    ink.ellipse(x, y, w * 0.27, h * 0.27, r, 0, Math.PI * 2);
    ink.fill();
    ink.globalAlpha = 1;
  }
}
// Compact pool with swap-removal. A particle never owns a mesh or a material.
class Sparks {
  constructor() {
    this.buf = Array.from({ length: 960 }, () => ({}));
    this.n = 0;
  }
  burst(x, y, col, n, speed = 4, gravity = 9) {
    let end = Math.min(this.buf.length, this.n + Math.ceil(n * perf * perf));
    while (this.n < end) {
      let p = this.buf[this.n++],
        a = rnd(-3.14, 3.14),
        s = rnd(0.16, 1) * speed;
      p.x = x;
      p.y = y;
      p.vx = Math.cos(a) * s;
      p.vy = Math.sin(a) * s + speed * 0.28;
      p.c = col;
      p.tt = p.life = rnd(0.16, 0.56);
      p.g = gravity;
      p.size = rnd(0.09, 0.27);
    }
  }
  step(dt) {
    for (let i = this.n - 1; i >= 0; i--) {
      let p = this.buf[i];
      p.tt -= dt;
      if (p.tt <= 0) {
        this.buf[i] = this.buf[--this.n];
        this.buf[this.n] = p;
        continue;
      }
      p.vy -= dt * p.g;
      p.y += p.vy * dt;
      p.x += p.vx * dt;
    }
  }
  draw() {
    for (let i = 0; i < this.n; i++) {
      let p = this.buf[i],
        t = p.tt / p.life,
        h = p.size * (0.4 + t);
      glow(p.x, p.y, h * (1 + Math.abs(p.vx) * 0.31), h * 0.84, p.c, 1.7 * t, Math.atan2(p.vy, p.vx));
    }
    fpsInfo.particles = this.n;
  }
}
const sparks = new Sparks();
let lastSoft = -55,
  portalShown = false;
// Volumetric-looking shafts converge at the sky light. Screen-space attenuation
// keeps the foreground unlit and leaves the silhouettes readable.
const sunRay = {
  time: { value: 0 },
  origin: { value: new T.Vector2() },
  tint: { value: new T.Vector3() },
  horizon: { value: 0.25 },
};
if (renderer) {
  const shaft = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      uniforms: sunRay,
      vertexShader: "varying vec2 v; void main(){v=uv; gl_Position=vec4(position.xy,0.,1.);}",
      fragmentShader: `varying vec2 v;
  uniform vec2 origin; uniform vec3 tint; uniform float time,horizon;
  void main(){
   vec2 d=origin-v;
   float h=max(.03,d.y);
   float u=d.x/h+.032*sin(time*.27);
   float stripes=pow(max(0.,cos(20.*u+.65*sin(4.*u+time*.52))),6.);
   float wisps=pow(max(0.,cos(48.*u-time*.21)),14.);
   float fall=smoothstep(horizon,horizon+.38,v.y)*smoothstep(.0,.13,h);
   float fan=exp(-3.9*(u-.42)*(u-.42));
   float ray=(.11+.77*stripes+.23*wisps)*fall*fan;
   float haze=exp(-length(vec2(d.x*1.6,d.y)) * 5.);
   gl_FragColor=vec4(tint,ray*.85+haze*.58);
  }`,
    }),
  );
  shaft.frustumCulled = false;
  shaft.renderOrder = -5;
  scene.add(shaft);
}
function cast(id, x, y, h, mirror = false, floor = 0) {
  if (!renderer) return;
  let rect = cuts[id],
    dist = Math.max(0, y - floor),
    wx = (h * rect[2]) / rect[3],
    sx = clamp((x - soft - 28 * (sky.sunX - 0.5)) * 0.054, -0.62, 0.49);
  let height = Math.min(h * 0.147, 0.56),
    skew = h * sx * 0.78;
  bodies.push(x + sx * dist, floor - height * 0.5, wx, height, 0, 255, 0.52 / (1 + 0.43 * dist), id, mirror);
  // Project the head away from the backlight, leaving both feet anchored.
  let j = (bodies.count - 1) * 12;
  bodies.p[j] += skew;
  bodies.p[j + 3] += skew;
  let u = (bodies.count - 1) * 8;
  [bodies.u[u + 1], bodies.u[u + 5]] = [bodies.u[u + 5], bodies.u[u + 1]];
  [bodies.u[u + 3], bodies.u[u + 7]] = [bodies.u[u + 7], bodies.u[u + 3]];
}
function beginDraw(t) {
  layBases();
  Welten.frame(t, soft, perf);
  sunRay.time.value = t;
  sunRay.horizon.value = base / H;
  sunRay.origin.value.set(sky.sunX, Math.min(1.11, 1 - sky.sunY + 0.005));
  if (backdrop === "night") sunRay.tint.value.set(0.31, 0.75, 1);
  else if (backdrop === "lava") sunRay.tint.value.set(1, 0.31, 0.06);
  else sunRay.tint.value.set(1, 0.83, 0.44);
  animateGems(t);
  let x = rnd(-camShake, camShake),
    y = rnd(-camShake, camShake);
  x += soft;
  camera.position.x = x;
  if (lastSoft !== x) {
    ground.canvas.style.transform = "translate3d(" + (-x * 100) / 56 + "%,0,0)";
    lastSoft = x;
  }
  {
    torInk.setTransform(1, 0, 0, 1, 0, 0);
    torInk.clearRect(0, 0, torInk.canvas.width, torInk.canvas.height);
    torInk.setTransform(unit, 0, 0, -unit, (14 - x) * unit, (H - base + y) * unit);
    if (soft < 25) Stufen.fx(torInk, t, fest.chapter % 3, fest.level, sky.night);
  }
  camera.position.y = y;
  ink.setTransform(1, 0, 0, 1, 0, 0);
  ink.clearRect(0, 0, ink.canvas.width, ink.canvas.height);
  ink.setTransform(unit, 0, 0, -unit, (14 - x) * unit, (H - base + y) * unit);

  for (let i of [-1, 1]) {
    glow(i * 12.85, 1.4, 3.9, 3.3, colors.aqua, 0.43 + 0.12 * Math.sin(t * 3));

    glow(i * 10.83, -1.42, 2.45, 2.45, colors.aqua, 0.54);
    glow(i * 8.15, -3.15, 3.8, 3.8, colors.aqua, 0.32);
  }
  glow(0, -1.43, 2.23, 2.23, colors.aqua, 0.58 + Math.sin(t * 2) * 0.13);
  if (soft > 1) {
    for (let i of outposts) glow(i, topY - 0.48, 1.52, 1.2, 0xffa129, 0.5 + 0.15 * Math.sin(t * 3 + i));
    for (let x of [18.15, 26.8, 34.4]) glow(x, 1.9, 1.45, 2, 0xffbd36, 0.52 + 0.12 * Math.sin(t * 8 + x));
  }
  let n = perf < 0.8 ? 22 : 54;
  for (let i = 0; i < n; i++) {
    let x = soft + ((i * 7.397 + 28 - soft * 0.65) % 28) - 14 + 0.45 * Math.sin(t + i),
      y = ((i * 4.43 + t * (0.24 + (i % 7) * 0.046)) % 9) - 0.6;
    glow(x, y, 0.115, 0.17, 0xffda73, 0.75 + 0.4 * Math.sin(i + t * 2));
  }
}
function endDraw() {
  sparks.draw();
  if (renderer) {
    bodies.flush();
    lights.flush();
    renderer.render(scene, camera);
    fpsInfo.calls = renderer.info.render.calls;
    fpsInfo.triangles = renderer.info.render.triangles;
  }
}
