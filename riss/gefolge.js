"use strict";

// Wachen und Schützen teilen sich einen Bogen mit je vier Schritten.
// Alle Gelenke sind in den lokalen Pixeln der ersten Pose angegeben.
window.Gefolge = (() => {
  const img = new Image();
  img.src = "riss/gefolge/wache.png";
  const bodies = [[], []],
    tools = [];
  const offsets = [
    [0, 448, 895, 1338],
    [0, 443, 888, 1332],
  ];
  const feet = [
    [412, 416, 415, 416],
    [861, 865, 864, 865],
  ];
  const armMask = [
    new Path2D("M294 166 L311 124 L407 46 L431 57 L431 219 L306 251 L305 194 L276 169 Z"),
    new Path2D(
      "M232 599 L242 599 L244 575 L421 574 L421 678 L264 681 L238 663 L198 664 L187 661 L188 625 L222 627 L227 621 Z",
    ),
  ];

  // Beim Laden den Griff aus dem Körper ausschneiden. Jede Waffe hat einen
  // eigenen Drehpunkt und bleibt auch beim Wechsel des Schrittbilds ausgerichtet.
  function layer(kind, frame, weapon) {
    const y = kind ? 450 : 0;
    const c = document.createElement("canvas");
    c.width = 432;
    c.height = 434;
    const k = c.getContext("2d");
    k.translate(0, -y);
    const shape = new Path2D(armMask[kind]);
    if (!weapon) shape.rect(0, y, 432, 434);
    k.clip(shape, "evenodd");
    k.drawImage(img, -offsets[kind][frame], 0);
    return c;
  }
  function flash(source) {
    const c = document.createElement("canvas");
    c.width = source.width;
    c.height = source.height;
    const k = c.getContext("2d");
    k.drawImage(source, 0, 0);
    k.globalCompositeOperation = "source-atop";
    k.fillStyle = "#ffb9a2c9";
    k.fillRect(0, 0, c.width, c.height);
    return c;
  }
  const built = img.decode().then(() => {
    for (let kind = 0; kind < 2; kind++) {
      for (let f = 0; f < 4; f++) {
        const c = layer(kind, f, false);
        bodies[kind].push([c, flash(c)]);
      }
      tools.push(layer(kind, 0, true));
    }
  });
  const ready = () => built;

  function joint(k, ax, ay, bx, by, width, color, light) {
    k.lineCap = "round";
    for (const [w, shade, d] of [
      [width + 6, "#130c20", 0],
      [width, color, 0],
      [width * 0.3, light, -width * 0.25],
    ]) {
      k.beginPath();
      k.moveTo(ax, ay + d);
      k.lineTo(bx, by + d);
      k.lineWidth = w;
      k.strokeStyle = shade;
      k.stroke();
    }
  }

  function sword(k, kick, sway) {
    const x = 307 + kick * 21,
      y = 213 - 6 * kick;
    joint(k, 256, 186, x, y, 32, "#13245c", "#1754b4");
    joint(k, x - 8, y + 1, x + 1, y - 4, 24, "#412011", "#97543a");
    k.save();
    k.translate(x, y);
    k.rotate(kick * 1.41 + sway * 0.07);
    k.drawImage(tools[0], -307, -213);
    if (kick > 0.08) {
      k.globalAlpha = Math.min(1, kick * 1.6);
      k.beginPath();
      k.moveTo(81, -124);
      k.quadraticCurveTo(-31, -170, -110, -88);
      k.quadraticCurveTo(-21, -193, 81, -124);
      k.fillStyle = "#82fffa";
      k.fill();
      k.lineWidth = 3.5;
      k.beginPath();
      k.moveTo(86, -127);
      k.quadraticCurveTo(-21, -193, -110, -88);
      k.strokeStyle = "#fffbe0";
      k.stroke();
    }
    k.restore();
  }

  const flare = new Path2D(
    "M0 0 L6 -9 L22 -14 L13 -35 L34 -15 L82 -24 L55 -7 L115 0 L50 10 L73 26 L27 16 L7 31 L10 12 Z",
  );
  function rifle(k, kick, angle, lean) {
    const a = angle + kick * 0.035;
    const elbowX = 195 - 21 * Math.cos(lean) - 22 * Math.sin(lean);
    const elbowY = 660 + 21 * Math.sin(lean) - 22 * Math.cos(lean);
    const ex = 196 + 49 * Math.sin(a) - kick * 12 * Math.cos(a);
    const ey = 600 + 49 * Math.cos(a) + kick * 12 * Math.sin(a);
    joint(k, elbowX, elbowY, ex, ey, 31, "#092477", "#1453bc");
    k.save();
    k.translate(196, 600);
    k.rotate(-a);
    k.translate(-kick * 12, 0);
    k.drawImage(tools[1], -196, -150);
    if (kick > 0.48) {
      k.translate(213, 0);
      k.scale(kick, kick);
      k.fillStyle = "#ff9220";
      k.fill(flare);
      k.scale(0.72, 0.62);
      k.fillStyle = "#fffdd5";
      k.fill(flare);
    }
    k.restore();
  }

  function draw(c, unit, t) {
    if (!tools.length || unit.hp <= 0) return;
    const kind = unit.kind;
    const kick = Math.min(1, Math.max(0, unit.kick || 0));
    const pace = unit.step * 2;
    const frame = Math.floor(pace) & 3;
    const sw = Math.sin(pace * Math.PI) + 0.25 * Math.sin(t * 3 + unit.x);
    const scale = kind ? 0.00512 : 0.00503;
    c.save();
    c.translate(unit.x, unit.y || 0);
    c.fillStyle = "#130c2f80";
    c.beginPath();
    c.ellipse(0, 0, 0.76, 0.13, 0, 0, Math.PI * 2);
    c.fill();
    c.scale(unit.dir * scale, -scale);
    c.translate((kind ? 0 : kick * 13) - (unit.hit > 0 ? 8 : 0), -sw * 4);
    if (!kind) c.rotate(kick * 0.055);
    c.translate(kind ? -196 : -212, -feet[kind][frame]);
    const body = bodies[kind][frame][unit.hit > 0 ? 1 : 0];
    if (!kind) {
      sword(c, kick, sw);
      c.drawImage(body, 0, 0);
    } else {
      // Auf Luftziele lehnt sich nur der Oberkörper zurück. Die Füße
      // halten ihre Schrittphase und der Lauf bleibt auf dem Schussvektor.
      const angle = unit.angle || 0;
      const lean = Math.min(0.76, Math.max(0, angle - 0.49) * 0.8);
      c.drawImage(body, 0, 208, 432, 226, 0, 658, 432, 226);
      c.save();
      c.translate(195, 660);
      c.rotate(-lean);
      joint(c, -6, -25, 19, -9, 45, "#071d60", "#143886");
      c.drawImage(body, 0, 0, 432, 208, -195, -210, 432, 208);
      c.restore();
      joint(c, 170, 662, 216, 662, 16, "#47201b", "#784329");
      rifle(c, kick, angle, lean);
    }
    c.restore();
  }
  return { ready, draw };
})();
