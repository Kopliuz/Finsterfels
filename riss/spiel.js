"use strict";
const saveKey = "finsterfels.wacht.v1";
let cfg = {
  auto: false,
  best: 0,
  record: 0,
  music: 0.37,
  song: -1,
  challenge: 0,
  fx: 0.55,
  mute: false,
  shake: true,
  show: false,
  quality: "auto",
};
try {
  Object.assign(cfg, JSON.parse(localStorage.getItem(saveKey) || "{}"));
} catch {}
function persist() {
  try {
    localStorage.setItem(saveKey, JSON.stringify(cfg));
  } catch {}
}
function volume() {
  music.mix(cfg.mute, cfg.music);
  $("audio").classList.toggle("mute", cfg.mute);
  window.Klang?.mix(cfg.mute, cfg.fx * 0.86);
}
function gunshot(id) {
  fx(["rifle", "shotgun", "rail"][id], p.x, id === 0 ? 0.84 : 1);
}
const arsenal = [
  {
    title: "Splitter · AR",
    cap: 26,
    delay: 0.106,
    load: 1.23,
    dmg: 17,
    pellets: 1,
    spread: 0.028,
    color: 0xffcb37,
  },
  {
    title: "Donner · Pumpgun",
    cap: 7,
    delay: 0.55,
    load: 1.52,
    dmg: 19,
    pellets: 8,
    spread: 0.31,
    color: 0xff6549,
  },
  {
    title: "Prisma · Railgun",
    cap: 5,
    delay: 0.66,
    load: 1.65,
    dmg: 93,
    pellets: 1,
    spread: 0,
    color: 0x5dfff4,
  },
];
const upgrades = [
  ["Hartkern", "+25 % Grundschaden für alle Waffen.", (p) => (p.power += 0.25), "bolt", 6],
  ["Blitzfinger", "18 % höhere Feuerrate.", (p) => (p.rate *= 1.18), "bolt", 4],
  [
    "Mondherz",
    "+30 maximales Leben und 50 Heilung.",
    (p) => {
      p.max += 30;
      p.hp += 50;
    },
    "heart",
  ],
  ["Blutpakt", "Abschüsse in der Nähe heilen 2 Leben.", (p) => (p.leech += 2), "heart", 2],
  ["Doppellauf", "Zusatzprojektil mit 62 % Schaden.", (p) => p.more++, "play", 1],
  ["Schnellwechsel", "Nachladen dauert 22 % kürzer.", (p) => (p.speed *= 0.78), "setting", 5],
  ["Feenstaub", "+12 Prozentpunkte kritische Treffer.", (p) => (p.crit += 0.12), "cup", 4],
  ["Zeitfalte", "Rolle 20 % schneller wieder bereit.", (p) => (p.rollTime *= 0.8), "play", 4],
  ["Wunderkammer", "40 % größere Magazine.", (p) => (p.mag *= 1.4), "key", 3],
  ["Sternenbruch", "Treffer verursachen Flächenschaden.", (p) => (p.splash += 0.12), "bolt", 3],
  ["Runensog", "Die Nova lädt 50 % schneller.", (p) => (p.recharge += 0.5), "setting", 2],
];
let backdrop = "land";
let mode = "menu",
  sub = "",
  p,
  foes = [],
  balls = [],
  beams = [],
  labels = [],
  picks = [],
  waves = 0,
  left = 0,
  total = 0,
  kills = 0,
  score = 0,
  combo = 0,
  streak = 0,
  spawn = 0,
  t = 0,
  banner = 0,
  delay = 0,
  boost = 0,
  flash = 0,
  lock = 0,
  ctrl = {},
  aim = { screen: 7, x: 7, y: 1, down: false },
  pressed = {},
  seq = 0;
const held = (...keys) => keys.some((k) => ctrl[k]),
  tap = (...keys) => keys.some((k) => pressed[k]);
const keyNo = (n) => String(n).padStart(2, "0"),
  cap = (i) => Math.round(arsenal[i].cap * p.mag);
