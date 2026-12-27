// Spielzeit und Kameraversatz kommen aus dem Hauptloop. Kein eigener Timer.
window.Welten = (() => {
  const view = document.getElementById("view");
  // normierte Positionen der Lichtquelle innerhalb der jeweiligen Panorama-Hälfte
  const regions = [
    {
      name: "Sonnau",
      file: "sonnau",
      light: [
        [0.737, 0.188],
        [0.74, 0.176],
      ],
    },
    {
      name: "Eisgrat",
      file: "eisgrat",
      light: [
        [0.741, 0.185],
        [0.749, 0.169],
      ],
    },
    {
      name: "Bernsteinküste",
      file: "bernstein",
      light: [
        [0.776, 0.15],
        [0.776, 0.148],
      ],
    },
  ];
  const layer = (parent, name, tag = "div") => {
    const node = document.createElement(tag);
    node.className = name;
    parent.append(node);
    return node;
  };
  const horizon = layer(view, "w-horizon");
  const scene = layer(view, "w-sky");
  const plate = layer(scene, "w-bild");
  const sun = layer(scene, "w-schein");
  const farSun = layer(view, "w-gestirn");
  function bank(kind, forms) {
    const row = layer(view, "w-wind " + kind);
    const clouds = forms
      .map(([x, y, a, b]) => {
        const shape =
          '<path d="M0 48Q26 46 37 37Q50 29 62 32Q84 7 110 18C127 -4 157 -10 181 12Q193 11 199 21Q227 13 250 32L273 34Q301 37 328 46Q282 46 241 51L154 51L112 55L40 52Z"/>';
        return (
          '<g transform="translate(' +
          x +
          " " +
          y +
          ") scale(" +
          a +
          " " +
          b +
          ')"><g fill="var(--tint)">' +
          shape +
          '</g><g transform="scale(1 .81)" fill="currentColor">' +
          shape +
          '</g><path fill="currentColor" d="M10 58H119L85 61ZM147 63L269 59L235 64Z"/></g>'
        );
      })
      .join("");
    const strip =
      '<svg viewBox="0 0 1600 260" preserveAspectRatio="none" aria-hidden="true">' + clouds + "</svg>";
    row.innerHTML = strip + strip;
    return row;
  }
  const far = bank("w-fern", [
    [32, 62, 1, 0.91],
    [477, 7, 0.54, 0.56],
    [785, 130, 1.32, 0.65],
    [1343, 66, 0.69, 0.78],
  ]);
  const near = bank("w-nah", [
    [22, 99, 1.47, 0.56],
    [763, 15, 0.76, 0.44],
    [1175, 76, 1.17, 0.77],
  ]);
  const mist = layer(view, "w-dunst");
  const land = layer(view, "w-vorland", "canvas");
  const gloom = layer(view, "w-schatten");
  land.width = 2240;
  land.height = 286;
  const dust = layer(view, "w-staub", "canvas");
  const pen = dust.getContext("2d");
  dust.width = 960;
  dust.height = 446;
  const glow = (c) => {
    const sheet = document.createElement("canvas");
    sheet.width = sheet.height = 48;
    const k = sheet.getContext("2d");
    const g = k.createRadialGradient(24, 24, 0, 24, 24, 24);
    g.addColorStop(0, "#ffffed");
    g.addColorStop(0.14, c + "f4");
    g.addColorStop(0.24, c + "75");
    g.addColorStop(1, c + "00");
    k.fillStyle = g;
    k.fillRect(0, 0, 48, 48);
    return sheet;
  };
  const flecks = [glow("#ffdd6c"), glow("#6affe6")];
  const specks = Array.from({ length: 54 }, (_, i) => ({
    x: (i * 0.618034) % 1,
    y: (i * 0.41421356) % 1,
    size: 5 + ((i * 19.72) % 9),
    drift: 0.023 + ((i * 5.12) % 0.052),
    phase: i * 1.611,
  }));
  let id = -1,
    state = null,
    lastSoft = -99,
    lastDust = -1,
    lastFrame = -1,
    low = false;
  const file = (region) => "riss/welten/" + region.file + ".png";
  // Das Gestirn startet knapp links neben den Bedienknöpfen. Jede
  // Illustration hat einen anderen Horizont und damit einen eigenen Ausschnitt.
  const startCrop = (u) => Math.max(0, u * 1.18 - 0.829);
  // Mittlere Tiefe zwischen der festen Brücke und dem fernen Dorf.
  // Nur beim Wechsel der Beleuchtung oder der Landschaft neu zeichnen.
  function bakeLand(region, night) {
    const k = land.getContext("2d");
    k.clearRect(0, 0, land.width, land.height);
    let seed = 7521 + 413 * region;
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const shade = night ? "#121933" : ["#26344c", "#223359", "#3c2945"][region];
    const lit = night ? "#354576" : ["#506249", "#597495", "#965951"][region];
    const edge = night ? "#4973a1" : ["#d3a665", "#a6caec", "#f7b672"][region];
    const poly = (color, ...xy) => {
      k.fillStyle = color;
      k.beginPath();
      for (let i = 0; i < xy.length; i += 2) k.lineTo(xy[i], xy[i + 1]);
      k.closePath();
      k.fill();
    };
    function pine(x, h) {
      k.save();
      k.translate(x, 266);
      k.scale(h * (region === 2 ? 0.006 : 0.01), h * 0.01);
      poly(shade, -2, 0, 0, -100, 4, 0);
      for (let i = 0; i < 7; i++) {
        const y = -100 + i * 10,
          w = 7 + i * 2.5;
        for (const sign of [-1, 1]) {
          k.scale(sign, 1);
          poly(
            shade,
            -1,
            y,
            w * 0.74,
            y + 15,
            w * 0.43,
            y + 13,
            w * 1.13,
            y + 24,
            w * 0.72,
            y + 22,
            w,
            y + 27,
            -2,
            y + 21,
          );
          if (sign > 0) {
            poly(
              lit,
              0,
              y,
              w * 0.74,
              y + 15,
              w * 0.43,
              y + 13,
              w * 1.13,
              y + 24,
              w * 0.52,
              y + 19,
              w * 0.58,
              y + 22,
              1,
              y + 14,
            );
            if (i < 4) poly(edge, 0, y, w * 0.74, y + 15, w * 0.44, y + 12);
          }
          k.scale(sign, 1);
        }
      }
      k.restore();
    }
    function ruin(x, h, flip) {
      k.save();
      k.translate(x, 262);
      k.scale((flip * h) / 200, h / 200);
      // Gebrochene steinerne Strebe mit den Resten eines Spitzbogens.
      poly(
        shade,
        -37,
        0,
        -28,
        -76,
        -25,
        -77,
        -25,
        -152,
        -30,
        -153,
        -33,
        -180,
        -29,
        -195,
        -13,
        -195,
        -11,
        -183,
        -3,
        -183,
        0,
        -190,
        18,
        -188,
        21,
        -178,
        45,
        -179,
        54,
        -190,
        68,
        -182,
        63,
        -170,
        72,
        -165,
        49,
        -153,
        32,
        -130,
        23,
        -105,
        26,
        -48,
        41,
        0,
      );
      poly(lit, -29, -194, -13, -194, -10, -182, -2, -182, 1, -188, 12, -187, 10, -164, -24, -155);
      poly(lit, -22, -146, 12, -153, 10, -112, -5, -103, -3, -79, -22, -82);
      poly(lit, -21, -79, -3, -75, -12, -20, -27, -15);
      poly(edge, -32, -156, 17, -162, -14, -154);
      poly(edge, 15, -180, 51, -183, 53, -177);
      for (let y = -136; y <= -92; y += 14) poly(shade, -24, y, random() * 22, y - 3, -24, y + 1);
      k.restore();
    }
    k.globalAlpha = night ? 0.66 : 0.56;
    for (let i = 0; i < 75; i++) {
      const x = 2250 * random();
      const bank = Math.pow(Math.cos(x / 156), 4);
      pine(x, 50 + (30 + bank * 126) * random());
    }
    k.globalAlpha = night ? 0.85 : 0.77;
    ruin(1524, 125, 1);
    ruin(1680, 181, -1);
    ruin(2116, 248, -1);
    for (const x of [30, 172, 773, 963, 1294, 1496, 1711, 1910, 1994, 2120, 2176]) {
      pine(x, 106 + random() * 78);
      pine(x + 24, 90 + random() * 51);
    }
    k.globalAlpha = 1;
  }

  function set(wave) {
    // Jede Region dauert einen gesamten Feldzug. Die Tageszeit wechselt
    // in Etappen, unabhängig von Pausen zwischen einzelnen Horden.
    const n = Math.max(0, Math.floor(wave) - 1);
    const slot = n % 15;
    const region = Math.floor(n / 15) % regions.length;
    const index = region * 2 + Number((slot >= 5 && slot < 10) || slot >= 13);
    if (id === index) return state;
    id = index;
    const r = regions[index >> 1],
      night = !!(index % 2),
      [u, v] = r.light[index % 2];
    view.classList.toggle("w-night", night);
    sun.style.left = u * 100 + "%";
    sun.style.top = v * 100 + "%";
    farSun.style.top = v * 111 - 2 + "%";
    horizon.style.backgroundPosition = "center " + [0, 50, 100][region] + "%";
    plate.style.backgroundImage = 'url("' + file(r) + '")';
    lastFrame = lastDust = -1;
    lastSoft = -99;
    bakeLand(region, night);
    state = { name: r.name, night, sunX: u * 1.18 - 0.01 - startCrop(u), sunY: v * 1.11 - 0.02 };
    return state;
  }
  function frame(time, soft = 0, perf = 1) {
    if (!state) set(1);
    // Die Burg zieht an der Kamera vorbei, die Bergkette bleibt weit hinten.
    const pan = Math.max(0, Math.min(1, soft / 28));
    if (pan !== lastSoft) {
      lastSoft = pan;
      const u = regions[id >> 1].light[id % 2][0];
      const offset = startCrop(u) + pan * 0.63;
      // Nur ein schmaler Streifen überblendet die beiden Panoramaenden.
      // Die Silhouette links bleibt deckend, bis sie aus dem Bild läuft.
      const edge = 1.01 - 1.62 * pan;
      const pos = Math.max(0, 1 - (offset + 0.01 + edge + 0.177) / 1.18);
      scene.style.maskPosition = (100 * pos).toFixed(3) + "% 0";
      const fade = clamp((pan - 0.18) / 0.21, 0, 1);
      const blend = fade * fade * (3 - 2 * fade);
      farSun.style.opacity = String(blend);
      horizon.style.transform = "translate3d(" + (-22 * pan).toFixed(3) + "%,0,0)";
      state.sunX = u * 1.18 - 0.01 - offset + blend * 0.41 * pan;
      farSun.style.left = state.sunX * 100 + "%";
      scene.style.transform = "translate3d(" + ((-100 * offset) / 1.18).toFixed(4) + "%,0,0)";
      land.style.transform = "translate3d(" + ((-58 * pan) / 1.6).toFixed(4) + "%,0,0)";
      gloom.style.opacity = String(pan * pan);
    }
    // Immer wiederholte Wolkenbänder ergeben eine nahtlose Bewegung.
    const sparse = perf < 0.78;
    if (sparse !== low) {
      low = sparse;
      view.classList.toggle("w-klein", low);
    }
    if (time >= lastFrame && time - lastFrame < 1 / (low ? 24 : 48)) return;
    lastFrame = time;
    mist.style.transform =
      "translate3d(" + (4 - pan * 8 + 2.8 * Math.sin(time * 0.084)).toFixed(3) + "%,0,0)";
    far.style.transform =
      "translate3d(" + (-50 + ((time * 0.24 + 29 - pan * 5.2) % 50)).toFixed(3) + "%,0,0)";
    if (!low)
      near.style.transform =
        "translate3d(" + (-50 + ((time * 0.54 + 12 - pan * 10.8) % 50)).toFixed(3) + "%,0,0)";
    if (time >= lastDust && time - lastDust < 1 / (low ? 18 : 32)) return;
    lastDust = time;
    pen.clearRect(0, 0, 960, 446);
    const sample = flecks[+state.night];
    let limit = low ? 20 : specks.length;
    for (let i = 0; i < limit; i++) {
      const pt = specks[i],
        q = (pt.y + time * pt.drift) % 1;
      const x =
        ((pt.x * 1050 + 1050 - pan * pt.size * 31) % 1050) - 45 + Math.sin(pt.phase + time * 0.72) * 21;
      const y = 438 - q * 406;
      const flicker = 0.65 + 0.35 * Math.cos(time * 2.7 + pt.phase);
      const falloff = state.night ? 0.88 : Math.max(0.26, 1 - Math.abs(x / 960 - state.sunX + 0.18) * 1.25);
      pen.globalAlpha = flicker * falloff * Math.min(1, q * 7, (1 - q) * 7);
      pen.drawImage(sample, x, y, pt.size, pt.size);
    }
    pen.globalAlpha = 1;
  }
  return { set, frame };
})();
