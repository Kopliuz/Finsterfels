"use strict";
// Die ersten vier Einträge sind die Torhüter. ID 0 verwendet die bewegliche
// Axt des ursprünglichen Gegnerrigs. Sondergegner erhalten eigene Laufbilder.
window.Bosse = (() => {
  const names = ["Glutkönig", "Dornmatriarchin", "Reifschmied", "Sturmorakel"];
  const name = (id) => names[id] || names[0];
  const hues = [0xff7134, 0xa4ff4c, 0x52dfff, 0xce7cff];
  const colors = ["#ff7941", "#aaff54", "#75eaff", "#e09bff"];
  const radius = [8.5, 9.3, 7.6, 10.2];
  const gfx = [],
    image = (src) => {
      const i = new Image();
      i.src = "riss/bosse/" + src + ".png";
      return i.decode().then(() => i);
    };
  // Bildausschnitte und Bodenkontakt je Pose. Der vierte Frame zeigt den
  // eigenen Ausholmoment und wird im Schrittzyklus nicht mitgezählt.
  const layout = [
    [
      [0, 0, 361, 351, 173, 347],
      [392, 0, 306, 351, 519, 344],
      [732, 0, 328, 351, 893, 344],
      [1092, 0, 356, 351, 1255, 344],
    ],
    [
      [0, 373, 355, 337, 196, 703],
      [377, 372, 323, 338, 534, 702],
      [717, 369, 338, 341, 886, 703],
      [1093, 353, 355, 357, 1263, 703],
    ],
    [
      [4, 718, 352, 368, 161, 1076],
      [394, 718, 304, 368, 506, 1074],
      [722, 718, 344, 368, 887, 1076],
      [1088, 718, 360, 368, 1267, 1076],
    ],
    [
      [0, 0, 437, 439, 224, 435],
      [438, 0, 437, 439, 656, 435],
      [885, 0, 442, 440, 1089, 437],
      [1330, 0, 444, 440, 1553, 438],
    ],
    [
      [0, 446, 454, 441, 193, 887],
      [467, 446, 412, 441, 650, 887],
      [885, 446, 432, 441, 1088, 887],
      [1322, 446, 452, 441, 1565, 887],
    ],
  ];
  let loading;
  function ready() {
    return (loading ||= Promise.all([image("herrscher"), image("vorhut")]).then(([leaders, scouts]) => {
      for (let row = 0; row < layout.length; row++) {
        gfx.push(
          layout[row].map(([x, y, w, h, footX, footY]) => {
            const sprite = document.createElement("canvas");
            sprite.width = w;
            sprite.height = h;
            sprite.getContext("2d").drawImage(row < 3 ? leaders : scouts, x, y, w, h, 0, 0, w, h);
            // Kleiner Umriss als Bodenschatten. Seine Neigung folgt der Sonne.
            let shade = null;
            if (row !== 4) {
              shade = document.createElement("canvas");
              shade.width = 144;
              shade.height = 64;
              const c = shade.getContext("2d");
              c.drawImage(sprite, 0, 0, 144, 64);
              c.globalCompositeOperation = "source-in";
              c.fillStyle = "#1a0e30";
              c.fillRect(0, 0, 144, 64);
            }
            return { sprite, shade, ox: x - footX, oy: y - footY };
          }),
        );
      }
    }));
  }
  const gait = [0, 1, 2, 1];
  function draw(e, t) {
    const row = e.boss ? e.bossId - 1 : e.type === "ritter" ? 3 : e.type === "geist" ? 4 : -1;
    if (!gfx[row]) return false;
    const flying = row === 4;
    const q = flying ? t * 6 + (e.seed || 0) : e.step * (row === 3 ? 1.66 : 1.04);
    const wind = e.wind > 0 ? 1 - e.wind / e.windMax : 0;
    const release = e.strike > 0 ? e.strike / 0.32 : 0;
    const pose = wind > 0.22 || release > 0.82 ? 3 : release > 0.15 ? 0 : gait[Math.floor(q) & 3];
    const { sprite, shade, ox, oy } = gfx[row][pose];
    const scale = e.h / [344, 324, 352, 425, 441][row];
    const jump = !flying
      ? 0.009 * e.h * Math.abs(Math.sin(q * Math.PI))
      : 0.044 * Math.sin(t * 5 + (e.seed || 0));
    const kick = release * (1 - release) * 4;
    const sign = e.dir > 0 ? -1 : 1;
    const accent = row < 3 ? hues[row + 1] : row === 3 ? hues[0] : 0x44ffbb;
    const base = e.x + sign * e.h * (0.068 * wind - 0.091 * kick);
    if (shade) {
      const slope =
        typeof sky === "undefined" ? -0.41 : clamp((e.x - soft - 28 * (sky.sunX - 0.5)) * 0.054, -0.62, 0.49);
      ink.save();
      ink.globalAlpha *= 0.44;
      ink.transform(
        sign * scale,
        0,
        -scale * slope * 0.78,
        Math.min(e.h * 0.147, 0.56) / sprite.height,
        base,
        0,
      );
      ink.drawImage(shade, ox, oy, sprite.width, sprite.height);
      ink.restore();
    }
    ink.save();
    ink.translate(base, e.y + jump);
    ink.scale(sign * scale, -scale);
    ink.rotate(wind * 0.09 - kick * 0.115 + 0.015 * Math.sin(q * Math.PI));
    ink.drawImage(sprite, ox, oy);
    ink.restore();
    // Lichter werden mit der Partie gebündelt. Die ink-Ebene selbst kennt
    // keinen WebGL-Kontext und funktioniert daher auch ohne Beschleunigung.
    if (e.hit > 0 || wind > 0.18 || flying) {
      glow(
        e.x - sign * e.h * 0.26,
        e.y + e.h * 0.55,
        e.h * 0.84,
        e.h * 0.8,
        e.hit > 0 ? 0xffead5 : accent,
        e.hit > 0 ? 0.92 : wind * 0.68 + 0.2,
      );
    }

    return true;
  }
  // Schlachtplan. Zielpunkte werden beim Ausholen eingefroren. Sämtliche
  // ausgelösten Effekte einer Attacke teilen denselben Treffernachweis.
  const orders = [
    [
      ["Glutwelle", "wave", 0.94],
      ["Axtfächer", "fan", 0.78],
      ["Feuerregen", "columns", 1.14],
    ],
    [
      ["Dornenwall", "roots", 1.05],
      ["Stachelsalve", "fan", 0.79],
      ["Giftsichel", "sweep", 0.96],
    ],
    [
      ["Eisfront", "wave", 0.89],
      ["Kristallhagel", "columns", 1.12],
      ["Hammerstoß", "slam", 0.97],
    ],
    [
      ["Blitzraster", "columns", 1.01],
      ["Sturmschneise", "ray", 0.92],
      ["Sternenfächer", "fan", 0.85],
    ],
  ];
  const clampX = (x) => clamp(x, -10.48, portalX);
  function plan(e, id, target) {
    const phase = e.hp < e.max * 0.5;
    const assault = target === null;
    const n = (e.seqBoss || 0) % 3;
    const [label, kind, delay] = assault ? ["Mauerbrecher", "gate", 0.87] : orders[id][n];
    e.seqBoss = (e.seqBoss || 0) + 1;
    e.siege = assault;
    e.action = label;
    e.state = "Ausholen";
    e.wind = e.windMax = delay * (phase ? 0.83 : 1);
    e.tx = assault ? gateX : target.x;
    e.ty = assault ? 1.8 : target === p ? p.y + (p.duck ? 0.72 : 1.24) : 1.24;
    e.dir = e.tx >= e.x ? 1 : -1;
    const x = e.x + e.dir * 0.47,
      y = e.h * 0.51;
    const angle = Math.atan2(e.ty - y, e.tx - x);
    const a = (e.bossCast = {
      label,
      kind,
      phase,
      x,
      y,
      angle,
      hero: target === p,
      tint: colors[id],
      glow: hues[id],
      rays: [],
      zones: [],
    });
    if (kind === "wave") {
      a.rays.push([e.x, 0.32, 0, -1], [e.x, 0.32, 0, 1]);
      if (phase) a.rays.push([e.x, 2.73, 0, e.dir]);
    } else if (kind === "fan") {
      const side = id === 1 ? (phase ? 3 : 2) : phase ? 4 : 2;
      for (let i = -side; i <= side; i++) a.rays.push([x, y, angle + i * (id === 1 ? 0.172 : 0.222), 1]);
    } else if (kind === "roots" || kind === "columns") {
      const depth = kind === "roots" ? 2.42 : 10.5;
      const offset = kind === "roots" ? 3.33 : 4.24;
      const count = phase ? 2 : 1;
      for (let i = -count; i <= count; i++) {
        const at = e.tx + i * offset;
        if (at >= -11.4 && at < 40) a.zones.push([at, 0, kind === "roots" ? 1.05 : 0.95, depth]);
      }
    } else if (kind === "sweep") {
      a.zones.push([(e.x + e.tx) * 0.5, 0.1, Math.abs(e.x - e.tx) * 0.5 + 3, 1.3]);
      if (phase) a.zones.push([(e.x + e.tx) * 0.5, 4.7, Math.abs(e.x - e.tx) * 0.5 + 3, 0.74]);
    } else if (kind === "ray") {
      // Höhe 1.53 lässt Platz zum Ducken, die hohe zweite Schneise
      // bestraft ausschließlich einen zu früh angesetzten Doppelsprung.
      a.zones.push([e.x + e.dir * 6.8, Math.max(1.46, e.ty - 0.28), 7.4, 0.51]);
      if (phase) a.zones.push([e.x + e.dir * 6.8, 5.84, 7.4, 0.46]);
    } else if (kind === "slam") {
      a.zones.push([e.tx, 0, 2.26, 1.82]);
    } else a.zones.push([gateX, 0, 1.38, 4.2]);
    fx(id === 1 ? "witch" : id === 2 ? "golem" : id === 3 ? "frost" : "boss", e.x, 0.67);
  }
  function inside(z, x, y, h) {
    const [cx, cy, r, height] = z;
    return Math.abs(x - cx) <= r + 0.18 && y < cy + height && y + h > cy;
  }
  function release(e, id) {
    const a = e.bossCast;
    e.strike = 0.32;
    e.state = "Erholen";
    e.cool = a.phase ? 1.18 : 1.55;
    if (a.kind === "gate") {
      strikeGate((a.phase ? 54 : 46) + id * 2);
      return;
    }
    const before = p.hp;
    if (a.rays.length) {
      const wave = a.kind === "wave";
      if (a.hero) {
        e.salvo = { hit: false };
        e.verdict = 1.41;
      }
      const speed = (wave ? 9.8 : 9.1) * (a.phase ? 1.14 : 1);
      for (const [x, y, angle, d] of a.rays) {
        orb(
          e,
          x,
          y,
          d * speed * Math.cos(angle),
          speed * Math.sin(angle),
          wave ? 0.32 : 0.245,
          wave ? 1 : id === 1 ? 3 : 2,
        );
      }
      sparks.burst(a.x, wave ? 0.4 : a.y, a.glow, 19, 5);
    } else {
      const amount = (a.kind === "slam" ? 27 : a.kind === "ray" ? 20 : 22) + id;
      if (!revival && a.zones.some((z) => inside(z, p.x, p.y, p.duck ? 1.19 : 1.98))) hurt(amount);
      for (const u of Helden.allies()) {
        if (u.hp > 0 && a.zones.some((z) => inside(z, u.x, 0, 2.0))) hitUnit(u, amount * 1.72);
      }
      if (a.hero) resolveAttack(e, p.hp < before);
      for (const [x, y, r, h] of a.zones) {
        if (viewOf(x)) sparks.burst(x, y + Math.min(0.4, h * 0.5), a.glow, a.zones.length > 1 ? 12 : 24, 6.8);
      }
      if (viewOf(e.tx)) hitStop(0.095);
    }
    fx(["mortar", "witch", "frost", "impact"][id], e.x, 0.79);
  }

  function step(e, dt) {
    const id = e.bossId || 0;
    if (e.salvo && (e.verdict -= dt) <= 0) {
      resolveAttack(e, e.salvo.hit);
      e.salvo = null;
    }
    if (e.wind > 0) {
      if ((e.wind -= dt) <= 0) release(e, id);
      return;
    }
    if (e.strike > 0.16) return;
    const reach = radius[id],
      dist = Math.abs(p.x - e.x),
      side = p.x >= e.x ? 1 : -1;
    const canCast = e.cool <= 0 && !e.salvo;
    if (revival || e.advance) e.focus = false;
    else if (dist <= reach + 2.35) e.focus = true;
    if (e.focus) {
      e.state = "Verfolgen";
      e.dir = side;
      if (dist <= reach) {
        e.huntTime = 0;
        if (canCast) plan(e, id, p);
        else if (e.cool > 0.29) {
          walkEnemy(e, clampX(p.x - side * reach * 0.66), dt, 0.67);
          e.dir = side;
        }
      } else {
        walkEnemy(e, p.x - side * reach * 0.9, dt, e.huntTime > 0.64 ? 1.42 : 1.08);
        if (!e.salvo && (e.huntTime += dt) > 1.65) resolveAttack(e, false);
      }
      return;
    }

    // Nach drei verfehlten Versuchen ist das Tor wichtiger. Nur Truppen
    // direkt im Weg werden dann noch angegriffen, der Marsch läuft weiter.
    const stop = sideRoad + 1.14;
    e.state = e.advance ? "Durchbruch" : "Marsch";
    e.dir = -1;
    if (e.x <= stop + 0.05) {
      if (canCast) plan(e, id, null);
      return;
    }
    let guard = null,
      nearest = e.advance ? 2.45 : reach * 0.83;
    for (const u of Helden.allies()) {
      const d = e.x - u.x;
      if (u.hp > 0 && d > -0.55 && Math.abs(d) < nearest) {
        guard = u;
        nearest = Math.abs(d);
      }
    }
    if (guard && canCast) {
      plan(e, id, guard);
      return;
    }
    if (guard && nearest < 1.6 && !e.advance) e.state = "Gefecht";
    else walkEnemy(e, stop, dt, e.advance ? 1.24 : guard ? 0.72 : 1);
  }
  function triangle(x, y, r, h, slant, color) {
    ink.beginPath();
    ink.moveTo(x - r, y);
    ink.lineTo(x + slant, y + h);
    ink.lineTo(x + r, y);
    ink.closePath();
    ink.fillStyle = color;
    ink.fill();
  }
  // Innenkante und Schaden benutzen dieselben Koordinaten. Während des
  // Angriffs bleibt die letzte Zielmarke zum Nachvollziehen kurz sichtbar.
  function zone(e, a, z, v, time, fire) {
    const [x, y, r, h] = z;
    const x0 = x - r,
      x1 = x + r;
    const tint = a.tint;
    ink.fillStyle = tint + (fire ? "72" : "2f");
    ink.fillRect(x0, y, r * 2, h);
    ink.fillStyle = tint + (fire ? "a0" : "66");
    ink.fillRect(x0, y, r * 2, Math.min(0.11, h));
    ink.lineWidth = 0.04;
    ink.strokeStyle = fire ? "#fff0c8" : tint;
    ink.strokeRect(x0, y, r * 2, h);
    if (!fire) {
      // Die nach innen laufenden Keile zeigen die verbleibende Zeit.
      const offset = r * (1 - v);
      for (const d of [-1, 1]) {
        const tip = x + d * offset;
        line(tip, y + 0.19, tip, y + Math.min(h, 0.57), tint, 0.055);
        triangle(tip, y + 0.47, 0.125, -0.17, 0, "#fffcdd");
      }
      return;
    }
    if (a.kind === "ray" || a.kind === "sweep") {
      line(x0, y + h * 0.54, x1, y + h * 0.54, "#fffee7", h * 0.34);
      glow(x, y + h * 0.5, 2 * r, h * 3, a.glow, 0.63);
      return;
    }
    glow(x, y + 0.61, r * 3.3, 3.8, a.glow, 0.92);
    if (e.bossId === 3 && a.kind === "columns") {
      let px = x,
        py = h;
      for (let j = 1; j <= 14; j++) {
        const nx = x + 0.65 * r * Math.sin(j * 34 + time * 59);
        const ny = h * (1 - j / 14);
        line(px, py, nx, ny, tint, 0.32);
        line(px, py, nx, ny, "#fffde4", 0.12);
        px = nx;
        py = ny;
      }
    } else {
      for (let j = -2; j <= 2; j++) {
        const at = x + j * r * 0.37;
        const height = Math.min(3.55, h) * (1 - 0.16 * Math.abs(j)) * (0.62 + v * 0.49);
        triangle(at, y, r * 0.33, height, j * 0.22, tint);
        triangle(at, y, r * 0.17, height * 0.79, j * 0.22, "#fff5cd");
        if (h > 6) {
          const high = h * (1 - v) + 0.45 + Math.abs(j);
          triangle(at, high, r * 0.24, -1.65, 0.21, tint);
          triangle(at, high, r * 0.13, -1.42, 0.21, "#fff4d8");
        }
      }
    }
  }
  function warnings(e, time) {
    const a = e.bossCast;
    if (!a || (e.wind <= 0 && e.strike <= 0)) return;
    const fire = e.wind <= 0;
    const v = 1 - (fire ? e.strike / 0.32 : e.wind / e.windMax);
    ink.save();
    ink.globalAlpha *= fire ? 1 - v * v : 0.82 + 0.15 * Math.sin(time * 16);
    for (const z of a.zones) zone(e, a, z, v, time, fire);
    if (!fire) {
      const length = radius[e.bossId || 0] + 1.85;
      ink.setLineDash([0.34, 0.16]);
      ink.lineDashOffset = -time * 1.6;
      for (const [x, y, angle, d] of a.rays) {
        const vx = Math.cos(angle) * d * length,
          vy = Math.sin(angle) * length;
        line(x, y, x + vx, y + vy, a.tint, 0.044);
        line(x, y, x + vx * v, y + vy * v, "#fff8cd", 0.062);
      }
      ink.setLineDash([]);
      glow(a.x, a.y, 1.53, 1.53, a.glow, 0.44 + v * 0.46);
      ring(a.x, a.y, 0.69 - v * 0.47, a.tint, 0.08);
      letters(a.label.toUpperCase(), e.x, e.h + 0.63, 0.45, "#fff6dd");
      line(e.x - 1.42, e.h + 0.47, e.x + 1.42, e.h + 0.47, "#190d31", 0.13);
      line(e.x - 1.42, e.h + 0.47, e.x - 1.42 + 2.84 * v, e.h + 0.47, a.tint, 0.08);
    }
    ink.restore();
  }
  return { ready, name, draw, step, fx: warnings };
})();
