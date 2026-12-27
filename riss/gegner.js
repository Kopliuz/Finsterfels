// Finsterfels • Bewegungsphasen und unabhängige Ausrüstung.
// Alle Gelenkpositionen sind in Pixeln des ursprünglichen Zeichenbogens.
// Die Koordinaten bleiben dadurch unabhängig von Auflösung und Atlasgröße.
window.Gegner = (() => {
  "use strict";
  const X = [0, 296, 591, 887, 1183, 1478],
    Y = [4, 296, 586, 30, 284, 590],
    D = [284, 255, 296, 212, 295, 275];
  const types = ["dolch", null, "axt", null, "stab", null];
  // Ursprung = Schulter beim Kobold, Kragen beim König, Ärmelsaum bei der Hexe.
  const anchors = [
    [
      [128, 173],
      [425, 174],
      [721, 174],
      [1012, 175],
      [1307, 172],
      [1608, 173],
    ],
    [
      [114, 425],
      [412, 427],
      [709, 430],
      [1003, 431],
      [1294, 430],
      [1591, 430],
    ],
    [
      [133, 688],
      [431, 689],
      [716, 692],
      [1005, 692],
      [1295, 686],
      [1588, 686],
    ],
    [
      [57, 132],
      [353, 133],
      [640, 138],
      [933, 139],
      [1234, 129],
      [1525, 136],
    ],
    [
      [128, 426],
      [425, 414],
      [714, 398],
      [1013, 384],
      [1300, 392],
      [1592, 415],
    ],
    [
      [115, 685],
      [405, 681],
      [707, 685],
      [1003, 683],
      [1314, 687],
      [1598, 682],
    ],
  ];
  const feet = [
    [283, 281, 283, 282, 281, 283],
    [537, 537, 537, 537, 537, 537],
    [864, 861, 863, 863, 862, 865],
    [219, 235, 229, 222, 221, 218],
    [546, 548, 558, 549, 554, 547],
    [849, 849, 849, 841, 850, 844],
  ];
  const gears = {};
  let ready = false;
  // Cached vector pieces. Coordinates align with the source sheet; weapon grips
  // are always at (0,0), never baked into the enemy body or the arm.
  function part(id, x, y, w, h, paint) {
    const c = document.createElement("canvas");
    c.width = w * 2;
    c.height = h * 2;
    const g = c.getContext("2d");
    g.scale(2, 2);
    g.translate(-x, -y);
    g.lineJoin = "round";
    g.lineCap = "round";
    function path(d, color, line = "#190e1c", n = 3) {
      const shape = new Path2D(d);
      if (color) {
        g.fillStyle = color;
        g.fill(shape);
      }
      if (line) {
        g.lineWidth = n;
        g.strokeStyle = line;
        g.stroke(shape);
      }
    }
    function ball(a, b, r, color, outline = "#190d20", n = 2) {
      g.beginPath();
      g.arc(a, b, r, 0, Math.PI * 2);
      g.fillStyle = color;
      g.fill();
      if (outline) {
        g.strokeStyle = outline;
        g.lineWidth = n;
        g.stroke();
      }
    }
    paint(path, ball, g);
    gears[id] = { c, x, y, w, h };
  }
  function design() {
    part("dolch", -95, -24, 130, 48, (f, b) => {
      f("M-16 -5 L21 -4 L25 0 L21 6 L-16 5Z", "#6e3624");
      f("M-17 -12 L-55 -10 L-90 -4 Q-74 7 -54 12 L-16 10Z", "#9f9eae");
      f("M-88 -4 L-21 -10 L-21 -3 L-55 0Z", "#fff8e4", null);
      f("M-83 -2 L-51 9 L-19 8 L-19 2 L-54 3Z", "#565166", null);
      f("M-65 -1 L-32 -4 M-37 3 L-32 8 M-29 3 L-26 7", null, "#352f42", 1.8);
      f("M-19 -18 L-12 -14 L-11 13 L-17 18 L-23 13 L-20 -6 L-24 -13Z", "#cd7935");
      b(-17, -2, 4, "#ffec89");
      b(22, 0, 6, "#cf802c");
    });
    part("stab", -102, -38, 130, 76, (f, b) => {
      f("M-74 -6 L21 -4 L27 1 L22 6 L-71 5Z", "#894026");
      f(
        "M-63 -16 L-48 -16 L-37 -9 L-18 -9 L-28 -3 L-46 0 L-48 12 L-63 19 L-79 14 L-49 6 L-58 -8 L-74 -10 L-86 -23 Z",
        "#eca531",
      );
      f("M-45 0 L-24 0 L-20 4 L-34 7Z", "#fdec74");
      f("M-53 -18 L-59 -23 L-48 -23 L-34 -12 L-42 -12Z", "#fbc236");
      b(-68, 0, 16, "#7fc91c");
      b(-69, -1, 12, "#cfff25", null);
      b(-70, -2, 8, "#ffffce", null);
      b(22, 0, 5, "#ffba3c");
    });
    part("axt", -123, -79, 254, 158, (f, b) => {
      f("M-89 -6 L112 -6 L125 0 L111 7 L-89 7Z", "#9f3427");
      f("M-76 -4 L107 -4 L89 -1 L-76 -2Z", "#db5641", null);
      for (let i = 12; i < 75; i += 9) f("M" + i + " -5 l-5 10", null, "#531b1d", 2);
      f("M96 -10 L107 -11 L125 0 L106 11 L96 9 L101 0Z", "#d79438");
      f(
        "M-49 -7 L-53 -21 L-34 -26 Q-18 -15 -19 -44 Q-47 -78 -82 -71 Q-78 -54 -91 -52 L-109 -60 Q-128 -4 -97 42 L-63 70 Q-65 42 -50 31 L-42 32 L-50 9Z",
        "#27202d",
        "#140914",
        5,
      );
      f("M-80 -68 Q-111 -40 -88 30 L-66 63 L-86 49 Q-128 -2 -108 -57 L-93 -49Z", "#ff8c12", null);
      f("M-106 -53 Q-116 20 -65 64 L-88 30 L-97 5 L-90 11 L-98 -26Z", "#ffd93d", null);
      f("M-86 -37 L-73 -55 L-54 -49 L-61 -38 L-84 -23Z M-67 6 L-49 -1 L-53 20 L-62 31Z", "#603f36", null);
      f(
        "M-43 -60 L-59 -31 L-80 -27 L-72 -12 L-82 10 L-61 36 L-58 24 L-59 8 L-46 -7 L-57 -18 L-55 -28Z",
        "#f44c0b",
        null,
      );
      f(
        "M-64 -34 L-72 -22 L-91 -19 M-72 -22 L-64 -5 L-73 7 L-65 28 M-57 -30 L-48 -48 M-95 28 L-84 19 L-82 4",
        null,
        "#ffd72e",
        3.3,
      );
      f("M-87 -68 Q-55 -78 -20 -45 L-22 -35 L-30 -30 L-39 -38 L-46 -32 L-60 -36 L-56 -43Z", "#dc892f");
      f("M-85 -66 Q-58 -71 -25 -44", null, "#fff093", 3);
      f("M-53 -15 L-36 -16 L-31 -8 L-30 10 L-43 16 L-55 9Z", "#ce7a29");
      f(
        "M-103 -31 L-98 -16 L-101 -9 M-96 -4 L-89 3 M-92 24 L-84 27 M-78 -17 L-72 -14 M-75 -43 L-82 -39 M-77 21 L-73 28",
        null,
        "#fc9133",
        2,
      );
      b(-44, 0, 9, "#75271e");
      b(-45, -2, 4, "#fff2a1", null);
    });
    for (const [id, n, base, shade, light] of [
      ["goblin", 12, "#98a137", "#495321", "#e2e87a"],
      ["mage", 9, "#db9472", "#784833", "#ffe1b7"],
      ["royal", 14, "#635662", "#241e31", "#beb3ae"],
    ]) {
      part(id, -22, -22, 44, 44, (f, b, c) => {
        c.scale(n / 13, n / 13);
        f("M-14 -7 Q-11 -15 -4 -14 L6 -12 Q13 -13 14 -5 L15 4 Q12 11 8 13 L-5 14 Q-14 8 -14 -7Z", base);
        f("M-12 3 Q3 8 14 -1 L12 8 L5 12 L-4 12Z", shade, null);
        f("M-10 -5 L-7 -10 L2 -11 L6 -8Z", light, null);
        f("M-6 -4 L-6 7 M2 -5 L2 8 M9 -4 L8 6", null, "#210f22", 2);
        f("M-10 -5 Q-11 -12 -3 -12 L4 -10 L-3 -4Z", base, "#26121c", 2);
      });
    }
    part("plate", -21, -18, 56, 36, (f, b) => {
      f("M-17 -7 L-11 -16 L16 -14 L31 -11 L29 11 L9 14 L-13 13Z", "#4a4052");
      f("M-12 -9 L-3 -14 L27 -9 L14 -3 L-13 -2Z", "#9692a0", null);
      f("M-13 6 L30 2 L27 10 L-12 11Z", "#1b1721", null);
      f("M15 -13 L23 -15 L30 -9 L27 12 L18 14 L19 -3Z", "#e7a443");
      b(22, -6, 3, "#fff0ad");
    });
  }
  function piece(id, x, y, a = 0, scale = 1) {
    const part = gears[id];
    if (!part) return;
    ink.save();
    ink.translate(x, y);
    ink.rotate(a);
    ink.scale(scale, scale);
    ink.drawImage(part.c, part.x, part.y, part.w, part.h);
    ink.restore();
  }
  // Polygon masks are applied once to the offscreen UV atlas. Never rewrite the PNGs.
  function prepMask(k, group, i) {
    const [ox, oy, w, h] = cuts[29 + 6 * group + i],
      srcW = (i === 5 ? 1774 : X[i + 1]) - X[i];
    k.save();
    k.beginPath();
    k.rect(ox, oy, w, h);
    k.clip();
    k.translate(ox, oy);
    k.scale(w / srcW, h / D[group]);
    k.translate(anchors[group][i][0] - X[i], anchors[group][i][1] - Y[group]);
    if (group === 2 && i === 3) k.clearRect(166, -20, 22, 148);
    if (group === 2 && i === 5) k.clearRect(-51, -16, 23, 18);
    const cut = (s) => {
      k.globalCompositeOperation = "destination-out";
      k.fill(new Path2D(s));
      k.globalCompositeOperation = "source-over";
    };
    if (group === 0) {
      cut("M-200 -60 L-51 -60 L-32 -17 L-17 -9 L-15 -1 L-3 -4 L-2 15 L2 22 L-9 27 L-18 50 L-200 50Z");
    } else if (group === 4) {
      cut("M-192 -162 L-7 -162 L-7 -14 L-1 -8 L-1 7 L-6 13 L-64 39 L-113 83 L-190 85Z");
    } else if (group === 2) {
      cut(
        "M-180 -100 L-54 -100 L-54 -59 L-62 -28 L-43 -15 L-26 6 L-27 21 L-16 39 L-18 69 L-35 73 L-66 97 L-170 119Z",
      );
      // Chest plate behind the two handed grip
      const armor = new Path2D("M-22 26 L23 35 L74 24 L63 62 L58 89 L34 84 L13 70 L-12 67 L-29 57 L-33 42Z");
      k.fillStyle = "#241a26";
      k.fill(armor);
      k.lineWidth = 4;
      k.strokeStyle = "#130d17";
      k.stroke(armor);
      k.fillStyle = "#513744";
      k.fill(new Path2D("M-18 30 L12 39 L62 32 L50 54 L7 51 L-20 44Z"));
      k.strokeStyle = "#140d19";
      k.lineWidth = 3;
      k.stroke(new Path2D("M-21 34 L5 47 L59 36 M-25 43 L9 55 L54 46 M-7 58 L51 74"));
      k.strokeStyle = "#de9131";
      k.lineWidth = 3;
      k.stroke(new Path2D("M-19 52 L22 60 L52 57 M-15 33 L8 44 L24 43"));
      const crest = new Path2D("M6 57 L15 51 L24 55 L23 67 L16 72 L6 67Z");
      k.fillStyle = "#ffae30";
      k.fill(crest);
      k.strokeStyle = "#281421";
      k.stroke(crest);
      k.fillStyle = "#fa5125";
      k.fill(new Path2D("M14 55 L20 60 L15 67 L10 61Z"));
    }
    k.restore();
  }
  async function prepare() {
    if (ready) return;
    design();
    const k = atlas.getContext("2d");
    for (let g of [0, 2, 4]) for (let i = 0; i < 6; i++) prepMask(k, g, i);
    ready = true;
  }
  function pose(e, t) {
    const group = e.boss ? 2 : e.witch ? 4 : e.rock ? 5 : e.wolf ? 3 : e.fly ? 1 : 0;
    const stride = [2, 1, 2.4, 2.1, 1, 1.9][group],
      phase = (e.step || 0) / stride;
    const beat = group === 1 ? t * 2.35 + (e.seed || 0) : group === 4 ? t * 0.92 + (e.seed || 0) : phase;
    const i = Math.floor((((beat % 1) + 1) % 1) * 6);
    const id = 29 + group * 6 + i;
    const rec = e._rig || (e._rig = {});
    const wind = e.wind > 0 ? Math.max(0, Math.min(1, 1 - e.wind / (e.windMax || 0.54))) : 0;
    const release = e.strike > 0 ? 1 - e.strike / 0.32 : 1;
    const hold = release < 1 ? Math.max(0, 1 - release * 4) : wind * wind * (3 - 2 * wind);
    const hit = release < 1 ? Math.sin(Math.PI * Math.sqrt(Math.max(0, release))) : 0;
    const gait = Math.sin(beat * Math.PI * 2);
    const airborne = group === 1 || group === 4;
    let h = e.h * [1.05, 1.06, 1.11, 1.14, 1.2, 1.11][group];
    const lunge = hit * 0.155 - hold * 0.062;
    rec.x = e.x - (e.dir > 0 ? -1 : 1) * lunge * h;
    rec.y =
      e.y -
      ((D[group] - feet[group][i] + Y[group]) / D[group]) * h +
      (airborne ? 0 : Math.abs(gait) * h * 0.024);
    rec.h = h;
    rec.id = id;
    rec.group = group;
    rec.i = i;
    rec.r = ((airborne ? 0.04 : 0.018) * gait - 0.058 * hold + 0.088 * hit) * (e.dir > 0 ? -1 : 1);
    rec.mirror = e.dir > 0;
    rec.gait = gait;
    rec.hold = hold;
    rec.hit = hit;
    rec.weapon = e.weaponRig === undefined ? types[group] : e.weaponRig;
    return rec;
  }
  function arm(ax, ay, bx, by, w, col, shade, light) {
    ink.lineCap = "round";
    const segment = (r, c, off) => {
      ink.beginPath();
      ink.moveTo(ax, ay + off);
      ink.lineTo(bx, by + off);
      ink.lineWidth = r;
      ink.strokeStyle = c;
      ink.stroke();
    };
    segment(w + 5, "#180d1c", 0);
    segment(w, shade, 0);
    segment(w * 0.72, col, -w * 0.11);
    segment(w * 0.17, light, -w * 0.29);
  }
  function equipped(q) {
    const { group, hold, hit, gait, weapon } = q;
    if (group === 2) {
      const x = -29 + hold * 40 - hit * 43,
        y = 44 + gait * 3 - hold * 139 + hit * 5;
      const a = 0.36 + hold * 0.72 - hit * 0.71 + gait * 0.043;
      const x2 = x + 61 * Math.cos(a),
        y2 = y + 61 * Math.sin(a);
      const armored = (ax, ay, bx, by) => {
        const dx = bx - ax,
          dy = by - ay,
          d = Math.hypot(dx, dy);
        const bend = Math.sqrt(Math.max(0, 56 * 56 - (d * d) / 4)) * 0.65;
        const ex = ax + dx * 0.5 + (dy * bend) / d,
          ey = ay + dy * 0.5 - (dx * bend) / d;
        for (let [sx, sy, tx, ty] of [
          [ax, ay, ex, ey],
          [ex, ey, bx, by],
        ]) {
          arm(sx, sy, tx, ty, 24, "#53465d", "#251c2a", "#91868b");
          piece("plate", sx + (tx - sx) * 0.31, sy + (ty - sy) * 0.31, Math.atan2(ty - sy, tx - sx), 0.91);
        }
      };
      armored(-8, 8, x, y);
      armored(66, 25, x2, y2);
      piece(weapon, x, y, a);
      piece("royal", x, y, a);
      piece("royal", x2, y2, a);
    } else if (group === 0) {
      const x = -39 + gait * 5 + hold * 8 - hit * 26,
        y = 14 + gait * 7 - hold * 48 + hit * 4;
      arm(2, 0, x * 0.48, y * 0.5 + 10, 18, "#78803a", "#372c25", "#c7ad6a");
      arm(x * 0.48, y * 0.5 + 10, x, y, 17, "#a39473", "#574032", "#e4c990");
      const a = 0.69 + hold * 0.89 - hit * 0.87 + gait * 0.15;
      piece(weapon, x, y, a, 0.92);
      piece("goblin", x, y, a);
    } else if (group === 4) {
      const x = -28 + hold * 8 - hit * 19,
        y = 1 - gait * 6 - hold * 19;
      const a = 0.23 + gait * 0.32 + hold * 0.65 - hit * 0.52;
      arm(2, 0, x, y, 12, "#bc7955", "#553038", "#ffdaa1");
      piece(weapon, x, y, a);
      piece("mage", x, y, a);
    }
  }
  function draw(e, t, q) {
    const { id, x, y, h, r, mirror, group, i, hold, hit } = q;
    actor(id, x, y, h, mirror, r, e.hit > 0);
    if (!ready) return;
    const [ax, ay] = anchors[group][i],
      w = (h * cuts[id][2]) / cuts[id][3];
    const scale = h / D[group],
      sign = mirror ? -1 : 1;
    const px = (ax - X[i] - ((i === 5 ? 1774 : X[i + 1]) - X[i]) * 0.5) * scale,
      py = (ay - Y[group] - D[group] * 0.5) * scale;
    const dx = Math.cos(r) * px * sign + Math.sin(r) * py,
      dy = Math.sin(r) * px * sign - Math.cos(r) * py;
    const ox = x + dx,
      oy = y + h * 0.5 + dy;
    if (q.weapon) {
      ink.save();
      ink.translate(ox, oy);
      ink.rotate(r);
      ink.scale(sign * scale, -scale);
      equipped(q);
      ink.restore();
    }
    const intensity = renderer ? 1 : 0.27;
    if (group === 3 || group === 5 || group === 1) {
      let color = group === 3 ? 0x65feff : group === 5 ? 0xff2984 : 0xffcb24;
      const radius = h * (0.26 + hold * 0.51 + hit * 0.3);
      glow(ox, oy, radius, radius, color, intensity * (0.34 + hold * 0.61 + hit * 0.38));
      if (hit > 0.12)
        glow(ox - sign * h * hit * 0.28, oy, 0.82 * h * hit, h * 0.15, color, hit * intensity, -sign * 0.12);
    } else if (group === 4) {
      const a = 0.23 + q.gait * 0.32 + hold * 0.65 - hit * 0.52;
      glow(
        ox + sign * scale * (-28 + hold * 8 - hit * 19 - 68 * Math.cos(a)),
        oy - scale * (1 - q.gait * 6 - hold * 19 - 68 * Math.sin(a)),
        0.75 + hold,
        0.75 + hold,
        0x83ff0a,
        intensity * (0.67 + 0.42 * hold),
      );
    } else if (hit > 0.2) {
      glow(
        ox - sign * hit * h * 0.46,
        oy,
        0.9 * h * hit,
        h * 0.16,
        group === 2 ? 0xff7014 : 0xffda73,
        hit * 0.66 * intensity,
        sign * 0.15,
      );
    }
  }
  return { prepare, pose, draw };
})();

