"use strict";
// Arthur und Merlin sind keine Truppenplätze. Nur bei Kollisionen und gegnerischen
// Angriffen werden sie zusammen mit dem Trupp als mögliche Ziele angeboten.
window.Helden = (() => {
  const img = new Image();
  img.src = new URL("helden/legenden.png", document.currentScript.src).href;
  const team = [],
    defenders = [],
    comets = [],
    tau = 2 * Math.PI;
  const forms = [
    {
      body: [0, 0, 624, 483],
      hip: [317, 411],
      fist: [563, 248],
      shoulder: [405, 259],
      arm: "M405 207L454 160H623V394H403L393 314L432 240Z",
      hand: [522, 192, 87, 105],
      weapon: [1195, 0, 201, 481],
      handle: [1293, 381],
      size: 0.00356,
      upper: [728, 0, 190, 228],
      lower: [731, 149, 235, 259],
      shoe: [748, 385, 210, 93],
      ankle: [821, 32, 835, 200, 810, 403, 463],
    },
    {
      body: [0, 488, 624, 535],
      hip: [313, 947],
      fist: [568, 765],
      shoulder: [403, 811],
      arm: "M413 777L475 695H624V1023H404L399 929L419 835Z",
      hand: [532, 714, 85, 91],
      weapon: [1204, 485, 185, 539],
      handle: [1294, 780],
      size: 0.00328,
      upper: [718, 512, 197, 225],
      lower: [712, 697, 254, 234],
      shoe: [722, 899, 242, 115],
      ankle: [824, 560, 806, 731, 801, 922, 996],
    },
  ];
  // Beim Laden die Gelenke und Griffpunkte aus dem Atlas trennen. Kein
  // Pixel-Lesezugriff nötig, damit auch die lokale file://-Version läuft.
  function part(box, mask = null, reverse = false, tint = null) {
    const [x, y, w, h] = box;
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const k = c.getContext("2d");
    k.translate(-x, -y);
    if (mask) {
      const path = new Path2D(mask);
      if (reverse) path.rect(x, y, w, h);
      k.clip(path, "evenodd");
    }
    k.drawImage(img, 0, 0);
    if (tint) {
      k.globalCompositeOperation = "source-atop";
      k.fillStyle = tint;
      k.fillRect(x, y, w, h);
    }
    return { image: c, x, y };
  }
  const done = img.decode().then(() => {
    forms.forEach((g) => {
      g.torso = [part(g.body, g.arm, true), part(g.body, g.arm, true, "#fff1c6be")];
      g.sleeve = part(g.body, g.arm);
      g.glove = part(g.hand);
      g.gear = part(g.weapon);
      g.leg = [null, "#190d347d"].map((shade) => [
        part(g.upper, null, false, shade),
        part(g.lower, null, false, shade),
        part(g.shoe, null, false, shade),
      ]);
    });
  });
  function allies() {
    if (!team.length) return trupp;
    defenders.length = 0;
    for (const u of trupp) defenders.push(u);
    for (const u of team) if (u.hp > 0) defenders.push(u);
    return defenders;
  }
  function camp() {
    team.length = comets.length = defenders.length = 0;
    for (let i = 0; i < 2; i++) {
      if (!fest.heroes?.[i]) continue;
      const max = Math.round([450, 270][i] * (1 + 0.13 * (fest.level - 1) + 0.17 * fest.chapter));
      team.push({
        kind: i,
        x: i ? -12.85 : -11.05,
        dir: 1,
        vx: 0,
        max,
        hp: max,
        guard: 0,
        hit: 0,
        cd: 0,
        step: 0,
        charge: i ? 0.41 : 0.5,
        action: null,
        target: null,
      });
    }
  }
  const valid = (e) => e && e.entry <= 0 && e.hp > 0;
  const power = () => (1 + 0.135 * (fest.level - 1)) * Math.pow(1.165, fest.chapter);
  function seek(u) {
    let pick = null,
      best = Infinity,
      count = 0;
    for (const e of foes) {
      if (!valid(e) || (!u.kind && e.fly)) continue;
      const d = Math.abs(u.x - e.x);
      if (d < (u.kind ? 13 : 4.3)) count++;
      const score =
        d -
        (e.x < u.x - 1 ? 1.15 : 0) -
        (e.boss ? 1.1 : 0) -
        (u.target === e ? 1 : 0) -
        (u.kind && e.fly ? 3.5 : 0);
      if (score < best) {
        best = score;
        pick = e;
      }
    }
    u.target = pick;
    return count;
  }
  function walk(u, goal, dt, speed) {
    const dx = clamp(goal, -10.45, portalX - 1.6) - u.x;
    const want = Math.abs(dx) < 0.09 ? 0 : clamp(dx * 7, -speed, speed);
    u.vx += (want - u.vx) * Math.min(1, dt * 15);
    const shift = u.vx * dt;
    u.x += shift;
    u.step += shift;
    if (Math.abs(u.vx) > 0.35) u.dir = Math.sign(u.vx);
  }
  // Im Gegensatz zum Haltebefehl H bewegen sich beide unabhängig zur Front.
  function orders(u, dt) {
    const count = seek(u),
      e = u.target;
    let goal = portalX - (u.kind ? 8 : 2.5);
    const dx = e ? e.x - u.x : Infinity,
      d = Math.abs(dx),
      side = dx < 0 ? -1 : 1;
    const reach = u.kind ? 12.8 : e?.boss ? 2.36 : 1.93;
    if (e) {
      if (!u.kind) goal = d < 1.38 ? u.x : e.x - side * 1.22;
      else if (d > 10.9) goal = e.x - side * 9;
      else if (d < 3 && !e.fly) goal = u.x - side * 2.35;
      else goal = u.x;
    }
    if (!e || d > reach || u.kind) {
      for (const q of trupp) {
        const dist = u.x - q.x;
        if (q.hp > 0 && Math.abs(dist) < 1.17) goal += Math.sign(dist || 1) * (1.17 - Math.abs(dist)) * 0.85;
      }
    }
    walk(u, goal, dt, u.kind ? 5.7 : 6.95);
    if (!e || d > reach) return;
    u.dir = side;
    const special = u.charge >= 1 && (count >= 2 || e.boss || foes.length === 1);
    if (u.cd > 0 && !special) return;
    const length = special ? (u.kind ? 1.04 : 0.84) : u.kind ? 0.54 : 0.49;
    u.action = { elapsed: 0, length, special, hit: false, target: e, x: e.x };
    if (special) {
      u.charge = 0;
      addText(u.x, 3.8, u.kind ? "Kometenregen" : "Königsschlag", u.kind ? "#69f9ff" : "#ffdc62", true);
      fx(u.kind ? "frost" : "horn", u.x, 0.8);
    }
    u.cd = special ? length + 0.25 : u.kind ? 0.94 : 0.8;
  }
  function slash(u, a) {
    const special = a.special;
    fx(special ? "nova" : "impact", u.x, 0.8);
    if (special && viewOf(u.x)) hitStop(0.09);
    for (const e of foes) {
      if (!valid(e)) continue;
      const dx = (e.x - u.x) * u.dir;
      if (special ? Math.hypot(dx, e.y) > 4.3 : e.fly || dx < -0.67 || dx > 2.66) continue;
      damage(e, (special ? 171 : 56) * power(), special);
      if (!e.boss) e.knock = Math.sign(e.x - u.x) * (special ? 1.52 : 0.48);
      sparks.burst(e.x, e.y + 0.85, colors.gold, special ? 12 : 5, 4);
    }
    if (special) sparks.burst(u.x, 1.35, colors.gold, 26, 6);
  }
  // Die Einschlagsorte sind beim Zaubern festgelegt. Mehrere überlappende
  // Treffer desselben Schauers schwächen sich ab, besonders bei Bossen.
  function cast(u, a) {
    fx("frost", u.x, 0.73);
    const e = valid(a.target) ? a.target : foes.find((f) => valid(f) && Math.abs(f.x - u.x) < 13);
    if (!a.special) {
      if (!e) return;
      const [x, y] = tip(u);
      blast(x, y, e.x, e.y + e.h * 0.5, 0x71edff, 0.123);
      damage(e, 65 * power());
      return;
    }
    const center = e ? e.x : a.x;
    const batch = new Set();
    for (let i = 0; i < 5; i++) {
      const delta = [0, 1.7, -2.1, 3.45, -3.95][i];
      const x = clamp(center + delta, -10.6, portalX);
      comets.push({ x, clock: -0.19 * i, batch });
    }
  }
  function shower(dt) {
    for (let i = comets.length - 1; i >= 0; i--) {
      const m = comets[i];
      m.clock += dt;
      if (m.clock >= 0.52 && !m.struck) {
        m.struck = true;
        fx("mortar", m.x, 0.61);
        sparks.burst(m.x, 0.18, 0x61eaff, 17, 6);
        for (const e of foes) {
          if (!valid(e) || Math.abs(e.x - m.x) > 2.24 || e.y > 5.3) continue;
          damage(e, (m.batch.has(e) ? 38 : 120) * power(), true);
          m.batch.add(e);
        }
      }
      if (m.clock > 0.84) comets.splice(i, 1);
    }
  }
  function step(dt) {
    if (mode === "crossing") comets.length = 0;
    for (const u of team) {
      if (u.hp <= 0) continue;
      u.guard = Math.max(0, u.guard - dt);
      u.hit = Math.max(0, u.hit - dt);
      if (mode === "crossing") {
        u.action = u.target = null;
        walk(u, portalX - 1.7 - u.kind * 1.8, dt, 8.75);
        continue;
      }
      u.cd -= dt;
      u.charge = Math.min(1, u.charge + dt / (u.kind ? 10.4 : 8.6));
      const a = u.action;
      if (!a) {
        orders(u, dt);
        continue;
      }
      u.vx *= Math.max(0, 1 - 18 * dt);
      a.elapsed += dt;
      const q = a.elapsed / a.length;
      if (!a.hit && q >= (a.special ? 0.43 : 0.47)) {
        a.hit = true;
        if (u.kind) cast(u, a);
        else slash(u, a);
      }
      if (q >= 1) u.action = null;
    }
    shower(dt);
  }

  // Arme, Beine und Waffen werden an ihren Gelenken gedreht. Die Schrittphase
  // hängt vom zurückgelegten Weg ab, auch wenn Merlin rückwärts ausweicht.
  function stamp(k, s) {
    k.drawImage(s.image, s.x, s.y);
  }
  function leg(k, g, u, far, hip, run, phase) {
    const [hx, hy, kx, ky, fx, fy, heel] = g.ankle;
    const a = phase + far * 0.5,
      p = a - Math.floor(a),
      f = Math.max(0, (p - 0.4) / 0.6);
    const stride = p < 0.4 ? 1 - p * 5 : -Math.cos(f * Math.PI);
    const lift = run * Math.sin(f * Math.PI);
    const ox = far ? 30 : -30;
    const dx = (far ? 49 : -49) * (1 - run) + stride * 175 * run;
    const dy = hip - (heel - fy) - 121 * lift;
    const len = Math.max(1, Math.hypot(dx, dy)),
      l1 = ky - hy,
      l2 = fy - ky;
    const along = (l1 * l1 - l2 * l2 + len * len) / (2 * len);
    const offset = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    const jointX = (along * dx + offset * dy) / len;
    const jointY = (along * dy - offset * dx) / len;
    const [thigh, calf, shoe] = g.leg[far];
    k.save();
    k.translate(ox, 0);
    k.save();
    k.rotate(-Math.atan2(jointX, jointY) + Math.atan2(kx - hx, l1));
    k.translate(-hx, -hy);
    stamp(k, thigh);
    k.restore();
    k.save();
    k.translate(dx, dy);
    k.rotate(lift * (0.35 + 0.76 * Math.cos(f * Math.PI)));
    k.translate(-fx, -fy);
    stamp(k, shoe);
    k.restore();
    k.translate(jointX, jointY);
    k.rotate(-Math.atan2(dx - jointX, dy - jointY) + Math.atan2(fx - kx, l2));
    k.translate(-kx, -ky);
    stamp(k, calf);
    k.restore();
  }
  function motion(u) {
    const a = u.action,
      q = a ? Math.min(1, a.elapsed / a.length) : 0;
    const wind = Math.sin(Math.PI * Math.min(1, q / 0.48));
    const swing = Math.sin(Math.PI * clamp((q - 0.26) / 0.74, 0, 1)) ** 0.61;
    const stride = Math.sin(u.step * 2.9) * Math.min(1, Math.abs(u.vx) * 0.35);
    const lift = a?.special ? 1.18 : 1;
    return {
      q,
      arm: (u.kind ? -0.68 : -0.72) * wind * lift + (u.kind ? 0.24 : 0.42) * swing + 0.068 * stride,
      tool: u.kind
        ? 0.09 - 0.49 * wind + (a?.special ? 0.41 : 0.84) * swing
        : 0.26 - 0.43 * wind + 1.23 * swing,
      push: 55 * swing,
      tilt: 0.024 * stride - 0.072 * wind + 0.12 * swing - (u.hit > 0 ? 0.09 : 0),
    };
  }
  // Stabspitze in Weltkoordinaten, gleicher Drehpunkt für Licht und Projektil.
  function tip(u) {
    const g = forms[1],
      m = motion(u);
    const ax = g.shoulder[0] - g.hip[0] + m.push,
      ay = g.shoulder[1] - g.hip[1];
    const x = g.fist[0] - g.shoulder[0],
      y = g.fist[1] - g.shoulder[1];
    const a = m.arm + m.tilt;
    const tx =
      ax * Math.cos(m.tilt) -
      ay * Math.sin(m.tilt) +
      x * Math.cos(a) -
      y * Math.sin(a) +
      458 * Math.sin(a + m.tool);
    const ty =
      ax * Math.sin(m.tilt) +
      ay * Math.cos(m.tilt) +
      x * Math.sin(a) +
      y * Math.cos(a) -
      458 * Math.cos(a + m.tool);
    return [u.x + tx * g.size * u.dir, (height(u, g) - ty) * g.size];
  }
  function height(u, g) {
    const run = Math.min(1, Math.abs(u.vx) * 0.34);
    const phase = (u.step * u.dir) / (g.size * 875);
    return (u.kind ? 418 : 409) - run * (25 + 13 * Math.cos(2 * tau * (phase - 0.1)));
  }
  function portrait(k, u, t) {
    const g = forms[u.kind],
      m = motion(u);
    const run = Math.min(1, Math.abs(u.vx) * 0.34);
    const phase = (u.step * u.dir) / (g.size * 875);
    const hip = height(u, g);
    const [sx, sy] = g.shoulder,
      [x, y] = g.fist;
    k.save();
    k.translate(u.x, 0);
    k.scale(g.size * u.dir, -g.size);
    k.fillStyle = "#130c2f80";
    k.beginPath();
    k.ellipse(0, 0, 224, 31, 0, 0, tau);
    k.fill();
    k.translate(0, -hip);
    leg(k, g, u, 1, hip, run, phase + 0.1);
    leg(k, g, u, 0, hip, run, phase + 0.1);
    k.translate(0, 5 * Math.cos(t * 3.1 + u.kind));
    k.rotate(m.tilt);
    k.translate(-g.hip[0], -g.hip[1]);
    k.fillStyle = u.kind ? "#32123c" : "#17244a";
    k.beginPath();
    k.ellipse(sx - 8, sy + 22, 68, 76, 0, 0, tau);
    k.fill();
    stamp(k, g.torso[u.hit > 0 ? 1 : 0]);
    k.beginPath();
    k.ellipse(sx - 6 + m.push * 0.44, sy + 19, 57, 51, 0, 0, tau);
    k.fill();
    k.translate(sx + m.push, sy);
    k.rotate(m.arm);
    k.translate(-sx, -sy);
    stamp(k, g.sleeve);
    k.save();
    k.translate(x, y);
    k.rotate(m.tool);
    const s = u.kind ? 2.08 : 1.37;
    k.scale(s, s);
    k.translate(-g.handle[0], -g.handle[1]);
    stamp(k, g.gear);
    k.restore();
    stamp(k, g.glove);
    k.restore();
    if (u.kind) {
      const [x, y] = tip(u);
      glow(x, y, 1.02, 1.02, 0x55dfff, 0.47 + 0.14 * Math.sin(t * 5));
    }
  }
  function wave(k, x, y, r, w, color, ratio = 1, left = 0, right = tau) {
    k.beginPath();
    k.ellipse(x, y, r, r * ratio, 0, left, right);
    k.strokeStyle = color;
    k.lineWidth = w;
    k.stroke();
  }
  function attackFX(k, u) {
    const a = u.action;
    if (!a) return;
    const q = a.elapsed / a.length;
    k.save();
    k.translate(u.x, 0);
    k.scale(u.dir, 1);
    if (u.kind) {
      if (a.special) {
        k.globalAlpha = Math.sin(q * Math.PI);
        wave(k, 0, 0.24, 1.46, 0.049, "#48cfff", 0.31);
        wave(k, 0, 0.24, 1.23, 0.027, "#c0feff", 0.31);
        for (let i = 0; i < 8; i++) {
          const r = q * 3 + (i * tau) / 8;
          wave(k, Math.cos(r) * 1.34, 0.24 + 0.42 * Math.sin(r), 0.084, 0.038, "#efffff");
        }
      }
    } else if (q > 0.25 && q < 0.92) {
      const f = (q - 0.25) / 0.67;
      k.globalAlpha = Math.sin(f * Math.PI) * 0.89;
      if (a.special) {
        const radius = 0.56 + 3.89 * Math.min(1, 1.89 * f);
        wave(k, 0, 1.07, radius, 0.16, "#ff920f", 0.3);
        wave(k, 0, 1.07, radius - 0.07, 0.072, "#fff9a3", 0.29);
        wave(k, 0, 0.12, radius, 0.05, "#ffc54f", 0.17);
      }
      const end = 2.1 - 3 * Math.min(1, f * 1.6);
      wave(k, 0.88, 1.85, 1.77, 0.23, a.special ? "#ffbb25" : "#61deff", 1, end, end + 1.75);
      wave(k, 0.88, 1.85, 1.83, 0.08, "#fffddf", 1, end, end + 1.64);
    }
    k.restore();
  }
  function cometFX(k, m) {
    const q = m.clock / 0.52;
    if (q < 0 || !viewOf(m.x, 5)) return;
    k.save();
    if (m.struck) {
      k.globalAlpha = Math.max(0, 1 - (m.clock - 0.52) / 0.32);
      wave(k, m.x, 0.26, 0.45 + Math.max(0, m.clock - 0.52) * 7, 0.107, "#9cfaff", 0.39);
    } else {
      const h = 1 - q * q,
        x = m.x + 3.6 * h,
        y = 0.36 + 9.2 * h;
      wave(k, m.x, 0.12, 0.5 + 0.28 * q, 0.06, "#73f9ff", 0.25);
      glow(x, y, 2.1, 2.2, 0x3394ff, 0.89);
      k.translate(x, y);
      k.rotate(-0.375);
      k.fillStyle = "#6135d6b7";
      k.beginPath();
      k.moveTo(-0.39, 0);
      k.lineTo(-0.13, 3.8);
      k.lineTo(0.027, 2.5);
      k.lineTo(0.24, 3.1);
      k.lineTo(0.39, 0);
      k.closePath();
      k.fill();
      k.fillStyle = "#48e7ff";
      k.beginPath();
      k.arc(0, 0, 0.37, Math.PI, tau);
      k.lineTo(0, 2.48);
      k.fill();
      k.fillStyle = "#f1ffff";
      k.beginPath();
      k.arc(0, 0, 0.25, 0, tau);
      k.fill();
    }
    k.restore();
  }
  function draw(t) {
    const k = ink;
    k.save();
    for (const u of team) {
      if (u.hp <= 0 || !viewOf(u.x, 4.6)) continue;
      portrait(k, u, t);
      attackFX(k, u);
      if (mode === "crossing") continue;
      const x = u.x - 0.72,
        y = 3.16;
      k.fillStyle = "#160f2b";
      k.fillRect(x - 0.04, y - 0.045, 1.32, 0.265);
      k.fillStyle = "#6effae";
      k.fillRect(x, y + 0.075, 1.24 * (u.hp / u.max), 0.1);
      k.fillStyle = u.kind ? "#49d9ff" : "#ffbf35";
      k.fillRect(x, y, 1.24 * u.charge, 0.052);
      k.save();
      k.translate(x - 0.09, y + 0.09);
      k.rotate(Math.PI * 0.25);
      k.strokeStyle = "#160f2b";
      k.lineWidth = 0.043;
      k.fillRect(-0.104, -0.104, 0.208, 0.208);
      k.strokeRect(-0.104, -0.104, 0.208, 0.208);
      k.restore();
    }
    for (const m of comets) cometFX(k, m);
    k.restore();
  }
  return { ready: () => done, camp, step, draw, allies };
})();
