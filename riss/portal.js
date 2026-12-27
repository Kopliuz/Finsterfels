"use strict";

// Eigene Zeichenebene hinter allen Einheiten. Die Kameramatrix ist dieselbe
// wie für ink. Das Tor wird nur gezeichnet, wenn es sichtbar werden kann.
window.Portal = (() => {
  const tau = 2 * Math.PI;
  const stone = new Image();
  stone.src = "riss/welten/portal.png";
  const canvas = (w, h) => {
    const image = document.createElement("canvas");
    image.width = w;
    image.height = h;
    return image;
  };

  // Das Original ist für die kleine Spielfläche zu groß. Einmal verkleinern,
  // damit nicht pro Frame 1,6 Millionen Quellpixel abgetastet werden.
  const gate = canvas(544, 816);
  let loaded = false;
  const built = stone.decode().then(() => {
    const k = gate.getContext("2d");
    k.imageSmoothingQuality = "high";
    k.drawImage(stone, 0, 0, gate.width, gate.height);
    loaded = true;
  });
  const ready = () => built;

  function halo(color, center = "#ffffff") {
    const c = canvas(144, 144),
      g = c.getContext("2d");
    const a = g.createRadialGradient(72, 72, 0, 72, 72, 72);
    a.addColorStop(0, center);
    a.addColorStop(0.15, color + "cb");
    a.addColorStop(0.4, color + "61");
    a.addColorStop(1, color + "00");
    g.fillStyle = a;
    g.fillRect(0, 0, 144, 144);
    return c;
  }
  const fire = halo("#ff0089"),
    haze = halo("#7915fb", "#f73bff"),
    lilac = halo("#ca65ff"),
    shade = halo("#100522", "#11071c");

  // Feine, gebogene Energiezungen um das schwarze Zentrum des Risses.
  // Nur Rotation und pulsierende Deckkraft werden zur Laufzeit berechnet.
  function vortex(count, warm) {
    const c = canvas(384, 384),
      g = c.getContext("2d");
    g.translate(192, 192);
    const tint = g.createRadialGradient(0, 0, 10, 0, 0, 186);
    tint.addColorStop(0, warm ? "#ff116d00" : "#391eff00");
    tint.addColorStop(0.28, warm ? "#ff4578cc" : "#d885ffec");
    tint.addColorStop(0.68, warm ? "#ff00a3ad" : "#9b1affba");
    tint.addColorStop(1, warm ? "#ff93c200" : "#edcdff00");
    g.fillStyle = g.strokeStyle = tint;
    for (let i = 0; i < count; i++) {
      const r = 118 + 56 * (0.5 + 0.5 * Math.sin(i * 5.2));
      const b = 4 + ((i * 3.47) % 13);
      const points = [];
      const turn = 2.7 + 1.5 * Math.cos(i * 7.3);
      g.rotate(tau / count);
      g.beginPath();
      for (let j = 0; j <= 56; j++) {
        const d = j / 56,
          a = turn * d - 1.55,
          u = Math.sin(d * Math.PI);
        const length = r * (1 - 0.52 * d) - 25 * d;
        const twist = u * (1.3 * Math.sin(2.4 * j + i) + 2.5 * Math.cos(j * 0.76 + i));
        const l = length + twist;
        const px = Math.cos(a),
          py = Math.sin(a);
        g.lineTo(l * px, l * py);
        points.push([px * (l - b * u), py * (l - b * u)]);
      }
      g.globalAlpha = i % 4 === 1 ? 0.84 : 0.47;
      g.lineWidth = i % 2 ? 1 : 2;
      g.stroke();
      for (let j = points.length - 1; j >= 0; j--) g.lineTo(...points[j]);
      g.fill();
    }
    return c;
  }
  const whorl = vortex(12, false),
    streaks = vortex(9, true);
  // Positionsangaben in der Bildfläche 1024 × 1536.
  const runes = [
    [121, 817],
    [903, 817],
    [121, 1020],
    [903, 1020],
    [121, 1182],
    [903, 1182],
  ];
  const dust = Array.from({ length: 44 }, (_, i) => ({
    x: (i * 0.414214) % 1,
    y: (i * 0.618034) % 1,
    speed: 0.1 + 0.018 * (i % 7),
  }));

  function draw(x, time, active, pulse = 0) {
    if (!loaded) return;
    const k = torInk;
    const flash = Math.min(1, Math.max(0, pulse));
    const power = active ? 0.8 : 0.32;
    const wave = 0.5 + 0.5 * Math.cos(time * 2.92);
    const height = Math.min(8.15, Math.max(6.08, H * 0.515));
    k.save();
    k.translate(x, 0);
    k.scale(Math.min(5.52, height * 0.78) / 1024, -height / 1536);
    k.translate(-512, -1521);
    k.drawImage(shade, -356, 1410, 1458, 201);
    const q = Reise.broken;
    if (q > 0) {
      // Zerlegung in 48 dreieckige Steinsplitter mit eigener Flugbahn und Rotation.
      for (let j = 0; j < 6; j++)
        for (let i = 0; i < 4; i++)
          for (let side = 0; side < 2; side++) {
            const a = i * 256,
              b = j * 256,
              seed = 2 * (i + 4 * j) + side;
            const cx = a + (side ? 171 : 85),
              cy = b + (side ? 171 : 85);
            k.save();
            k.translate(
              cx + q * ((cx - 512) * 1.46 + Math.sin(seed * 17) * 310),
              cy + q * ((cy - 1000) * 1.1 - 465 + Math.cos(seed * 13) * 260) + 1340 * q * q,
            );
            k.rotate(Math.sin(seed * 7 + 1) * q * 3.3);
            k.translate(-cx, -cy);
            k.globalAlpha = clamp((1.22 - q) * 1.6, 0, 1);
            k.beginPath();
            k.moveTo(a + 256, b);
            k.lineTo(side ? a + 256 : a, side ? b + 256 : b);
            k.lineTo(a, b + 256);
            k.closePath();
            k.clip();
            k.drawImage(gate, 0, 0, 1024, 1536);
            k.strokeStyle = "#f1cfff";
            k.lineWidth = 4;
            k.stroke();
            k.restore();
          }
      k.globalCompositeOperation = "lighter";
      k.globalAlpha = clamp(1 - q * 1.4, 0, 1);
      k.drawImage(lilac, -252, 54, 1512, 1792);
      k.restore();
      return;
    }
    k.drawImage(gate, 0, 0, 1024, 1536);

    k.globalCompositeOperation = "lighter";
    function light(img, x, y, w, h, opacity) {
      k.globalAlpha = Math.min(1, opacity);
      k.drawImage(img, x - w * 0.5, y - h * 0.5, w, h);
    }
    // Siegel, Augen und Runen reagieren alle auf den tatsächlichen Spawn.
    light(fire, 512, 122, 456, 488, 0.25 + 0.22 * wave + flash * 0.24);
    light(fire, 513, 105, 312, 31, 0.23 + 0.3 * wave + 0.35 * flash);
    for (const x of [477, 548]) light(fire, x, 360, 140, 110, 0.4 + 0.44 * flash);
    for (let i = 0; i < runes.length; i++) {
      const [rx, ry] = runes[i];
      const intensity = Math.pow(0.5 + 0.5 * Math.sin(time * 3 + (i >> 1) * 1.65), 2);
      light(fire, rx, ry, 136, 222, 0.21 + 0.45 * intensity + flash * 0.32);
    }
    const cx = 512,
      cy = 1040;
    light(haze, cx, cy, 653, 983, 0.56 * power + 0.16 * flash);
    k.save();
    k.translate(cx, cy);
    k.scale(1, 1.56);
    const size = 608 + 36 * wave + flash * 57;
    k.rotate(-time * 0.72);
    light(whorl, 0, 0, size, size, power * 0.81 + flash * 0.18);
    k.scale(-1, -1);
    k.rotate(-time * 0.57);
    light(streaks, 0, 0, size * 0.82, size * 0.82, power * 0.63 + 0.12 * wave);
    k.restore();

    light(lilac, cx, cy, 208, 274, (0.32 + 0.2 * wave) * power);
    if (flash > 0.015) {
      light(lilac, cx, cy, 572, 838, 0.75 * flash);
      light(fire, cx, cy, 880, 68, flash);
      k.globalAlpha = flash * 0.8;
      k.beginPath();
      k.ellipse(cx, cy, 238 - flash * 188, 405 - flash * 313, 0, 0, tau);
      k.strokeStyle = "#ffb5fd";
      k.lineWidth = 6 + 8 * flash;
      k.stroke();
    }
    light(fire, 509, 1510, 1152, 134, power * 0.57 + 0.25 * flash);
    k.fillStyle = "#ffd6f3";
    for (let i = 0; i < (perf < 0.8 ? 20 : dust.length); i++) {
      const d = dust[i],
        f = (d.y + time * d.speed) % 1;
      const ex = 512 + (d.x - 0.5) * 570 + Math.sin(i + f * 9) * 25;
      const ey = 1515 - f * 884;
      k.globalAlpha = Math.min(1, 6 * f, 6 * (1 - f)) * (power + 0.1);
      k.fillRect(ex, ey, 3 + (i % 4), 7 + (i % 8));
    }
    k.restore();
  }
  return { draw, ready };
})();