function clearKeys() {
  ctrl = {};
  pressed = {};
  aim.down = false;
}
function syncBest() {
  cfg.record = Math.max(score, cfg.record);
  cfg.best = Math.max(cfg.best, waves);
  persist();
  $("record").textContent = cfg.record.toLocaleString("de-DE");
  $("best").textContent = keyNo(cfg.best);
}
function change(m) {
  mode = m;
  if (["paused", "menu", "lost", "upgrade", "build"].includes(m)) window.Klang?.stop();
  stronghold.dataset.mode = m;
  if (m !== "build") Bau.close();
  clearKeys();
  $("menu").hidden = m !== "menu";
  $("world").hidden = m === "menu";
  $("overlay").hidden = true;
  $("pause").hidden = m !== "active" && m !== "build";
  sub = "";
  volume();
}
function toast(txt, n = 1.45) {
  $("toast").textContent = txt;
  banner = n;
}
async function start(resumeGame = false) {
  if (mode === "boot") return;
  mode = "boot";
  $("go").disabled = true;
  window.Klang?.unlock();
  music.reset();
  music.play().catch(() => {});
  try {
    await initStage();
  } catch (err) {
    console.error(err);
    mode = "menu";
    $("go").disabled = false;
    return;
  }
  $("go").disabled = false;
  p = {
    x: 0,
    y: 0,
    vy: 0,
    dir: 1,
    on: true,
    duck: false,
    vx: 0,
    hp: 100,
    max: 100,
    inv: 0,
    roll: 0,
    cd: 0,
    rollTime: 1.1,
    gun: 0,
    ammo: arsenal.map((g) => g.cap),
    power: 1,
    mag: 1,
    rate: 1,
    crit: 0.09,
    speed: 1,
    fire: 0,
    reload: 0,
    leech: 0,
    more: 0,
    splash: 0,
    charge: 0,
    recharge: 1,
    levels: {},
    jumps: 0,
    air: 0,
    step: 0,
  };
  waves = score = kills = combo = streak = t = seq = boost = flash = camShake = sparks.n = 0;
  soft = 0;
  foes = [];
  labels = [];
  balls = [];
  beams = [];
  picks = [];
  aim.screen = aim.x = 7;
  aim.y = 1;
  let next = cfg.quality === "low" ? 0.65 : 1;
  if (perf !== next) {
    perf = next;
    resize();
  }
  framesN = interval = 0;
  if (resumeGame === true && Reise.nodes.length) Reise.load();
  else Reise.reset();
  last = performance.now();
  acc = 0;
  render();
}
function nextWave() {
  waves++;
  left = total = queue.length;
  spawn = queue[0].delay;
  headingTime = 5.6;
  delay = 0;
  lock = 0;
  p.hp = Math.min(p.max, p.hp + (waves > 1 ? 12 : 0));
  p.ammo = arsenal.map((g, i) => cap(i));
  p.fire = p.reload = p.cd = 0;
  p.inv = 1;
  change("active");
  toast(march.name, 1.48);
  syncBest();
}
function spawnFoe(unit) {
  const { type, hp, v, elite } = unit;
  const boss = type === "boss",
    witch = type === "witch" || type === "geist",
    rock = type === "golem" || type === "ritter",
    wolf = type === "wolf",
    fly = witch || type === "bat";
  seq++;
  if (unit.first || boss) fx("portal", portalX, 0.73);
  if (boss) fx("boss", soft, 0.94);
  foes.push({
    type,
    bossId: unit.bossId ?? 0,
    elite,
    x: portalX,
    focus: false,
    advance: false,
    state: "Marsch",
    attempts: 0,
    hits: 0,
    missed: 0,
    huntTime: 0,
    salvo: null,
    y: fly ? rnd(2, 3.8) : 0,
    alt: rnd(3.2, 5.2),
    boss,
    fly,
    witch,
    wolf,
    rock,
    dir: -1,
    step: 0,
    burn: 0,
    slow: 0,
    strike: 0,
    windMax: 0.5,
    entry: boss ? 0.67 : 0.3,
    seed: rnd(0, 6),
    hp,
    max: hp,
    w: boss ? 1.5 : rock ? 1.06 : wolf ? 0.89 : fly ? 0.93 : 0.67,
    h:
      (boss
        ? [4.67, 4.52, 4.84, 4.75][unit.bossId ?? 0]
        : type === "geist"
          ? 2
          : type === "ritter"
            ? 2.3
            : witch
              ? 2.16
              : rock
                ? 2.47
                : wolf
                  ? 1.36
                  : fly
                    ? 1.46
                    : 1.79) * (elite ? 1.13 : 1),
    v,
    cool: boss ? 2.1 : rnd(1.2, 2.7),
    wind: 0,
    knock: 0,
    vy: 0,
    hit: 0,
    pattern: 0,
  });
  left--;
}
function reload() {
  if (p.reload <= 0 && p.ammo[p.gun] < cap(p.gun)) {
    p.reload = arsenal[p.gun].load * p.speed;
    fx("reload", p.x, 0.78);
  }
}
function selectGun(i) {
  if (i === p.gun) return;
  p.gun = i;
  p.reload = 0;
  p.fire = Math.max(p.fire, 0.13);
  if (!p.ammo[i]) reload();
}
function hitStop(str) {
  if (cfg.shake) camShake = Math.max(camShake, str);
}
function addText(x, y, text, color = "#fffbda", big = false) {
  if (labels.length >= 44) labels.shift();
  labels.push({ x: x + rnd(-0.28, 0.28), y, text, color, big, time: 0.68 });
}
function hurt(n) {
  if (p.inv > 0 || p.roll > 0 || p.hp <= 0 || mode !== "active") return;
  p.hp = Math.max(0, p.hp - Math.ceil(n * (1 + 0.035 * (waves - 1))));
  fx("hurt", p.x, 0.82);
  p.inv = 0.74;
  flash = 0.52;
  streak = combo = 0;
  hitStop(0.145);
  sparks.burst(p.x, p.y + 1, colors.pink, 17);
  if (!p.hp) {
    revival = 4.5;
    clearKeys();
    p.roll = 0;
    toast("Heldin gefallen", 1.25);
  }
}
function damage(e, n, crit = false) {
  if (e.hp <= 0 || e.entry > 0) return;
  e.hp -= n;
  e.hit = 0.058;
  if (e.hp <= 0 || Math.random() < 0.14) fx("impact", e.x, 0.48);
  if (e.hp <= 0 && !e.boss) fx(e.type, e.x, 0.47);
  e.knock = Math.sign(e.x - p.x) * (e.boss ? 0.1 : 0.55);
  // Burst hits on the same enemy share one floating label.
  if (e.label && e.label.time > 0.39) {
    e.label.sum += n;
    e.label.text = Math.round(e.label.sum);
    e.label.big ||= crit;
    if (crit) e.label.color = "#ffcf34";
  } else {
    addText(e.x, e.y + e.h + 0.26, Math.round(n), crit ? "#ffcd1b" : "#fff7dd", crit);
    e.label = labels[labels.length - 1];
    e.label.sum = n;
  }
  if (e.hp > 0) return;
  sparks.burst(e.x, e.y + e.h * 0.5, e.fly ? colors.purple : colors.gold, e.boss ? 150 : 28, e.boss ? 10 : 5);
  if (viewOf(e.x)) hitStop(e.boss ? 0.23 : 0.045);
  if (e.boss) Reise.defeated = true;
  fest.iron += e.boss ? 8 : e.elite || e.rock ? 2 : 1;
  if (e.boss) fest.steel += 2;
  kills++;
  combo = Math.min(12, combo + 1);
  streak = 3.1;
  score += Math.round((e.boss ? 1200 : e.fly ? 150 : 100) * (1 + 0.12 * (combo - 1)));
  p.charge = Math.min(100, p.charge + 8 * p.recharge);
  if (!revival && Math.abs(e.x - p.x) < 11) p.hp = Math.min(p.max, p.hp + p.leech);
  if (kills % 7 === 0 || e.boss) picks.push({ x: clamp(e.x, -10.5, portalX - 1), y: e.y + 1, vy: 1.7, t: 9 });
}
function aimPoint() {
  if ((!cfg.auto && !held("KeyF")) || aim.down || pressed.mouse) return aim;
  let near = null,
    dist = Infinity;
  for (let e of foes) {
    let n = Math.abs(e.x - p.x) + Math.abs(e.y - p.y) * 0.65;
    if (e.entry <= 0 && e.hp > 0 && n < dist && n < 7.6) {
      dist = n;
      near = e;
    }
  }
  return near ? { x: near.x, y: near.y + near.h * 0.54 } : null;
}
function shoot(target) {
  const id = p.gun,
    w = arsenal[id];
  if (p.roll > 0 || p.reload > 0 || p.fire > 0 || !target) return;
  if (p.ammo[id] === 0) {
    reload();
    return;
  }
  p.dir = target.x >= p.x ? 1 : -1;
  p.fire = Math.max(0.052, w.delay / p.rate);
  p.ammo[id]--;
  gunshot(id);
  let y = p.y + (p.duck ? 1.12 : p.on ? 1.61 : 1.69),
    a = Math.atan2(target.y - y, target.x - p.x),
    sx = p.x,
    sy = y;
  let mx = p.x + p.dir * (id === 2 ? 1.48 : id === 1 ? 1.19 : 1.08);
  hitStop(id === 0 ? 0.025 : 0.075);
  sparks.burst(mx, y, w.color, id === 0 ? 4 : 11, 2.2, 1);
  for (let j = 0; j < w.pellets + p.more; j++) {
    let theta = a + (j === 0 ? 0 : rnd(-1, 1) * (w.spread || 0.04) * (p.duck ? 0.39 : 1)),
      dx = Math.cos(theta),
      dy = Math.sin(theta);
    const reach = [16, 9, 23][id],
      through = id === 2 ? [] : null;
    let nearest = Infinity,
      first = null;
    for (let e of foes) {
      if (e.hp <= 0 || e.entry > 0) continue;
      let u = e.x - sx,
        v = e.y + e.h * 0.54 - sy,
        d = u * dx + v * dy,
        miss = Math.abs(u * dy - v * dx);
      if (d > -0.23 && d <= reach && miss < Math.abs(dx) * e.h * 0.47 + Math.abs(dy) * e.w + 0.09) {
        if (through) through.push({ e, d });
        else if (d < nearest) {
          nearest = d;
          first = e;
        }
      }
    }
    let range = reach;
    if (through) {
      through.sort((a, b) => a.d - b.d);
      for (let hit = 0; hit < Math.min(3, through.length); hit++) {
        const { e, d } = through[hit];
        impact(e, d, 1 - hit * 0.35);
        if (hit === 2) range = d;
      }
    }
    if (first) {
      range = nearest;
      impact(first, nearest);
    }
    function impact(e, d, pierce = 1) {
      let crit = Math.random() < p.crit,
        damageDone =
          w.dmg *
          pierce *
          (j >= w.pellets ? 0.62 : 1) *
          p.power *
          ((cfg.auto || held("KeyF")) && !aim.down && !pressed.mouse ? 0.72 : 1) *
          (crit ? 2 : 1) *
          (id === 1 ? Math.max(0.34, 1 - d * 0.032) : 1);
      damage(e, damageDone, crit);
      sparks.burst(sx + dx * d, sy + dy * d, w.color, 5, 3);
      if (p.splash)
        for (let f of foes)
          if (f !== e && Math.hypot(f.x - e.x, f.y - e.y) < 2.7) damage(f, damageDone * p.splash);
    }
    beams.push({
      x: mx,
      y,
      tx: sx + dx * range,
      ty: sy + dy * range,
      c: w.color,
      time: id === 2 ? 0.18 : 0.085,
      max: id === 2 ? 0.18 : 0.085,
      r: id === 2 ? 0.24 : 0.103,
    });
  }
  if (p.ammo[id] === 0) reload();
}
function nova() {
  if (p.charge < 100 || revival > 0) return;
  p.charge = 0;
  fx("nova", p.x);
  boost = 0.55;
  balls.length = 0;
  hitStop(0.2);
  sparks.burst(p.x, p.y + 1, colors.aqua, 120, 14, 0);
  for (let e of foes) if (Math.abs(e.x - p.x) < 17) damage(e, 116 * p.power);
  p.inv = 1;
  toast("Sternennova!", 0.72);
}
function player(dt) {
  let axis = +held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft");
  for (let k of ["cd", "inv", "fire", "roll", "air"]) p[k] = Math.max(0, p[k] - dt);
  for (let i = 0; i < 3; i++) if (tap("Digit" + (i + 1))) selectGun(i);
  if (tap("KeyR")) reload();
  if (tap("KeyQ")) nova();
  if (p.reload > 0 && (p.reload -= dt) <= 0) {
    p.reload = 0;
    p.ammo[p.gun] = cap(p.gun);
  }
  let duck = held("KeyS", "ControlLeft", "KeyC", "ArrowDown");
  if (tap("ShiftLeft", "ShiftRight", "KeyE") && p.cd <= 0) {
    p.dir = axis || p.dir;
    fx("roll", p.x);
    p.roll = 0.365;
    p.cd = p.rollTime;
    p.inv = Math.max(p.inv, 0.42);
    sparks.burst(p.x, p.y + 0.5, colors.aqua, 19);
  }
  if (p.roll <= 0 && tap("KeyW", "Space", "ArrowUp")) {
    if (duck && p.on && p.y > 0) {
      p.y -= 0.12;
      p.on = false;
      p.vy = -4;
    } else if (p.jumps < 2) {
      p.vy = p.jumps ? 11.2 : 13.6;
      p.jumps++;
      fx("jump", p.x, 0.75);
      p.on = false;
      sparks.burst(p.x, p.y, colors.aqua, 13, 3);
    }
  }
  p.duck = duck && p.on && p.roll <= 0;
  if (p.roll > 0) {
    p.vx = p.dir * 15.3;
    sparks.burst(p.x, p.y + 0.53, colors.aqua, 2, 2);
  } else {
    p.vx += (axis * (p.duck ? 3 : 7.45) - p.vx) * Math.min(1, dt * 22);
    if (aim.down) p.dir = aim.x > p.x ? 1 : -1;
    else if (axis) p.dir = axis;
  }
  const px = p.x;
  p.x = clamp(p.x + dt * p.vx, -10.51, portalX - 0.7);
  p.step += Math.abs(p.x - px);
  if (p.x === px) p.vx = 0;
  let before = p.y;
  p.vy -= dt * 24;
  p.y += p.vy * dt;
  let floor = 0;
  if (before >= topY - 0.001 && p.vy <= 0 && standable(p.x, 0.06)) floor = topY;
  if (p.y <= floor) {
    p.y = floor;
    if (!p.on) sparks.burst(p.x, p.y, colors.gold, 6, 2);
    p.on = true;
    p.vy = 0;
    p.jumps = 0;
  } else {
    p.on = false;
    if (!p.jumps) p.jumps = 1;
  }
  if (cfg.auto || aim.down || held("KeyF") || pressed.mouse) shoot(aimPoint());
}
function orb(e, x, y, vx, vy, r, kind) {
  balls.push({ x, y, vx, vy, r, kind, age: 0, salvo: e.salvo });
}
// Stable in-place compaction keeps the render order without allocating 450 arrays a second.
function retain(a, keep) {
  let n = 0;
  for (let i = 0; i < a.length; i++) if (keep(a[i])) a[n++] = a[i];
  a.length = n;
}
function tick(dt) {
  t += dt;
  banner -= dt;
  flash = Math.max(0, flash - dt * 1.9);
  camShake = Math.max(0, camShake - dt * 0.72);
  boost -= dt;
  if ((streak -= dt) < 0) combo = 0;
  if (revival > 0) {
    if ((revival -= dt) <= 0) {
      p.hp = p.max;
      p.x = -9.45;
      p.y = p.vx = p.vy = 0;
      p.inv = 1.5;
      p.on = true;
      p.jumps = 0;
      revival = 0;
      sparks.burst(p.x, 1, colors.aqua, 45);
    }
  } else player(dt);
  squadStep(dt);
  Helden.step(dt);
  defenseTick(dt);
  if (Reise.defeated) return Reise.triumph();
  cameraStep(dt);
  advanceHorde(dt);
  for (let i = 0; i < foes.length; i++) {
    const e = foes[i];
    if (e.hp <= 0) continue;
    siege(e, dt);
    if (Reise.defeated) return Reise.triumph();
    if (mode !== "active") return;
    // Prevent a crowd of attackers hiding in exactly the same place.
    for (let j = i - 1; j >= 0; j--) {
      const f = foes[j];
      if (e.x < -6 || f.x < -6 || e.entry > 0 || f.entry > 0 || f.fly !== e.fly || Math.abs(e.y - f.y) > 1.1)
        continue;
      const gap = e.x - f.x,
        space = (f.w + e.w) * 0.82 - Math.abs(gap);
      if (space > 0) {
        let shift = space * (gap < 0 ? -1 : 1) * dt * 6;
        if (!e.boss && !e.advance && !e.wind) e.x += shift * (e.focus ? 0.35 : 1);
        if (!f.boss && !f.advance && !f.wind) f.x -= shift * (f.focus ? 0.35 : 1);
      }
    }
    e.x = clamp(e.x, -10.5, portalX);
  }
  for (let b of balls) {
    b.age += dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (intercept(b)) continue;
    let height = p.duck ? 1.19 : 1.98;
    if (!revival && Math.abs(b.x - p.x) < b.r + 0.43 && b.y > p.y - b.r && b.y < p.y + height + b.r) {
      const prev = p.hp;
      hurt(b.kind === 1 ? 19 : 12);
      if (b.salvo && p.hp < prev) b.salvo.hit = true;
      b.age = 10;
      sparks.burst(b.x, b.y, colors.pink, 10);
    }
  }
  for (let d of picks) {
    d.t -= dt;
    d.vy -= dt * 12;
    d.y = Math.max(0.45, d.y + d.vy * dt);
    if (!revival && Math.abs(p.x - d.x) < 1.2 && Math.abs(p.y + 0.6 - d.y) < 1.6 && p.hp < p.max) {
      p.hp = Math.min(p.max, p.hp + 19);
      fx("loot", p.x);
      d.t = 0;
      addText(p.x, p.y + 2, "+19", "#50ffca", true);
    }
  }
  for (let b of beams) b.time -= dt;
  for (let f of labels) {
    f.y += dt * 1.76;
    f.time -= dt;
  }
  retain(foes, (e) => e.hp > 0);
  retain(balls, (b) => b.age < 7 && b.x > -14 && b.x < boundary && b.y > -0.6 && b.y < 13);
  retain(picks, (d) => d.t > 0);
  retain(beams, (b) => b.time > 0);
  retain(labels, (l) => l.time > 0);
  sparks.step(dt);
  pressed = {};
  if (!left && !foes.length && mode === "active") {
    balls.length = 0;
    if (!delay) {
      fest.iron += 9;
      fx("loot", soft, 0.76);
      fest.steel++;
      score += waves * 75;
      delay = 1;
      toast("Welle geschafft!", 1);
    }
    if ((delay -= dt) <= 0) {
      syncBest();
      change("upgrade");
      dialog("upgrade");
    }
  }
}

