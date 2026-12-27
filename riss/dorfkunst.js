// Dorf-Feldzug • Statischer Ortskern und kleine, separat gezeichnete Lichteffekte.
(() => {
  "use strict";
  const images = ["werkstatt", "wehrbau", "festungen"].map((name) => {
    const img = new Image();
    img.src = new URL("dorf/" + name + ".png", document.currentScript.src).href;
    return img;
  });
  const loaded = Promise.all(images.map((img) => img.decode()));
  // Ausschnitte der drei Atlanten. Positionsangaben in den letzten Spalten
  // beziehen sich auf die Originalpixel, damit die Lichtquellen sauber sitzen.
  const places = [
    {
      forge: [0, 0, 506, 496],
      quarters: [518, 0, 506, 494],
      furnace: [142, 424],
      smoke: [99, 57],
      tower: [18, 114, 400, 393],
      arch: [458, 0, 566, 506],
      lights: [592, 862, 371],
      keep: [0, 0, 1254, 404],
      rock: "#92817b",
      shade: "#5f4e53",
    },
    {
      forge: [0, 515, 506, 468],
      quarters: [518, 515, 506, 468],
      furnace: [145, 900],
      smoke: [102, 527],
      tower: [8, 578, 422, 377],
      arch: [445, 519, 579, 436],
      lights: [605, 852, 773],
      keep: [0, 418, 1254, 391],
      rock: "#6a6975",
      shade: "#393843",
    },
    {
      forge: [0, 995, 506, 528],
      quarters: [518, 995, 506, 526],
      furnace: [145, 1434],
      smoke: [103, 1046],
      tower: [13, 1111, 414, 392],
      arch: [445, 962, 579, 542],
      lights: [605, 849, 1328],
      keep: [0, 810, 1254, 419],
      rock: "#a5a4a8",
      shade: "#636076",
    },
  ];
  const enamel = ["#216990", "#ad302a", "#4836a9"],
    light = ["#ffe195", "#ff9956", "#96f9ff"];
  const forgeWidth = 4.32,
    gateWidth = 4.77,
    foot = 0.055;
  const px = (rect, width, x, u) => x + width * ((u - rect[0]) / rect[2] - 0.5);
  const py = (rect, width, v) => (width * (rect[1] + rect[3] - v)) / rect[2] - foot;
  for (const p of places) {
    p.hearth = [px(p.forge, forgeWidth, -3.4, p.furnace[0]), py(p.forge, forgeWidth, p.furnace[1])];
    p.chimney = [px(p.forge, forgeWidth, -3.4, p.smoke[0]), py(p.forge, forgeWidth, p.smoke[1])];
    p.lamps = p.lights
      .slice(0, 2)
      .map((u) => [px(p.arch, gateWidth, 9.3, u), py(p.arch, gateWidth, p.lights[2])]);
  }
  function fill(c, x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  function disc(c, x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function halo(c, x, y, r, color, a) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(0.28, color + "88");
    g.addColorStop(1, color + "00");
    c.save();
    c.globalCompositeOperation = "lighter";
    c.globalAlpha *= a;
    fill(c, x - r, y - r, 2 * r, 2 * r, g);
    c.restore();
  }
  function wall(c, p, level, castle, night) {
    const rows = level + 1;
    c.save();
    if (night) c.filter = "brightness(59%) saturate(75%)";
    const ink = "#282235";
    for (let i = 0; i < rows; i++) {
      const y = -0.28 * (i + 1);
      for (let j = 0; j < 29; j++) {
        const x = -10.3 + j * 0.645 - (i % 2) * 0.32;
        fill(c, x, y, 0.65, 0.29, ink);
        fill(c, x + 0.018, y + 0.02, 0.608, 0.244, (j + i) % 3 ? p.shade : p.rock);
        fill(c, x + 0.02, y + 0.02, 0.6, 0.04, p.rock);
      }
    }
    const lip = -0.28 * rows - 0.12;
    fill(c, -10.4, lip, 18.42, 0.155, ink);
    fill(c, -10.38, lip + 0.022, 18.38, 0.078, p.rock);
    for (let i = 0; i < 31; i++) {
      const x = -10.25 + i * 0.6;
      fill(c, x, lip - 0.265, 0.375, 0.285, ink);
      fill(c, x + 0.027, lip - 0.23, 0.32, 0.222, p.rock);
      fill(c, x + 0.03, lip - 0.14, 0.314, 0.11, p.shade);
      if (level >= 3 && i % 4 === 0) fill(c, x + 0.033, lip + 0.124, 0.32, 0.066, enamel[castle]);
    }
    c.restore();
  }
  // Den Geschützsitz immer auf -3.12 lassen. Erst das bewegliche Geschütz
  // wird vom Kampf-Renderer gezeichnet. Die fünf Nieten zeigen dessen Stufe.
  function platform(c, x, rank, castle, night) {
    const ink = "#1f192a",
      metal = night ? "#826047" : "#c88a45";
    c.save();
    c.translate(x, -3.12);
    fill(c, -1.34, 0, 2.68, 0.148, ink);
    fill(c, -1.294, 0.023, 2.588, 0.066, rank ? metal : "#64616e");
    if (rank) {
      fill(c, -0.56, 0.092, 1.12, 0.222, ink);
      fill(c, -0.518, 0.117, 1.036, 0.15, enamel[castle]);
      for (let i = 0; i < 5; i++) disc(c, (i - 2) * 0.193, 0.193, 0.055, i < rank ? light[castle] : ink);
      if (rank >= 3)
        for (const side of [-1, 1]) {
          fill(c, side * 0.964 - 0.22, 0.13, 0.44, 0.066, light[castle]);
          disc(c, side * 1.17, 0.145, 0.076, ink);
          disc(c, side * 1.17, 0.145, 0.045, metal);
        }
    }
    c.restore();
  }
  function draw(c, ort, level, castle, levels, night) {
    const p = places[ort];
    c.save();
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = "high";
    function art(index, rect, x, w, h = (w * rect[3]) / rect[2]) {
      if (images[index].naturalWidth) c.drawImage(images[index], ...rect, x - w / 2, foot - h, w, h);
    }
    if (level > 1) {
      c.save();
      c.filter = (night ? "brightness(53%) saturate(72%)" : "brightness(84%) saturate(76%)") + " blur(.6px)";
      art(2, p.keep, -1.04, 17.92, 4.76 + 0.85 * (level - 2));
      c.restore();
    }
    wall(c, p, level, castle, night);
    c.save();
    if (night) c.filter = "brightness(63%) saturate(79%) hue-rotate(-6deg)";
    art(0, p.quarters, 0.5, 4.32);
    art(0, p.forge, -3.4, forgeWidth);
    art(1, p.arch, 9.3, gateWidth);
    art(1, p.tower, -7.45, 3.54, 3.12 + foot);
    art(1, p.tower, 5.1, 3.54, 3.12 + foot);
    c.restore();
    platform(c, -7.45, levels[0], castle, night);
    platform(c, 5.1, levels[1], castle, night);
    // Schmale Kontaktschatten auf der Brücke, die Toröffnung bleibt frei.
    for (const [x, w] of [
      [-7.45, 1.9],
      [-3.4, 2.23],
      [0.5, 2.25],
      [5.1, 1.9],
      [7.74, 0.94],
      [10.78, 0.98],
    ]) {
      c.save();
      c.translate(x, 0);
      c.scale(w, 0.13);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      g.addColorStop(0, "#190e26bf");
      g.addColorStop(1, "#190e2600");
      fill(c, -1, -1, 2, 2, g);
      c.restore();
    }
    if (night) {
      for (const src of p.lamps) halo(c, ...src, 0.75, "#ff9129", 0.42);
      halo(c, ...p.hearth, 1, "#ff6e1d", 0.54);
    }
    c.restore();
  }
  // Die Effektebene verwendet im Gegensatz zum Bodencache eine positive Y-Achse nach oben.
  function fx(c, t, ort, level, night) {
    const p = places[ort],
      [x, y] = p.chimney,
      [hx, hy] = p.hearth;
    c.save();
    const flicker = 0.07 * Math.sin(t * 13) + 0.03 * Math.sin(t * 25);
    halo(c, hx, hy, 0.58 + flicker, "#ff8e27", 0.46 + flicker);
    for (const src of p.lamps) halo(c, ...src, 0.35 + flicker, "#ffc351", (night ? 0.74 : 0.33) + flicker);
    for (let i = 0; i < 9; i++) {
      const u = (t * 0.48 + i / 9) % 1;
      c.globalAlpha = 0.22 * (1 - u) * (1 - u);
      disc(
        c,
        x + 0.65 * u * u + u * 0.14 * Math.sin(i * 9 + t * 2),
        y + 1.4 * u,
        0.088 + u * 0.25,
        night ? "#ada4c8" : "#473948",
      );
      c.globalAlpha = (1 - u) * 0.93;
      disc(
        c,
        hx + 0.125 * Math.sin(i * 19 + u * 5) + 0.185 * u,
        hy + 0.89 * u,
        0.012 + 0.012 * (i % 2),
        "#fff0a1",
      );
    }
    c.restore();
  }
  window.Dorfkunst = { ready: () => loaded, draw, fx };
})();
