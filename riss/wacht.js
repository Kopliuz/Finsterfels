"use strict";
const gateX = -11.95,
  sideRoad = -10.64;
let fest,
  sky,
  revival = 0,
  timed = 0,
  pauseOrigin = "active";
const stronghold = $("world");
stronghold.insertAdjacentHTML(
  "beforeend",
  `<div id="fortbar"><div id="fortinfo"><b id="level"></b><span id="keepHP"></span></div><div class="meter"><div id="keepFill"></div></div><div id="ward"></div></div>
<div id="stocks"><b id="iron"></b><b id="steel"></b></div><button id="manage">B · Bauen</button><button id="aimer"></button>
<div id="objective"></div><div id="revival"></div>`,
);
function freshFort() {
  fest = {
    hp: 280,
    max: 280,
    level: 1,
    iron: 56,
    steel: 0,
    shield: 0,
    selected: -1,
    chapter: 0,
    castle: 0,
    forge: Array(7).fill(0),
    slots: [0, 1],
    reserve: [],
    heroes: [false, false],
    midwave: false,
    towers: Array(2).fill(null),
    cool: 0.75,
    flash: 0,
    healing: 5,
  };
  trupp.length = 0;
  revival = timed = 0;
  p.x = -5.4;
  openYard(false);
}
function openYard(during, restoring = false) {
  if (during && mode === "active") savedCamera = soft;
  soft = 0;
  fest.midwave = during;
  if (!during) {
    prepareMarch(waves + 1);
    campTrupp(!restoring);
    Helden.camp();
    picks.length = 0;
    sky = Welten.set(waves + 1);
    backdrop = sky.night ? "night" : "land";
    p.vx = p.vy = p.inv = p.fire = p.reload = p.cd = 0;
    for (const tower of fest.towers) {
      if (!tower) continue;
      tower.cd = tower.angle = tower.kick = 0;
      tower.face = 1;
    }
    fest.flash = 0;
    fest.cool = 0.75;
    fest.shield = 0;
    p.dir = 1;
    p.roll = 0;
    banner = 0;
    camShake = flash = 0;
    boost = 0;
    p.y = 0;
    p.on = true;
    p.duck = false;
    p.x = -5.4;
    if (revival > 0) p.hp = p.max;
    revival = 0;
    p.hp = clamp(p.hp, 1, p.max);
    p.jumps = 0;
    labels.length = 0;
    sparks.n = 0;
  }
  change("build");
  if (!during) Reise.save();
  Bau.open();
  refreshFort();
}
function launchWave() {
  if (mode !== "build") return;
  if (fest.midwave) {
    soft = savedCamera;
    aim.x = soft + aim.screen;
    change("active");
  } else {
    Reise.save();
    p.vx = 0;
    fest.shield =
      (fest.castle === 0 ? 15 * fest.level : 0) + 40 * fest.towers.filter((a) => a?.defense === 1).length;
    fest.healing = 5;
    nextWave();
  }
  fest.midwave = false;
  last = performance.now();
  acc = 0;
  framesN = interval = 0;
}
function autoSwitch() {
  cfg.auto = !cfg.auto;
  persist();
  setText("aimer", cfg.auto ? "G · Automatik" : "G · Manuell");
}
$("aimer").onclick = autoSwitch;
$("manage").onclick = () => openYard(true);
function refreshFort() {
  const pre = mode === "build" && !fest.midwave;
  setText(
    "level",
    (fest.level < 5 ? Bau.stages[fest.level - 1] : Reise.keeps[fest.castle]) + "  " + fest.level,
  );
  setText("keepHP", fest.hp + " / " + fest.max + (fest.shield ? "  +" + fest.shield + " 🛡" : ""));
  bar("keepFill", fest.hp / fest.max);
  bar("ward", fest.shield / 200);
  setText("iron", fest.iron + " Eisen");
  setText("steel", fest.steel + " Stahl");
  setText("aimer", cfg.auto ? "G · Automatik" : "G · Manuell");
  setText("revival", revival > 0 ? "Rückkehr in " + Math.ceil(revival) + " s" : "");
  squadLabel();
  labelMarch(pre);
}
function strikeGate(amount) {
  if (mode !== "active") return;
  let n = Math.round(amount * (1 + 0.042 * (waves - 1))),
    absorbed = Math.min(n, fest.shield);
  fx(absorbed >= n ? "shield" : "gate", Math.max(gateX, soft - 9), 0.95);
  fest.shield -= absorbed;
  fest.hp = Math.max(0, fest.hp - n + absorbed);
  fest.flash = 0.14;
  hitStop(0.105);
  addText(-11.25, 4.22, "−" + n, absorbed ? "#74ecff" : "#ff5166", true);
  sparks.burst(-10.84, 1.35, absorbed ? colors.aqua : colors.red, 24);
  if (!fest.hp) {
    syncBest();
    change("lost");
    dialog("lost");
  }
}
function siege(e, dt) {
  e.hit -= dt;
  e.cool -= dt;
  e.slow -= dt;
  e.strike = Math.max(0, e.strike - dt);
  if (e.burn > 0) {
    e.burn -= dt;
    e.ember -= dt;
    if (e.ember <= 0) {
      e.ember = 0.5;
      damage(e, e.fireDmg);
      sparks.burst(e.x, e.y + 0.45, colors.red, 4);
    }
  }
  if (e.hp <= 0) return;
  if (e.entry > 0) {
    e.entry -= dt;
    if (e.entry <= 0) {
      sparks.burst(e.x, e.y + e.h * 0.5, colors.purple, 23, 4, 0);
      if (!e.boss) fx(e.type, e.x, 0.61);
    }
    return;
  }
  if (e.boss) Bosse.step(e, dt);
  else marchEnemy(e, dt);
}
function blast(x, y, tx, ty, c, r = 0.085) {
  beams.push({ x, y, tx, ty, c, r, time: 0.15, max: 0.15 });
  sparks.burst(tx, ty, c, 7, 3);
}
function rangeOf(a) {
  return plans[a.type].range + 0.4 * (a.level - 1);
}
function defenseTick(dt) {
  fest.flash -= dt;
  fest.cool -= dt;
  if ((fest.healing -= dt) <= 0) {
    fest.healing += 5;
    let n = fest.towers.filter((a) => a?.defense === 2).length * 2;
    if (n > 0 && fest.hp < fest.max) {
      fest.hp = Math.min(fest.max, fest.hp + n);
      addText(gateX, 4, "+" + n, "#76ffbf");
    }
  }
  if (fest.cool <= 0) {
    const first = foes.find(
      (e) => e.hp > 0 && e.entry <= 0 && e.x - gateX < 5.2 + fest.level * 0.8 + (fest.castle === 2 ? 3 : 0),
    );
    if (first) {
      fest.cool = 1.38 - 0.076 * fest.level;
      fx("keep", gateX, 0.83);
      const tint = [0x77faff, 0xff8829, 0xc389ff][fest.castle];
      const dmg = (12 + fest.level * 11) * Math.pow(1.13, fest.chapter);
      blast(gateX, 3.8, first.x, first.y + 1, tint);
      if (fest.castle === 1) {
        sparks.burst(first.x, 1, tint, 16);
        for (const e of foes)
          if (e !== first && e.hp > 0 && e.entry <= 0 && Math.abs(e.x - first.x) < 2.6) damage(e, dmg * 0.75);
      } else if (fest.castle === 2) {
        first.slow = 1.2;
        first.chill = 0.34;
      }
      damage(first, dmg);
    }
  }
  for (let i = 0; i < ledges.length; i++) {
    const a = fest.towers[i];
    if (!a) continue;
    const x = ledges[i],
      y = topY + 1.42 + 0.135 * a.level,
      k = a.type,
      form = a.form;
    a.kick = Math.max(0, a.kick - dt * 6);
    a.cd -= dt;
    let best = null,
      priority = Infinity;
    for (let f of foes) {
      if (f.hp <= 0 || f.entry > 0 || Math.abs(x - f.x) > rangeOf(a) || (k === 2 && f.fly)) continue;
      const val = f.x - (k === 1 && form === 2 && f.fly ? 20 : 0);
      if (val < priority) {
        best = f;
        priority = val;
      }
    }
    if (!best) continue;
    a.face = best.x >= x ? 1 : -1;
    let rot = Math.atan2(best.y + best.h * 0.55 - y, Math.abs(best.x - x));
    a.angle += ((k === 2 ? 0.2 : Math.max(-0.95, rot)) - a.angle) * Math.min(1, dt * 14);
    if (a.cd > 0) continue;
    let n =
      Math.pow(1.13, fest.chapter) *
      [31, 8, 52, 18][k] *
      [0, 1, 1.46, 1.95, 2.52, 3.21][a.level] *
      (a.attack === 1 ? 1.3 : 1);
    a.cd = [0.91, 0.176, 1.68, 0.78][k] / (a.attack === 2 ? 1.25 : 1) / (k === 1 && form === 1 ? 1.6 : 1);
    a.kick = 1;
    fx(["ballista", "gatling", "mortar", "frost"][k], x, k === 1 ? 0.59 : 0.78);
    const len = 1.09 + 0.035 * a.level;
    const mx = x + (k === 3 ? 0 : a.face * (len * Math.cos(a.angle) - 0.37 * Math.sin(a.angle)));
    const my = y + (k === 3 ? 0.78 : len * Math.sin(a.angle) + 0.37 * Math.cos(a.angle));
    const color = [0xffcd46, 0xff51a8, 0xff6633, 0x67edff][k];
    function fire(f, d) {
      const ty = f.y + f.h * 0.54;
      if (k === 2) {
        let prevX = mx,
          prevY = my;
        for (let i = 1; i <= 9; i++) {
          let u = i / 9,
            x1 = mx + (f.x - mx) * u,
            y1 = my + (ty - my) * u + 7.5 * u * (1 - u);
          beams.push({ x: prevX, y: prevY, tx: x1, ty: y1, c: color, r: 0.085, time: 0.22, max: 0.22 });
          prevX = x1;
          prevY = y1;
        }
      } else blast(mx, my, f.x, ty, color, k === 1 ? 0.06 : 0.11);
      if (k === 3) {
        f.slow = 1.48;
        f.chill = form === 1 ? 0.21 : 0.58;
      }
      damage(f, d);
    }
    if (k === 2) {
      sparks.burst(best.x, 0.77, color, 23, 5);
      if (viewOf(best.x)) hitStop(0.035);
      for (let f of foes)
        if (
          f !== best &&
          f.hp > 0 &&
          f.entry <= 0 &&
          !f.fly &&
          Math.abs(f.x - best.x) < (form === 2 ? 3.4 : 1.85)
        ) {
          if (form === 1) {
            f.burn = 2.1;
            f.ember = 0.45;
            f.fireDmg = n * 0.19;
          }
          damage(f, n * 0.72);
        }
      if (form === 1) {
        best.burn = 2.1;
        best.ember = 0.45;
        best.fireDmg = n * 0.19;
      }
    }
    fire(best, n * (k === 1 && form === 2 && best.fly ? 2.4 : 1));
    if ((k === 0 && form) || (k === 3 && form === 2)) {
      let count = 0;
      for (let f of foes) {
        if (f === best || f.hp <= 0 || f.entry > 0 || Math.abs(f.x - x) > rangeOf(a)) continue;
        if (k === 0 && form === 1) {
          if (f.fly !== best.fly || Math.abs(f.x - best.x) > 4 || ++count > 3) continue;
          blast(best.x, best.y + 0.85, f.x, f.y + 0.85, color);
          damage(f, n * 0.9);
        } else {
          fire(f, n * 0.72);
          if (++count >= 2) break;
        }
      }
    }
  }
}