// World coordinates use one game unit for 1/28 of the viewport.
function oval(x, y, w, h, fill) {
  ink.fillStyle = fill;
  ink.beginPath();
  ink.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
  ink.fill();
}
function line(x, y, x1, y1, color, w) {
  ink.strokeStyle = color;
  ink.lineWidth = w;
  ink.beginPath();
  ink.moveTo(x, y);
  ink.lineTo(x1, y1);
  ink.stroke();
}
function ring(x, y, r, color, w) {
  ink.strokeStyle = color;
  ink.lineWidth = w;
  ink.beginPath();
  ink.arc(x, y, r, 0, Math.PI * 2);
  ink.stroke();
}
function letters(text, x, y, size, color) {
  ink.save();
  ink.translate(x, y);
  ink.scale(1, -1);
  ink.fillStyle = color;
  ink.strokeStyle = "#160c2a";
  ink.lineJoin = "round";
  ink.lineWidth = size * 0.135;
  ink.font = size * 100 + "px Ink";
  ink.scale(0.01, 0.01);
  ink.lineWidth *= 100;
  ink.textAlign = "center";
  ink.strokeText(text, 0, 0);
  ink.fillText(text, 0, 0);
  ink.restore();
}
function render() {
  beginDraw(t);
  if (soft > 19) Portal.draw(portalX, t, mode === "active" || mode === "crossing", portalPulse);
  drawFort();
  if (!revival) shadow(p.x, p.y, 2);
  for (let e of foes) if (e.entry <= 0 && viewOf(e.x)) shadow(e.x, e.y, e.boss ? 3.9 : e.rock ? 2.8 : 1.77);
  for (let e of foes) {
    if (!viewOf(e.x) || e.entry > 0) continue;
    const custom = e.type === "ritter" || e.type === "geist" || (e.boss && e.bossId !== 0);
    const pose = custom ? null : Gegner.pose(e, t);
    let y = e.y;
    if (pose && !e.fly) cast(pose.id, pose.x, pose.y, pose.h, pose.mirror);
    if (e.slow > 0) glow(e.x, e.y + 0.25, 2.1, 1.15, 0x4abfff, 0.8);
    if (!e.boss && e.wind > 0) {
      if (e.fly || e.boss) {
        ink.setLineDash([0.18, 0.13]);
        line(e.x, y + e.h * 0.5, e.tx, e.ty, "#ff3159", 0.045);
        ink.setLineDash([]);
      }
      ring(e.x, y + e.h * 0.5, e.w + 0.24 + e.wind * 0.7, "#ff3e54", 0.066);
      glow(e.x, y + e.h * 0.5, 4, 4, colors.red, 0.5);
    }
    if (!Bosse.draw(e, t) && pose) Gegner.draw(e, t, pose);
    if (e.boss) Bosse.fx(e, t);
    let w = e.boss ? 4.7 : 1.55,
      by = e.y + e.h + 0.22;
    if (e.elite) {
      letters("★", e.x - w * 0.5 - 0.18, by, 0.38, "#ff89ff");
      glow(e.x, by, 2.1, 0.8, 0xb934ff, 0.65);
    }
    if (e.advance && e.missed === maxFehlversuche && e.strike > 0)
      letters("«", e.x, by + 0.42, 0.65, "#ffb35a");
    if (e.hp === e.max && !e.boss && !e.elite && e.wind <= 0) continue;
    ink.fillStyle = "#160e23";
    ink.fillRect(e.x - w / 2 - 0.055, by - 0.045, w + 0.11, 0.22);
    ink.fillStyle = e.boss ? "#ffad18" : e.elite ? "#ff70ed" : "#ff3960";
    ink.fillRect(e.x - w / 2, by, (w * e.hp) / e.max, 0.12);
    if (!e.boss && e.wind > 0) letters("!", e.x - w / 2 - 0.17, by + 0.08, 0.75, "#ff4652");
  }
  if (!revival) {
    let roll = p.roll > 0,
      move = Math.abs(p.vx) > 1.1,
      id = roll ? 9 : p.duck ? 2 : !p.on ? 8 : move ? [1, 6, 7, 6][Math.floor(p.step * 2.08) % 4] : 0;
    let hh = roll ? 1.54 : p.duck ? 1.56 : id === 1 || id === 7 ? 2.01 : id === 8 ? 1.96 : 2.16;
    let yy = p.y + (p.on && move && !roll ? 0.093 * Math.abs(Math.sin(p.step * 3.1)) : 0);
    let tilt = roll
      ? p.dir * (p.roll / 0.365) * Math.PI * 2
      : !p.on
        ? p.vy * 0.012 * p.dir
        : p.fire > 0
          ? Math.min(0.075, p.fire * 0.55) * p.dir
          : 0;
    if (!Lauf.hero(ink, p, t)) {
      cast(id, p.x, yy, hh, p.dir < 0, p.y >= topY && standable(p.x) ? topY : 0);
      actor(id, p.x, yy, hh, p.dir < 0, tilt, false, p.inv > 0.05 && Math.floor(t * 13) % 2 === 0 ? 0.6 : 1);
      if (!roll && p.gun !== 0) {
        // Overlay interchangeable barrel assemblies, pivoted with the carrying pose.
        const rail = p.gun === 2;
        let y = hh * ([0.754, 0.708, 0.72, 0, 0, 0, 0.731, 0.69, 0.7][id] - 0.5);
        ink.save();
        ink.translate(p.x, yy + hh * 0.5);
        ink.rotate(tilt);
        ink.scale(p.dir, -1);
        if (rail) ink.drawImage(guns, 284, 827, 964, 321, -0.02, -y - 0.32, 1.57, 0.51);
        else ink.drawImage(guns, 281, 452, 943, 269, 0.01, -y - 0.19, 1.26, 0.37);
        ink.restore();
        glow(p.x + p.dir * (rail ? 1.5 : 1.2), yy + hh * 0.5 + y, 0.72, 0.37, arsenal[p.gun].color, 0.8);
      }
    }
    if (roll || p.charge >= 100) glow(p.x, p.y + 0.88, 3.8, 3.7, colors.aqua, roll ? 0.74 : 0.2);
    if (roll) ring(p.x, p.y + 0.82, 1, "#b3fff5", 0.055);
  }
  drawSquad();
  Helden.draw(t);
  for (let d of picks) {
    let y = d.y + 0.1 * Math.sin(t * 5);
    glow(d.x, y, 2, 2, colors.aqua, 0.89);
    oval(d.x, y, 0.31, 0.31, "#116756");
    line(d.x - 0.2, y, d.x + 0.2, y, "#afffed", 0.11);
    line(d.x, y - 0.2, d.x, y + 0.2, "#afffed", 0.11);
  }
  for (let b of balls) {
    let col = b.kind === 3 ? 0x88ff12 : b.kind ? colors.red : colors.pink;
    glow(b.x, b.y, 2.1, 2.1, col, 1);
    glow(b.x - b.vx * 0.052, b.y - b.vy * 0.052, 1.55, 0.46, col, 0.84, Math.atan2(b.vy, b.vx));
    oval(b.x, b.y, b.r + 0.06, b.r + 0.06, "#3f103e");
    oval(b.x, b.y, b.r, b.r, b.kind === 3 ? "#8cff15" : b.kind ? "#ff6327" : "#ff2685");
    oval(b.x, b.y, b.r * 0.6, b.r * 0.6, "#fff6b8");
  }
  for (let b of beams) {
    let decay = b.time / b.max,
      dx = b.tx - b.x,
      dy = b.ty - b.y;
    glow(b.x, b.y, 1.52, 1.52, b.c, decay * 1.72);
    glow(
      (b.x + b.tx) / 2,
      (b.y + b.ty) / 2,
      Math.hypot(dx, dy) * 1.8,
      b.r * 5,
      b.c,
      decay * 0.88,
      Math.atan2(dy, dx),
    );
    ink.globalAlpha = decay;
    line(b.x, b.y, b.tx, b.ty, "#" + b.c.toString(16).padStart(6, "0"), b.r);
    line(b.x, b.y, b.tx, b.ty, "#fffcd4", b.r * 0.39);
  }
  if (boost > 0) {
    let r = (0.55 - boost) * 34;
    ink.globalAlpha = Math.min(1, boost * 3);
    ring(p.x, p.y + 1, r, "#65ffe5", boost * 0.6);
    ring(p.x, p.y + 1, r * 0.82, "#e5ffff", boost * 0.24);
  }
  for (let l of labels) {
    if (!viewOf(l.x)) continue;
    ink.globalAlpha = Math.min(1, l.time * 3);
    letters(l.text, l.x, l.y, l.big ? 0.78 : 0.49, l.color);
  }
  ink.globalAlpha = 1;
  endDraw();
  hud();
}
function setText(k, str) {
  let s = String(str);
  if ($(k).textContent !== s) $(k).textContent = s;
}
function bar(k, value) {
  let s = Math.round(100 * clamp(value, 0, 1)) + "%";
  if ($(k).style.width !== s) $(k).style.width = s;
}
let displayScore = -1;
function hud() {
  if (displayScore !== score) {
    displayScore = score;
    setText("score", score.toLocaleString("de-DE"));
  }
  setText("hp", p.hp);
  setText("hpMax", "/ " + p.max);
  bar("red", p.hp / p.max);
  bar("dodge", 1 - p.cd / p.rollTime);
  refreshFort();
  radar();
  const boss = mode === "active" ? foes.find((f) => f.boss && f.hp > 0) : null;
  if ($("bossStatus").hidden !== !boss) $("bossStatus").hidden = !boss;
  if (boss) {
    setText("bossName", Bosse.name(boss.bossId));
    setText("bossHP", Math.ceil(boss.hp) + " / " + Math.ceil(boss.max));
    bar("bossFill", boss.hp / boss.max);
  }
  if ($("gunPic").dataset.gun !== String(p.gun)) $("gunPic").dataset.gun = p.gun;
  setText("gun", p.reload > 0 ? "NACHLADEN …" : p.gun + 1 + " · " + arsenal[p.gun].title.toUpperCase());
  setText("ammo", p.ammo[p.gun]);
  setText("reserve", "/ " + cap(p.gun));
  bar("rounds", p.reload > 0 ? 1 - p.reload / (arsenal[p.gun].load * p.speed) : p.ammo[p.gun] / cap(p.gun));
  setText(
    "bonus",
    (combo > 1 ? combo + "× KOMBO   ·   " : "") +
      "NOVA " +
      (p.charge >= 100 ? "[Q]" : Math.floor(p.charge) + " %"),
  );
  setText(
    "hint",
    p.charge >= 100
      ? "Q  ·  Sternennova bereit"
      : t < 11
        ? "A/D  Laufen   ·   W  Sprung   ·   ⇧  Rolle   ·   1–3  Waffen"
        : "",
  );
  if ($("toast").hidden !== banner <= 0) $("toast").hidden = banner <= 0;
  if (flash > 0 || $("hurt").style.opacity !== "0") $("hurt").style.opacity = flash;
  setText(
    "fps",
    cfg.show
      ? Math.round(fps) +
          " FPS · " +
          fpsInfo.particles +
          " Partikel · " +
          fpsInfo.calls +
          " Draw Calls · " +
          Math.round(perf * 100) +
          "%"
      : "",
  );
}
const controls = [
  ["Dorfgebäude / Karte / Welle", "E / K / Enter"],
  ["Baupause / Automatik", "B / G"],
  ["Trupp rufen / Stellung halten", "T V / H"],
  ["Laufen", "A / D"],
  ["Springen & Doppelsprung", "W / Leertaste"],
  ["Ducken für engere Streuung", "S / Strg"],
  ["Plattform verlassen", "S + W"],
  ["Ausweichrolle", "Shift / E"],
  ["Zielen & schießen", "Maus + Linksklick"],
  ["Autoangriff halten (−28 %)", "F halten"],
  ["Waffe wechseln", "1 / 2 / 3 · Mausrad"],
  ["Nachladen / Sternennova", "R / Q"],
  ["Pause / Ton", "Esc / M"],
];
let choices = [];
function dialog(which) {
  sub = which;
  let h = "",
    out = "",
    btn = "",
    panel = $("panel");
  let button = (id, title, main = false) =>
    '<button id="' + id + '" class="' + (main ? "primary" : "secondary") + '">' + title + "</button>";
  if (which === "controls") {
    h = "Steuerung";
    out = controls.map(([n, v]) => '<div class="row">' + n + "<kbd>" + v + "</kbd></div>").join("");
    btn = button("back", "Zurück", true);
  } else if (which === "options") {
    h = "Optionen";
    out =
      (mode === "menu"
        ? '<label class="row">Schwierigkeit<select id="difficulty">' + challengeOptions + "</select></label>"
        : "") +
      '<label class="row">Angriff der Heldin<select id="auto"><option value="0">Manuell</option><option value="1">Automatisch</option></select></label><p>Automatik schießt auf nahe Gegner mit 28 % weniger Schaden. Linksklick hat Vorrang. Türme feuern immer selbst.</p>' +
      '<label class="row">Soundtrack<select id="songMode"><option value="-1">Dynamisch</option>' +
      music.names.map((name, i) => '<option value="' + i + '">' + name + "</option>").join("") +
      "</select></label>" +
      ["music", "fx"]
        .map(
          (k, i) =>
            '<label class="row">' +
            (i ? "Effekte" : "Musik") +
            '<input id="' +
            k +
            '" type="range" min="0" max="100" value="' +
            cfg[k] * 100 +
            '"></label>',
        )
        .join("") +
      '<label class="row">Grafik<select id="quality"><option value="auto">Automatisch</option><option value="high">Hoch</option><option value="low">Sparsam</option></select></label>' +
      ["shake", "show"]
        .map(
          (k, i) =>
            '<label class="row">' +
            (i ? "FPS anzeigen" : "Kamerawackeln") +
            '<input id="' +
            k +
            '" type="checkbox" ' +
            (cfg[k] ? "checked" : "") +
            "></label>",
        )
        .join("");
    btn = button("back", "Übernehmen", true);
  } else if (which === "pause") {
    h = "Pause";
    out =
      "<p>Welle " +
      (pauseOrigin === "build" && !fest.midwave ? waves + 1 : waves) +
      " · " +
      kills +
      " Abschüsse · " +
      score +
      " Punkte</p><p>" +
      challengeNames[cfg.challenge] +
      "  ·  ♫ " +
      music.title +
      "</p>";
    btn =
      button("resume", "Weiterspielen", true) +
      button("help", "Steuerung") +
      button("opt", "Optionen") +
      button("exit", "Lauf beenden");
  } else if (which === "confirm") {
    h = "Lauf beenden?";
    out = "<p>Im Hauptmenü kannst du am letzten Dorfstand weiterspielen.</p>";
    btn = button("back", "Zurück", true) + button("home", "Beenden");
  } else if (which === "lost") {
    h = "Festung gefallen";
    out =
      "<p>Welle " +
      waves +
      " · " +
      kills +
      " Abschüsse · " +
      score.toLocaleString("de-DE") +
      ' Punkte</p><div class="row">Rekord <big>' +
      cfg.record.toLocaleString("de-DE") +
      "</big></div>";
    btn =
      button("again", "Zum Dorf", true) +
      button("restartTown", "Ab Dorfeingang") +
      button("home", "Hauptmenü");
  } else if (which === "reset") {
    h = "Neuer Feldzug?";
    out =
      "<p>Ein Neustart ersetzt deine gesicherten Dörfer und alle Ausbauten. Deine Rekorde bleiben erhalten.</p>";
    btn = button("back", "Zurück", true) + button("resetRun", "Neu beginnen");
  } else if (which === "upgrade") {
    h = "Wähle ein Upgrade";
    let pool = upgrades.filter(([name, , , icon, limit]) => !limit || (p.levels[name] || 0) < limit);
    if (pool.length < 3)
      pool.push(
        ["Kriegskasse", "15 Eisen für die Burg.", () => (fest.iron += 15), "cup"],
        ["Stahlguss", "1 Stahl für den Ausbau.", () => fest.steel++, "setting"],
      );
    choices = [];
    while (choices.length < 3) choices.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    out =
      "<p>Welle " +
      waves +
      ' geschafft. Vor der nächsten Welle erhältst du 12 Leben und volle Magazine.</p><div class="cards">' +
      choices
        .map(
          ([name, desc, fn, icon], i) =>
            '<button data-choice="' +
            i +
            '" style="--tone:' +
            ["#ffcd31", "#6affde", "#ff78ae"][i] +
            '"><small>[' +
            (i + 1) +
            "]   STUFE " +
            ((p.levels[name] || 0) + 1) +
            '</small><svg><use href="#' +
            icon +
            '"/></svg><big>' +
            name +
            "</big><span>" +
            desc +
            "</span></button>",
        )
        .join("") +
      "</div>";
    lock = performance.now() + 240;
  }
  panel.className = which === "upgrade" ? "wide" : "";
  panel.innerHTML = "<h3>" + h + "</h3>" + out + (btn ? '<div class="actions">' + btn + "</div>" : "");
  $("overlay").hidden = false;
  const handlers = {
    back: back,
    resume: resume,
    help: () => dialog("controls"),
    opt: () => dialog("options"),
    again: () => Reise.load(),
    restartTown: () => Reise.load(fest.chapter, true),
    resetRun: () => start(false),
    exit: () => dialog("confirm"),
    home: () => {
      syncBest();
      change("menu");
      music.pause();
    },
  };
  for (let k in handlers) if ($(k)) $(k).onclick = handlers[k];
  if (which === "options") {
    if ($("difficulty")) {
      $("difficulty").value = cfg.challenge;
      $("difficulty").onchange = () => {
        cfg.challenge = Number($("difficulty").value);
        persist();
      };
    }
    $("songMode").value = cfg.song;
    $("songMode").onchange = () => {
      cfg.song = Number($("songMode").value);
      persist();
      music.play().catch(() => {});
    };
    $("auto").value = +cfg.auto;
    $("auto").onchange = () => {
      cfg.auto = $("auto").value === "1";
      persist();
    };
    $("quality").value = cfg.quality;
    for (let key of ["music", "fx", "quality", "show", "shake"])
      $(key).oninput = (e) => {
        cfg[key] =
          e.target.type === "range"
            ? e.target.value / 100
            : e.target.type === "checkbox"
              ? e.target.checked
              : e.target.value;
        if (key === "music") {
          cfg.mute = false;
          music.play().catch(() => {});
        }
        volume();
        persist();
      };
  }
  for (let b of panel.querySelectorAll("[data-choice]")) b.onclick = () => choose(+b.dataset.choice);
}
function choose(i) {
  if (mode !== "upgrade" || performance.now() < lock) return;
  let [key, , apply] = choices[i];
  p.levels[key] = (p.levels[key] || 0) + 1;
  apply(p);
  openYard(false);
}
function back() {
  if (sub === "options") {
    perf = cfg.quality === "low" ? 0.65 : 1;
    if (ready) {
      resize();
      if (mode === "paused") render();
    }
    if (mode !== "active") music.pause();
  }
  if (mode === "paused") dialog("pause");
  else {
    $("overlay").hidden = true;
    sub = "";
  }
}
function resume() {
  if (mode === "paused") {
    if (pauseOrigin === "build") {
      change("build");
      Bau.open();
      refreshFort();
    } else change("active");
    music.play().catch(() => {});
    last = performance.now();
    acc = 0;
  }
}
function pause() {
  if (mode === "active" || mode === "build") {
    pauseOrigin = mode;
    change("paused");
    music.pause();
    dialog("pause");
  }
}
function mute() {
  cfg.mute = !cfg.mute;
  volume();
  persist();
}
function pointer(e) {
  aim.screen = (e.clientX / innerWidth - 0.5) * 28;
  aim.x = aim.screen + soft;
  aim.y = (1 - e.clientY / innerHeight) * H - base;
}
$("world").onpointerdown = (e) => {
  if (mode === "active" && e.button === 0 && !e.target.closest("button")) {
    pointer(e);
    aim.down = true;
    pressed.mouse = true;
  }
};
window.addEventListener("pointermove", pointer);
window.addEventListener("pointerup", () => (aim.down = false));
window.addEventListener("wheel", (e) => {
  if (mode === "active") selectGun((p.gun + (e.deltaY > 0 ? 1 : 2)) % 3);
});
window.addEventListener("blur", pause);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) pause();
});
window.addEventListener("keydown", (e) => {
  let c = e.code;
  if (e.altKey || e.metaKey || e.repeat) return;
  if (c === "KeyM") return mute();
  if (mode === "active" || (mode === "build" && !Bau.busy)) {
    const unit = ["KeyT", "KeyV"].indexOf(c);
    if (unit >= 0) return callUnit(fest.slots[unit]);
    if (c === "KeyH" && mode === "active") return rally();
  }
  if (c === "KeyG" && ["active", "build"].includes(mode)) return autoSwitch();
  if (c === "KeyB" && mode === "active") return openYard(true);
  if (mode === "build") {
    if (Bau.key(c)) {
      e.preventDefault();
      return;
    }
    if (
      ["KeyA", "KeyD", "KeyW", "KeyS", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(c)
    ) {
      e.preventDefault();
      ctrl[c] = pressed[c] = true;
      return;
    }
  }
  if (c === "Escape" || c === "KeyP") {
    if (mode === "active" || mode === "build") pause();
    else if (sub === "pause") resume();
    else if (["options", "controls", "confirm", "reset"].includes(sub)) back();
    return;
  }
  if (mode === "upgrade" && /^Digit[123]$/.test(c)) return choose(+c.at(-1) - 1);
  if (mode === "active") {
    e.preventDefault();
    ctrl[c] = true;
    pressed[c] = true;
  } else if (mode === "menu" && !sub && c === "Enter" && document.activeElement === document.body)
    start(true);
});
window.addEventListener("keyup", (e) => (ctrl[e.code] = false));
$("pause").onclick = pause;
$("audio").onclick = mute;
$("fullBtn").onclick = () => {
  (document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen()
  ).catch(() => {});
};
$("go").onclick = () => start(true);
$("newGame").onclick = () => dialog("reset");
Reise.menu();
$("controls").onclick = () => dialog("controls");
$("options").onclick = () => dialog("options");
for (let i = 0; i < 32; i++) {
  let s = document.createElement("i");
  s.style.cssText =
    "left:" + rnd(-10, 95) + "%;animation-delay:-" + rnd(0, 12) + "s;animation-duration:" + rnd(4, 12) + "s";
  $("sparks").append(s);
}
// Show a stable paused frame again if a browser resize clears the canvases.
addEventListener("resize", () => {
  if (ready && p && ["paused", "lost", "upgrade"].includes(mode)) render();
});
let last = performance.now(),
  acc = 0,
  framesN = 0,
  interval = 0;
function loop(time) {
  let delta = (time - last) * 0.001;
  last = time;
  music.tick(Math.min(0.1, Math.max(0, delta)));
  if (mode === "build") {
    timed += Math.max(0, delta);
    if (timed >= 0.025) {
      if (!fest.midwave) {
        const h = Math.min(0.1, timed);
        t += h;
        Bau.tick(h);
        sparks.step(h);
      }
      timed = 0;
      render();
    }
  }
  if (mode === "crossing") {
    Reise.step(clamp(delta, 0, 0.1));
    render();
  }
  if (mode === "active") {
    interval += delta;
    framesN++;
    if (interval > 1.3) {
      fps = framesN / interval;
      interval = framesN = 0;
      if (cfg.quality === "auto") {
        let next = clamp(perf + (fps < 45 ? -0.15 : fps > 57 ? 0.05 : 0), 0.55, 1);
        if (next !== perf) {
          perf = next;
          if (renderer)
            renderer.setSize(Math.ceil(innerWidth * R * perf), Math.ceil(innerHeight * R * perf), false);
        }
      }
    }
    acc += Math.min(0.1, Math.max(0, delta));
    while (acc >= 1 / 90 && mode === "active") {
      tick(1 / 90);
      acc -= 1 / 90;
    }
    render();
  }
  requestAnimationFrame(loop);
}
syncBest();
volume();
requestAnimationFrame(loop);
