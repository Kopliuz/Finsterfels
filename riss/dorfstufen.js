"use strict";

window.Stufen = (() => {
  // Das Dorf wird nur beim Umbau in den Bodencache gezeichnet. Glut und
  // Rauch laufen auf der separaten Effektebene mit umgekehrter Y-Achse.
  const source = document.currentScript.src;
  function atlas(file) {
    const img = new Image();
    img.src = new URL("dorf/" + file + ".png", source).href;
    return img;
  }
  const hamlet = atlas("bauern"),
    town = atlas("werkstatt");
  const ready = Promise.all([hamlet.decode(), town.decode(), Dorfkunst.ready()]);
  const hut = [9, 49, 492, 421],
    forge = [512, 17, 508, 451],
    loft = [73, 541, 363, 453],
    barn = [509, 589, 513, 366],
    gate = [5, 1064, 499, 447],
    hall = [512, 1025, 511, 494];
  const workshops = [
    [
      [0, 0, 506, 496],
      [142, 424],
      [99, 57],
    ],
    [
      [0, 515, 506, 468],
      [145, 900],
      [102, 527],
    ],
    [
      [0, 995, 506, 528],
      [145, 1434],
      [103, 1046],
    ],
  ];
  const dyes = ["#126a92", "#ad242b", "#6539a0"],
    ink = "#201627",
    foot = 0.035;
  const towns = [
    null,
    { main: hut, w: 3.64, forge: 3.62, home: barn, h: 3.48, gate: 3.68 },
    { main: hut, w: 3.96, forge: 3.82, home: hut, h: 3.67, gate: 3.99 },
    { main: hall, w: 3.96, forge: 3.99, home: hut, h: 4.04, gate: 4.18 },
    { main: hall, w: 4.22, forge: 4.13, home: hall, h: 4.17, gate: 4.48 },
  ];
  function smithy(ort, level) {
    const [src, fire, smoke] = level === 4 ? workshops[ort] : [forge, [889, 372], [936, 28]];
    const width = towns[level].forge;
    const world = ([x, y]) => [
      -3.4 + width * ((x - src[0]) / src[2] - 0.5),
      ((src[1] + src[3] - y) * width) / src[2] - foot,
    ];
    return { image: level === 4 ? town : hamlet, src, width, fire: world(fire), smoke: world(smoke) };
  }
  const hearths = workshops.map((_, ort) => towns.map((_, i) => (i ? smithy(ort, i) : null)));
  function rect(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function dot(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function polygon(c, path, color, width = 0.035) {
    c.fillStyle = color;
    c.strokeStyle = ink;
    c.lineWidth = width;
    c.fill(path);
    if (width) c.stroke(path);
  }
  function art(c, src, x, w, image = hamlet) {
    const h = (w * src[3]) / src[2];
    c.drawImage(image, ...src, x - w * 0.5, foot - h, w, h);
  }
  function haze(c, x, y, r, color, alpha) {
    const light = c.createRadialGradient(x, y, 0, x, y, r);
    light.addColorStop(0, color);
    light.addColorStop(0.24, color + "99");
    light.addColorStop(1, color + "00");
    c.save();
    c.globalAlpha *= alpha;
    c.globalCompositeOperation = "lighter";
    rect(c, x - r, y - r, 2 * r, 2 * r, light);
    c.restore();
  }

  function fence(c, level, night) {
    if (level < 2) return;
    c.save();
    c.beginPath();
    c.rect(-11.1, -1.7, 19.5, 1.7);
    c.clip();
    const pale = night ? "#755167" : "#d79359",
      wood = night ? "#422f48" : "#754433";
    for (let i = 0; i < 2; i++) {
      const y = -0.29 - i * 0.33;
      rect(c, -10.9, y - 0.12, 19.1, 0.19, ink);
      rect(c, -10.9, y - 0.083, 19.1, 0.11, wood);
      rect(c, -10.9, y - 0.083, 19.1, 0.025, pale);
    }
    const interval = level === 2 ? 0.79 : 0.36;
    const plank = new Path2D("M-.143 0L0 -.2 .143 0V1.25H-.143Z");
    for (let i = 0; i < 19 / interval; i++) {
      const x = -10.89 + interval * i;
      const h = 0.71 + 0.09 * Math.sin(i * 12.3) + 0.15 * (level - 2);
      c.save();
      c.translate(x, -h);
      polygon(c, plank, wood);
      c.clip(plank);
      c.globalAlpha = night ? 0.24 : 0.74;
      c.drawImage(hamlet, 745 + (i % 3) * 12, 749, 15, 113, -0.128, -0.2, 0.256, h + 0.2);
      c.globalAlpha = 1;
      rect(c, -0.11, 0, 0.048, h, pale);
      dot(c, 0.01, h - 0.64, 0.035, ink);
      rect(c, -0.15, h - 0.27, 0.3, 0.04, ink);
      c.restore();
    }
    if (level === 4) {
      for (let i = 0; i < 31; i++) {
        const x = -11 + i * 0.626;
        rect(c, x, -0.36, 0.63, 0.36, ink);
        rect(c, x + 0.025, -0.327, 0.577, 0.309, night ? "#463649" : "#8c7170");
        rect(c, x + 0.026, -0.326, 0.571, 0.06, night ? "#917975" : "#edc28d");
      }
    }
    c.restore();
  }

  const field = new Path2D("M-.27 0H.27V.68L0 .91 -.27 .68Z");
  const crest = new Path2D("M0 .11L.14 .41 0 .71 -.14 .41Z");
  function banner(c, x, y, dye, scale = 1) {
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    polygon(c, field, "#f7be43", 0.05);
    c.scale(0.82, 0.88);
    polygon(c, field, dye, 0);
    polygon(c, crest, "#fff3b7", 0.024);
    rect(c, -0.39, -0.07, 0.78, 0.1, ink);
    rect(c, -0.35, -0.054, 0.7, 0.044, "#eab16a");
    c.restore();
  }
  function platform(c, x, rank, castle, level, night) {
    // Die Oberkante der Bohlen liegt im Atlas auf Zeile 616. Die 3,12 m
    // bleiben exakt erhalten, auch wenn das Geländer einem Geschütz weicht.
    const bottom = 994,
      top = rank ? 616 : loft[1];
    const h = ((bottom - top) * (3.12 + foot)) / (bottom - 616);
    c.save();
    c.translate(x, 0);
    c.drawImage(hamlet, loft[0], top, loft[2], bottom - top, -1.59, foot - h, 3.18, h);
    if (level > 2) {
      for (const sign of [-1, 1]) {
        const height = level === 3 ? 0.46 : 0.64;
        c.drawImage(hamlet, 31, 1445, 132, 65, sign * 1.12 - 0.56, foot - height, 1.12, height);
      }
    }
    if (rank) {
      rect(c, -1.47, -3.12, 2.94, 0.18, ink);
      rect(c, -1.43, -3.093, 2.86, 0.078, night ? "#86583a" : "#f1b553");
      rect(c, -0.6, -3.07, 1.2, 0.25, ink);
      rect(c, -0.56, -3.037, 1.12, 0.176, dyes[castle]);
      for (let i = 0; i < 5; i++) dot(c, 0.202 * (i - 2), -2.946, 0.063, i < rank ? "#ffe589" : ink);
    }
    if (level >= 3) banner(c, -0.83, -2.91, dyes[castle], 0.96);
    c.restore();
  }

  function draw(c, ort, level, castle, levels, night) {
    if (level >= 5) return Dorfkunst.draw(c, ort, level - 4, castle, levels, night);
    const plan = towns[level],
      works = hearths[ort][level];
    c.save();
    c.lineJoin = "round";
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    // Die zweite Häuserreihe kommt nach der ersten Ernte hinzu.
    if (level > 1) {
      c.save();
      c.filter = night ? "brightness(44%) saturate(57%)" : "brightness(77%) saturate(75%)";
      art(c, barn, 2.74, 2.61 + 0.28 * (level - 2));
      if (level > 2) art(c, hut, -9.41, 2.77);
      if (level > 3) art(c, hut, 7.19, 2.81);
      c.restore();
    }
    fence(c, level, night);
    c.save();
    if (night) c.filter = "brightness(61%) saturate(78%)";
    art(c, plan.main, -11.95, plan.w);
    art(c, plan.home, 0.5, plan.h);
    art(c, works.src, -3.4, works.width, works.image);
    art(c, gate, 9.3, plan.gate);
    platform(c, -7.45, levels[0], castle, level, night);
    platform(c, 5.1, levels[1], castle, level, night);
    if (level > 1) {
      const beam = plan.gate * 0.603;
      for (const side of [-1, 1])
        banner(c, 9.3 + plan.gate * 0.304 * side, -beam, dyes[ort], level * 0.13 + 0.48);
    }
    c.restore();
    // Kontakt mit dem Weg. Die Öffnung des Tores bleibt hell.
    for (const [x, w] of [
      [-11.95, plan.w * 0.52],
      [-7.45, 1.63],
      [-3.4, 2.1],
      [0.5, 2.1],
      [5.1, 1.63],
      [9.3 - plan.gate * 0.306, 0.72],
      [9.3 + plan.gate * 0.306, 0.72],
    ]) {
      c.save();
      c.translate(x, 0);
      c.scale(w, 0.13);
      const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      shadow.addColorStop(0, "#190e26cc");
      shadow.addColorStop(1, "#190e2600");
      rect(c, -1, -1, 2, 2, shadow);
      c.restore();
    }
    if (night) {
      haze(c, works.fire[0], -works.fire[1], 0.79, "#ff7629", 0.62);
      for (const [x, w, r] of [
        [-11.95, plan.w, plan.main],
        [0.5, plan.h, plan.home],
      ]) {
        if (r === barn) continue;
        for (const side of [-1, 1])
          haze(
            c,
            x + side * w * (r === hall ? 0.283 : 0.234),
            -w * (r === hall ? 0.167 : 0.263),
            0.37,
            "#ffb74c",
            0.62,
          );
      }
    }
    c.restore();
  }
  function fx(c, t, ort, level, night) {
    if (level >= 5) return Dorfkunst.fx(c, t, ort, level - 4, night);
    const {
      fire: [x, y],
      smoke: [cx, cy],
    } = hearths[ort][level];
    const flicker = 0.07 * Math.sin(t * 18) + 0.035 * Math.sin(t * 25);
    c.save();
    haze(c, x, y, 0.51 + flicker, "#ff9b27", 0.46 + flicker);
    for (let i = 0; i < 8; i++) {
      const u = (t * 0.43 + i / 8) % 1;
      c.globalAlpha = 0.22 * (1 - u) ** 2;
      dot(
        c,
        cx + 0.49 * u * u + 0.13 * u * Math.sin(i + t * 2),
        cy + u * 1.38,
        0.074 + 0.24 * u,
        night ? "#b1aac2" : "#463647",
      );
      c.globalAlpha = 0.88 * (1 - u);
      dot(c, x + 0.11 * Math.cos(i * 13 + u * 7), y + 0.74 * u, 0.014 + 0.013 * (i % 2), "#fff5b4");
    }
    c.restore();
  }
  return { ready: () => ready, draw, fx };
})();
