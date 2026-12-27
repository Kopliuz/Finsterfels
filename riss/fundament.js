// Eine Einheit im Entwurf entspricht einem Hundertstel der Spielwelt.
// Der Bogen sitzt hinter der Laufbahn. Seine Durchfahrt bleibt durchsichtig.
window.Fundament = (() => {
  "use strict";

  function draw(c, x, built, level = 1) {
    c.save();
    c.translate(x, -3.12);
    c.scale(0.01, 0.01);
    c.lineJoin = "round";
    c.lineCap = "round";
    const ink = "#180f20";
    let seed = 1931 + Math.round(100 * x);
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const stone = ["#c2a079", "#dfc797", "#bc9573", "#d0b386", "#d5b484"];
    const tone = () => stone[Math.floor(rand() * stone.length)];
    function path(points, fill, width = 0, stroke = ink) {
      c.beginPath();
      c.moveTo(points[0], points[1]);
      for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
      if (fill) {
        c.closePath();
        c.fillStyle = fill;
        c.fill();
      }
      if (width) {
        c.strokeStyle = stroke;
        c.lineWidth = width;
        c.stroke();
      }
    }
    const line = (p, color, w = 1.5) => path(p, null, w, color);
    function shade(x1, y1, x2, y2, ...stops) {
      const g = c.createLinearGradient(x1, y1, x2, y2);
      stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
      return g;
    }
    function shadow(cx, cy, rx, ry) {
      c.beginPath();
      c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      c.fillStyle = "#180b2994";
      c.fill();
    }
    function brass(a, b, y, h, bright = false) {
      const metal = shade(a, y, b, y, "#804621", "#ec9f2d", "#ffed92", "#b46525", "#f7ba47");
      path([a, y + 2, a + 3, y, b - 3, y, b, y + 2, b - 2, y + h, a + 1, y + h], metal, 2.7);
      line([a + 3, y + 2, b - 3, y + 2], "#fff3bb", 1.9);
      line([a + 3, y + h - 2, b - 4, y + h - 2], "#663827", 2);
      if (bright && h > 8) {
        for (const p of [a + 7, b - 8]) {
          path([p - 2, y + 5, p, y + 3, p + 2, y + 5, p, y + 7], "#ffe9a7", 1.4);
        }
      }
    }

    if (!built) {
      // Unbelegt bleibt nur ein flacher Satz Fundamentsteine im Pflaster.
      shadow(-8, 312, 158, 10);
      path([-146, 304, -118, 294, 119, 294, 146, 304, 139, 314, -139, 314], "#554458", 3);
      for (let i = 0; i < 6; i++) {
        const a = -141 + 47 * i,
          b = -119 + i * 39.67;
        path([a, 304, b, 294, b + 39.67, 294, a + 47, 304], tone(), 2);
        line([a + 6, 303, a + 44, 303], "#ffe4a0", 2.4);
        path([a, 305, a + 47, 305, a + 46, 312, a + 1, 312], "#796057", 1.7);
      }
      for (const a of [-107, 93]) {
        path([a, 313, a, 303, a * 0.84, 294, (a + 14) * 0.84, 294, a + 14, 303, a + 14, 313], "#bf772f", 2.5);
        line([a + 3, 307, a + 3, 303, a * 0.84 + 3, 296], "#ffe195", 2.2);
      }
      c.restore();
      return;
    }

    // Hintere Laibung und die dunkle Unterseite des Gewölbes.
    shadow(-6, 310, 149, 10);
    const point = (angle, radius, depth = 0) => [
      radius * Math.cos(angle) - depth,
      158 - radius * 1.08 * Math.sin(angle) - depth * 0.14,
    ];
    const step = Math.PI / 13;
    for (let i = 0; i < 13; i++) {
      let a = i * step,
        b = a + step;
      path([...point(a, 93), ...point(b, 93), ...point(b, 93, 13), ...point(a, 93, 13)], "#59465a", 2.6);
    }
    for (let i = 0; i < 5; i++) {
      const y = 158 + 30 * i;
      path([79, y - 2, 94, y, 94, y + 31, 79, y + 27], i % 2 ? "#664858" : "#755862", 2);
    }
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      const bright = side === 1;
      shadow(112, 312, 46, 8);
      path([0, 5, 121, 5, 124, 145, 124, 160, 91, 157, 83, 115, 53, 87, 0, 66], "#85665c", 3);
      // Verband aus unterschiedlich tiefen Quadern und Randsteinen.
      for (let j = 0; j < 5; j++) {
        const y = 148 + j * 28,
          l = 91 - Math.floor(j / 3),
          r = 122 + j * 1.7 + rand() * 3;
        path(
          [l, y, r - 2, y, r + 1, y + 4, r + 2, y + 27, r - 2, y + 30, l + 1, y + 30, l - 1, y + 27],
          tone(),
          3,
        );
        path([r - 8, y + 5, r, y + 2, r + 2, y + 26, r - 6, y + 28], bright ? "#fff0b5" : "#8a6155");
        path([l, y + 4, l + 8, y + 8, l + 8, y + 23, l, y + 26], bright ? "#946855" : "#f2dd9d");
        path([l + 1, y + 24, r - 9, y + 22, r, y + 27, l + 1, y + 28], "#5c3a427a");
        line([l + 2, y + 5, l + 7, y + 3, r - 5, y + 3], "#fff2bb", 2.3);
        line([r - 8, y + 6, r - 7, y + 19], "#593c39", 1.4);
        const q = 98 + 6 * rand();
        if (j % 2 === 0) line([q, y + 1, q + 3, y + 9, q + 10, y + 11, q + 8, y + 16], "#452735", 1.6);
        for (let k = 0; k < 3; k++)
          line([q + 4 * k, y + 23, q + 4 * k + 4, y + 17 - rand() * 3], "#573f4d94");
      }
      // Winkelförmiger Strebepfeiler und auskragender Schaftfuß.
      path([119, 191, 129, 182, 143, 271, 139, 300, 116, 300], bright ? "#b57c54" : "#705054", 3);
      path([117, 191, 125, 194, 131, 271, 115, 271], "#d4ae79", 2.2);
      line([120, 195, 121, 222, 125, 258], "#fff3bf", 2.1);
      line([118, 230, 127, 231, 136, 226], ink, 2.1);
      path([85, 273, 138, 273, 147, 300, 145, 311, 78, 311, 78, 300], tone(), 3.6);
      path([116, 275, 138, 274, 145, 298, 124, 298], "#865c49", 1.9);
      line([80, 301, 145, 301], ink, 2.8);
      line([84, 304, 143, 304], "#ffecab", 1.9);
      path([80, 309, 83, 305, 118, 307, 143, 304, 143, 310], "#5b3b47a3");
      brass(82, 141, 265, 11, true);
      if (level >= 3) {
        path([92, 279, 107, 279, 104, 298, 91, 298], "#425166", 2.4);
        line([96, 282, 95, 294], "#fdd069", 2.7);
        brass(91, 127, 203, 8);
      }
      // Deckstein des Pfeilers und die kurzen Quader über den Bogenzwickeln.
      path([81, 144, 133, 144, 132, 161, 125, 169, 88, 169, 82, 163], "#846053", 3.1);
      path([83, 147, 125, 147, 120, 164, 92, 164], "#d5af77", 2);
      brass(80, 134, 144, 10, true);
      for (let k = 0; k < 3; k++) {
        const y = 24 + k * 31;
        path([68 + k * 17, y, 123, y, 123, y + 31, 64 + k * 17, y + 31], tone(), 2.3);
        line([78 + k * 16, y + 3, 119, y + 3], "#ffe2a6", 2.8);
      }
      c.restore();
    }

    // Die Fugen der dreizehn Bogensteine laufen radial zum Mittelpunkt.
    for (let i = 0; i < 13; i++) {
      const a = i * step,
        b = a + step;
      const pt = (u, r) => point(a + u * step, r);
      path([...pt(0, 89), ...pt(0, 124), ...pt(1, 124), ...pt(1, 89)], tone(), 3.2);
      path(
        [...pt(0.05, 91), ...pt(0.05, 119), ...pt(0.22, 114), ...pt(0.3, 99), ...pt(0.89, 92)],
        "#75505294",
      );
      line([...pt(0.14, 120), ...pt(0.86, 121), ...pt(0.89, 105)], "#fce7a8", 2.9);
      line([...pt(0.04, 91), ...pt(0.91, 91)], "#674554", 3.2);
      if (i % 2) {
        line([...pt(0.44, 123), ...pt(0.55, 116), ...pt(0.38, 113), ...pt(0.5, 108)], "#442e3c", 1.6);
      }
      for (let j = 0; j < 3; j++)
        line([...pt(0.1 + j * 0.16, 95), ...pt(0.23 + j * 0.16, 96 + rand() * 6)], "#704d47", 1.4);
    }

    // Krone mit zwei Konsolen. Die Oberkante berührt den Turm bei y = -3,12.
    for (const side of [-1, 1]) {
      c.save();
      c.scale(side, 1);
      path([86, 15, 139, 15, 135, 44, 124, 51, 120, 69, 106, 65, 101, 43, 91, 41], "#805249", 3.3);
      path([104, 23, 126, 23, 121, 46, 114, 61, 108, 58, 107, 42], "#d7ad74", 2);
      line([108, 34, 111, 53, 115, 53], "#fff0bb", 2.5);
      if (level >= 3) brass(105, 135, 34, 9);
      c.restore();
    }
    path([-143, 4, -128, -7, 128, -7, 143, 4, 134, 28, 119, 36, -119, 36, -134, 28], "#392739", 3.6);
    path([-142, 3, -127, -6, 127, -6, 142, 3], "#c69755", 2);
    // Das leicht erhöhte Steinlager verdeckt den transparenten Sprite-Rand.
    const seat = 78 + level * 5;
    path([-seat - 4, 2, -seat, -10, seat, -10, seat + 4, 2], "#55393b", 2.5);
    line([-seat + 1, -6, seat - 1, -6], "#916341", 3);
    brass(-137, 137, 19, 10, true);
    for (let i = 0; i < 8; i++) {
      const a = -144 + 36 * i;
      path([a, 4, a + 3, -2, a + 33, -2, a + 36, 4, a + 35, 15, a + 2, 15], tone(), 3);
      line([a + 3, 5, a + 7, 2, a + 31, 2], "#fff6bd", 3.5);
      line([a + 4, 12, a + 31, 12], "#936048", 2.4);
    }
    path([-22, 16, 22, 16, 14, 55, 0, 70, -14, 55], level >= 3 ? "#d69433" : "#cfab7a", 3.8);
    line([-17, 21, 15, 21, 10, 49, 1, 62], "#ffecad", 2.4);
    if (level >= 3) {
      path([0, 22, 14, 39, 0, 59, -14, 39], "#2a2435", 2.2);
      path([0, 26, 10, 39, 0, 54, -10, 39], level === 5 ? "#56f6e8" : "#168783", 1.6);
      path([0, 29, 0, 40, -7, 39], "#fffadd");
      path([0, 40, 9, 39, 0, 53], "#095f71");
    } else {
      line([-7, 28, 0, 33, -2, 41, 3, 47], "#644134", 2);
    }
    c.restore();
  }

  return { draw };
})();