// One foundation + one pivoted barrel + two independent equipment slots.
function drawFort() {
  const tier = fest.level - 4;
  const h = tier > 0 ? 5.28 + 0.32 * tier : 3.72,
    id = 16 + tier;
  const x = gateX + (tier === 4 ? 0.65 : tier === 3 ? 0.18 : 0);
  if (tier > 0) {
    cast(id, x, 0, h);
    shadow(x, 0, 3.8);
    actor(id, x, 0, h, false, 0, fest.flash > 0);
    glow(x, h * 0.61, 2.4, 2.4, [colors.aqua, colors.gold, colors.purple][fest.castle], 0.56);
    if (fest.castle) actor(fest.castle === 1 ? 71 : 72, x, h * 0.53, 1.42);
  }
  if (fest.shield > 0) {
    ink.strokeStyle = "rgba(87,240,255,.82)";
    ink.lineWidth = 0.066;
    ink.beginPath();
    ink.ellipse(x, 2.52, 2.23, 3.24, 0, -1.2, 1.46);
    ink.stroke();
    glow(x + 1.85, 2.52, 1, 7, 0x33b8ff, 0.32);
  }
  for (let i = 0; i < ledges.length; i++) {
    let a = fest.towers[i],
      cx = ledges[i];
    if (a) {
      let sy = topY,
        bh = 1.42 + 0.135 * a.level,
        body = 73 + (a.level === 5 ? 2 : a.level >= 3 ? 1 : 0);
      cast(body, cx, sy, bh, false, sy);
      shadow(cx, sy, 2.26);
      actor(body, cx, sy, bh);
      let face = a.face || 1,
        angle = a.type === 3 ? 0 : a.angle * face,
        swivel = 65 + a.type + (a.level >= 3 ? 4 : 0);
      const sh = 1.17 + 0.052 * a.level,
        offset = (a.type === 3 ? 0 : 0.32) - a.kick * 0.19;
      const ox = face * offset,
        oy = sh * 0.31;
      const headX = cx + Math.cos(angle) * ox - Math.sin(angle) * oy;
      const headY = sy + bh + Math.sin(angle) * ox + Math.cos(angle) * oy;
      actor(swivel, headX, headY - sh * 0.5, sh, face < 0, angle);
      if (a.attack) actor(75 + a.attack, cx - 0.45, sy + 0.41, 0.62);
      if (a.defense) {
        actor(77 + a.defense, cx + 0.45, sy + 0.41, 0.62);
        if ((a.defense === 1 && fest.shield) || (a.defense === 2 && fest.healing > 4.5))
          glow(
            cx + 0.45,
            sy + 0.72,
            0.96,
            0.96,
            a.defense === 1 ? 0x33bfff : 0x42ff9b,
            0.31 + 0.13 * Math.cos(t * 3),
          );
      }
      if (a.form) actor(79 + a.form, cx, sy + bh - 0.45, 0.47);
      if (a.kick > 0)
        glow(
          headX,
          headY,
          1.75,
          1.4,
          [colors.gold, colors.pink, colors.red, colors.aqua][a.type],
          0.66 * a.kick,
        );
      if (mode === "active")
        letters(["", "I", "II", "III", "IV", "V"][a.level], cx, sy - 0.18, 0.39, "#fff5b4");
    }
    if (mode === "build" && fest.selected === i) {
      let range = a ? rangeOf(a) : Bau.previewRange;
      if (range) {
        let l = Math.max(-14, cx - range),
          r = Math.min(boundary, cx + range);
        ink.fillStyle = "rgba(54,251,211,.13)";
        ink.fillRect(l, -0.37, r - l, 0.72);
        line(l, -0.32, r, -0.32, "#75ffe3", 0.055);
        for (let edge of [l, r]) line(edge, -0.35, edge, 0.43, "#75ffe3", 0.08);
      }
    }
  }
}
