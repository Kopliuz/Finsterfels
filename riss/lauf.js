"use strict";

// Separate Schulter-, Waffen- und Beinschichten. Zeichenmaß 100 px pro Weltmeter.
// Heldin, Schildwache, Feldschützin, Bombardier, Runenmagier, Jägerin, Alchemistin, Ordensheiler.
window.Lauf = (() => {
  const TAU = Math.PI * 2,
    ink = "#120f22";
  const sheet = new Image(),
    order = new Image(),
    guns = new Image();
  order.src = "riss/lauf/orden.png";
  sheet.src = "riss/lauf/figuren.png";
  guns.src = "riss/guns.png";
  const cast = [
    {
      box: [10, 88, 547, 414],
      waist: [204, 458],
      s: 0.309,
      width: 1,
      size: 1,
      edge: "M9 85H557V322H482L455 449V502H9Z",
      cut: "M260 279L311 284L337 254L526 245L555 263V390H467L448 428L381 426L365 386L335 380L303 383L285 336L258 344Z",
      pivot: [267, 294],
      muzzle: [546, 295],
      cloth: ["#463b5f", "#897995", "#804d3d", "#ffdfbd", "#a86831"],
    },
    {
      box: [507, 42, 495, 462],
      waist: [733, 458],
      s: 0.253,
      width: 1.07,
      size: 0.98,
      edge: "M507 42H1002V504H507V331L582 309V220H507Z",
      cut: "M886 302L915 313L950 297L996 304L997 395L894 406L880 388Z",
      pivot: [883, 350],
      muzzle: [956, 350],
      cloth: ["#183c84", "#4284d6", "#3b4e76", "#dae8f7", "#ffb21f"],
    },
    {
      box: [1020, 75, 511, 430],
      waist: [1212, 458],
      s: 0.265,
      width: 0.91,
      size: 0.96,
      cut: "M1272 288L1301 266L1519 263L1530 331L1449 336L1435 378L1404 382L1398 433L1341 421L1318 403L1263 397L1236 392L1229 349L1265 344Z",
      pivot: [1272, 306],
      muzzle: [1514, 306],
      cloth: ["#41213d", "#955672", "#754136", "#f2ac45", "#cf7027"],
    },
    {
      box: [10, 577, 501, 404],
      waist: [188, 934],
      s: 0.305,
      width: 1.23,
      size: 0.85,
      edge: "M10 577H511V857L471 978H10Z",
      cut: "M210 780L244 747L293 744L317 731L342 719L509 710V920L330 912L290 887L248 889L191 884L177 866L178 817L210 809Z",
      pivot: [223, 782],
      muzzle: [499, 783],
      cloth: ["#393144", "#736e8d", "#514659", "#ffad5c", "#ff6f24"],
    },
    {
      box: [500, 556, 517, 423],
      waist: [714, 935],
      s: 0.276,
      width: 0.95,
      size: 0.97,
      edge: "M500 556H1017V979H500V870L526 831V700H500Z",
      cut: "M768 884L782 842L835 810L847 766L855 725L869 663L882 602L1009 577L1016 708L949 748L922 787L888 835L872 878L819 940L789 924L773 907Z",
      pivot: [785, 863],
      muzzle: [981, 619],
      cloth: ["#2c214d", "#605495", "#493165", "#47f3ff", "#f1a832"],
    },
    {
      sheet: order,
      box: [5, 65, 737, 627],
      waist: [294, 623],
      s: 0.192,
      width: 0.92,
      size: 0.98,
      cut: "M321 344L370 344L401 314L499 268L557 254L704 309L744 331L739 472L538 465L512 513L457 539L426 474L381 473L321 485L295 430Z",
      pivot: [337, 377],
      muzzle: [711, 358],
      cloth: ["#234238", "#71904d", "#774125", "#e9ce81", "#eda832"],
    },
    {
      sheet: order,
      box: [743, 35, 702, 660],
      waist: [1002, 628],
      s: 0.179,
      width: 1,
      size: 0.95,
      cut: "M999 474L1043 457L1064 434L1060 394L1084 389L1100 360L1145 357L1181 316L1357 301L1445 356L1444 469L1313 479L1289 514L1222 552L1161 505L1132 542L1066 537L1010 549Z",
      pivot: [1074, 412],
      muzzle: [1421, 410],
      cloth: ["#502240", "#9e4386", "#6b3f36", "#b3f93e", "#df9a24"],
    },
    {
      sheet: order,
      box: [1448, 34, 724, 660],
      waist: [1784, 627],
      s: 0.181,
      width: 1.04,
      size: 0.99,
      cut: "M1837 501L1873 490L1934 446L1960 336L1943 327L1937 109L2172 115V441L2024 434L1979 529L1948 552L1912 612L1870 613L1868 574L1837 567Z",
      pivot: [1841, 531],
      muzzle: [2061, 208],
      cloth: ["#844836", "#be7052", "#775246", "#faf2d9", "#f6b72d"],
    },
  ];

  function canvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c.getContext("2d");
  }
  // Ausschnitt an den Handgelenken beim Laden, ohne Pixel-Lesezugriffe (auch file://).
  function crop(who, weapon) {
    const [x, y, w, h] = who.box;
    const c = canvas(w, h);
    c.translate(-x, -y);
    if (who.edge) c.clip(new Path2D(who.edge));
    const mask = new Path2D(who.cut);
    if (!weapon) mask.rect(x, y, w, h);
    c.clip(mask, "evenodd");
    c.drawImage(who.sheet || sheet, 0, 0);
    return c.canvas;
  }
  function damageTint(src) {
    const c = canvas(src.width, src.height);
    c.drawImage(src, 0, 0);
    c.globalCompositeOperation = "source-atop";
    c.fillStyle = "#ffab98da";
    c.fillRect(0, 0, src.width, src.height);
    return c.canvas;
  }

  // Die Konturen für die Gelenke werden nur einmal gerastert.
  function plates(id, far) {
    const [base, lit, boot, metal, gold] = cast[id].cloth;
    const part = (paint) => {
      const c = canvas(150, 198);
      c.scale(2, 2);
      c.translate(30, 22);
      c.lineJoin = "round";
      const shape = (d, fill, w = 0) => {
        const path = new Path2D(d);
        c.fillStyle = fill;
        c.fill(path);
        if (w) {
          c.lineWidth = w;
          c.strokeStyle = ink;
          c.stroke(path);
        }
      };
      paint(shape);
      if (far) {
        c.globalCompositeOperation = "source-atop";
        c.fillStyle = "#150e326e";
        c.fillRect(-30, -22, 75, 99);
      }
      return c.canvas;
    };
    const thigh = part((p) => {
      p(
        "M-18 -9 Q-7 -20 11 -16 L17 -4 17 10 14 15 16 24 11 51 3 58 -12 54 -11 46 -18 27 -16 22 -21 16 Z",
        base,
        3.8,
      );
      p("M-17 1 L-3 11 9 10 -11 16 -9 24 6 38 3 48 -10 44 -16 30 -15 20 -19 15Z", "#211631");
      p("M14 5 L15 10 10 14 13 22 9 32 5 21 -3 15 7 15Z", lit);
      p("M-17 26L14 18 13 24 -16 32Z", "#6b3f2a", 2);
      p("M-16 13L-2 14 0 29 -15 28Z", boot, 2.4);
      p("M-15 14L-5 15 -7 18 -13 19Z", gold);
      p("M-12 33L-3 37 -9 36 -4 40 -11 37Z", ink);
    });
    const calf = part((p) => {
      p("M-12 -2 L10 -1 13 14 9 27 7 54 -10 55 -14 30 -17 22 -13 10Z", boot, 3.6);
      p("M-12 11L-3 15 -3 31 4 41 -8 39 -13 24Z", "#261928");
      p("M-15 14L13 12 13 18 -14 22Z", gold, 2.6);
      p("M-10 33L9 29 9 34 -10 38Z", "#ad7850", 2.5);
      p("M-11 45L9 38 9 46 -10 50Z", "#5c392a", 2.4);
      p("M1 22L10 19 5 27 2 28Z", metal);
      p("M-11 -7L2 -13 14 -8 16 3 11 13 0 16 -11 9Z", id === 1 ? lit : boot, 3.4);
      p("M-7 -7L5 -10 12 -5 11 6 3 12 -5 6Z", metal, 1.9);
      p("M-6 2L5 8 11 3 3 11Z", "#24162c7c");
      p("M-6 -6L5 -9 10 -5 4 -6 -3 -3Z", "#fff5d8");
    });
    const foot = part((p) => {
      p("M-11 -8L6 -11 14 -4 24 -2 29 4 28 10 4 10 -2 8 -4 10 -14 10 -14 0Z", boot, 3.4);
      p("M-12 4L6 2 13 5 27 3 28 9 -13 9Z", "#23162a");
      p("M-8 -7L5 -10 8 -6 -8 -2Z", gold, 1.8);
      p("M13 -3L23 -1 26 3 11 3Z", metal, 1.9);
      p("M1 -4L13 -3 7 0 14 1 4 2 -1 -1Z", ink);
    });
    return { thigh, calf, foot };
  }
  let loaded = false;
  const built = Promise.all([sheet.decode(), order.decode(), guns.decode()]).then(() => {
    cast.forEach((g, i) => {
      const body = crop(g, false);
      g.body = [body, damageTint(body)];
      g.weapon = crop(g, true);
      g.legs = [plates(i, false), plates(i, true)];
    });
    loaded = true;
  });

  // 0..39 % des Zyklus ist der Stiefel ortsfest in der Welt.
  // Beim Abheben zuerst die Ferse einziehen, dann das Knie vorführen.
  const stride = 306,
    support = 0.39,
    halfStep = 0.5 * stride * support;
  function leg(k, g, far, hip, phase, running) {
    const a = phase >= 1 ? phase - 1 : phase;
    const f = Math.max(0, (a - support) / (1 - support)),
      s = Math.sin(Math.PI * f);
    const swing = -halfStep + 2 * halfStep * f * f * (3 - 2 * f) - 20 * Math.sin(TAU * f);
    const dx = (a <= support ? halfStep - a * stride : swing) * running + (far ? 26 : -24) * (1 - running);
    const tilt = (0.5 + 0.67 * Math.cos(f * Math.PI)) * s * running;
    const up = running * s ** 1.45 * (40 + 14 * Math.cos(f * Math.PI));
    const sole = Math.max(12, 10 * Math.cos(tilt) + 29 * g.width * Math.sin(tilt));
    const dy = hip / g.size - sole - up;
    k.save();
    k.translate(0, -hip);
    k.scale(g.size, g.size);
    const len = Math.max(1, Math.hypot(dx, dy));
    const mid = Math.sqrt(Math.max(0, 55 * 55 - len * len * 0.25)) / len;
    // Zwei gleich lange Knochen. Die Lösung mit nach vorn zeigendem Knie wählen.
    const kneeX = dx * 0.5 + dy * mid,
      kneeY = dy * 0.5 - dx * mid;
    const skin = g.legs[far];
    function bone(sprite, x, y, angle) {
      k.save();
      k.translate(x, y);
      k.rotate(angle);
      k.scale(g.width, 1);
      k.drawImage(sprite, -30, -22, 75, 99);
      k.restore();
    }
    bone(skin.thigh, 0, 0, -Math.atan2(kneeX, kneeY));
    bone(skin.foot, dx, dy, tilt);
    bone(skin.calf, kneeX, kneeY, -Math.atan2(dx - kneeX, dy - kneeY));
    k.restore();
  }

  const spark = new Path2D("M0 0L8 -10 14 -35 29 -15 76 -27 52 -8 130 0 46 12 74 40 22 17 10 23 10 7Z");
  const slash = new Path2D("M66 -412 Q492 -336 384 106 Q425 -222 66 -412Z");
  const holdingHands = new Path2D(
    "M245 268L317 280L337 304L430 311L492 306L482 380L446 378L418 355L416 332L380 335L382 409L248 399Z",
  );
  function flash(k, color, power) {
    k.save();
    k.scale(power, power);
    k.fillStyle = color;
    k.fill(spark);
    k.scale(0.8, 0.62);
    k.fillStyle = "#ffffdf";
    k.fill(spark);
    k.restore();
  }

  // Alle Aufsätze sitzen im lokalen Waffensystem. Ein Schritt der Schmiede
  // wechselt die Silhouette. Höhere Werte behalten den Meisteraufsatz.
  const element = ["#ffb326", "#ff6f1d", "#4cf8ff", "#ff6b25", "#63f6ff", "#8dff56", "#b7ff21", "#ffe169"];
  const brass = "#f7ad28",
    steel = "#94bad2",
    basalt = "#343047",
    light = "#fff8d9";
  function attachment(id, tier) {
    const master = tier === 2;
    const c = canvas(560, 320);
    c.translate(138, 160);
    c.lineJoin = "round";
    function p(path, color, w = 7) {
      const shape = new Path2D(path);
      c.fillStyle = color;
      c.fill(shape);
      if (w) {
        c.lineWidth = w;
        c.strokeStyle = ink;
        c.stroke(shape);
      }
    }
    function pair(draw) {
      draw();
      c.save();
      c.scale(1, -1);
      draw();
      c.restore();
    }
    const color = id === 1 && !master ? "#46e9ff" : element[id];
    let extension = 0;
    switch (id) {
      case 1:
        p(
          master
            ? "M72 -30L118 -62 137 -41 193 -55 179 -31 272 -48 259 -27 405 0 295 40 136 42 100 57 74 24Z"
            : "M79 -21L130 -41 297 -32 393 0 269 40 148 39 115 56 77 19Z",
          master ? "#cd4336" : "#2286c9",
        );
        p("M101 -9L145 -25 270 -23 373 0 200 23 115 13Z", color, 4);
        p("M136 -8L279 -13 348 0 168 5Z", light, 0);
        pair(() => p("M40 -10L70 -27 39 -102 76 -85 109 -26 144 -8 75 4Z", master ? brass : steel));
        p("M48 0L72 -25 104 0 72 26Z", color);
        extension = 356;
        break;
      case 2:
        pair(() => {
          p("M-91 -32L42 -32 46 -4 -93 -4Z", steel);
          p("M-12 -37H23L31 -2H-9Z", brass, 5);
          p("M-87 -26H-30L-30 -15H-86Z", color, 0);
        });
        if (master) {
          p("M-115 -53L-30 -60 -7 -35 57 -35 73 -21 73 23 38 43 -105 43 -120 9Z", basalt);
          p("M-106 -39L-40 -46 -13 -25 29 -23 28 11 -107 17Z", brass, 5);
          p("M-81 -27L-8 -19 -20 2 -94 4Z", color);
          p("M23 -38H48L74 -25V26L23 34Z", steel);
          p("M41 -24H69V14H40Z", ink, 0);
          p("M-91 22L-52 20 -41 61 -80 62Z", brass, 5);
          p("M-79 51L66 48 102 37 49 67 -81 69Z", light, 5);
        }
        extension = master ? 72 : 46;
        break;
      case 3:
        p("M-56 -47L7 -64H39L42 61H-2L-58 48Z", master ? "#811e36" : steel);
        p("M-44 -31H28V33H-44Z", basalt, 5);
        p("M-34 -21H28V20H-34Z", color, 4);
        p("M-27 -13H29L25 -4H-35Z", light, 0);
        p("M17 -66H49L60 -40V40L50 64H17Z", brass);
        p("M35 -52L58 -33V31L35 53Z", ink, 0);
        if (master)
          pair(() => {
            p("M-109 -40L-82 -86 -31 -58 -4 -95 36 -55 10 -30 -42 -26Z", "#df4332");
            p("M-86 -44L-80 -63 -21 -34 -8 -71 10 -46 -21 -27Z", "#ffe239", 0);
          });
        extension = 57;
        break;
      case 4:
        pair(() => {
          p("M-90 -17L-76 -70 -21 -68 54 -101 31 -56 -28 -38 -48 -11Z", master ? brass : steel);
          p("M-9 -58L32 -83 16 -61 -20 -49Z", color, 0);
          if (master) p("M-108 -38L-78 -114 -54 -76 24 -138 -5 -77 -77 -46Z", "#ab68ff");
        });
        p("M-57 0L-10 -38 73 0 -12 40Z", color);
        p("M-47 -4L-7 -26 55 0 -7 -6Z", light, 0);
        extension = 55;
        break;
      case 5:
        pair(() => {
          p("M-91 -5Q-11 -55 -78 -125L-26 -97Q9 -39 -37 -5Z", master ? "#c8383b" : brass);
          p("M-52 -91Q-25 -65 -56 -36L-42 -62Z", light, 0);
          if (master) p("M-53 -25L-8 -70 -25 -132 18 -86 43 -113 8 -35 -26 -7Z", brass);
        });
        p("M-117 -11H12V-27L65 0 15 26V11H-110Z", master ? "#ff7935" : steel);
        p("M-97 -5H24L46 0H-96Z", light, 0);
        extension = 58;
        break;
      case 6:
        p("M-85 -28L8 -19 44 -42 56 40 8 24 -86 32Z", brass);
        p("M-63 -16H44V15H-67Z", color, 4);
        for (let i = 0; i < tier; i++) {
          c.save();
          c.translate(-54 + i * 44, 0);
          p("M-17 10V-60L-7 -74H9L18 -64V10Z", color);
          p("M-9 -47H-1V-19H-9Z", light, 0);
          p("M-18 -69H17V-54H-17Z", steel, 5);
          c.restore();
        }
        if (master) {
          p("M6 -20L63 -72 84 -53 85 48 58 68 18 27Z", "#8255ad");
          p("M40 -29L58 -49 63 36 42 21Z", color, 0);
          p("M65 -51L85 -35V31L63 47Z", ink, 0);
        }
        extension = master ? 80 : 54;
        break;
      case 7:
        pair(() => p("M-86 -14L-56 -65 -7 -88 32 -77 -14 -55 -17 -28 6 -3Z", brass));
        if (master) {
          for (let i = 0; i < 8; i++) {
            c.rotate(TAU / 8);
            p("M24 -26L114 0 28 26Z", i % 2 ? brass : light);
          }
        }
        p("M-67 0L-29 -48 26 -41 60 0 24 48 -34 39Z", master ? "#ffa125" : brass);
        p("M-34 -11H-11V-35H9V-10H32V11H10V33H-10V11H-33Z", light, 3);
        extension = 42;
        break;
    }
    // Gebrochene Reflexe auf Metall und Kristall. Die Lichtkanten landen
    // einmalig zusammen mit der Kontur im Puffer der jeweiligen Waffe.
    c.globalCompositeOperation = "source-atop";
    const shine = c.createLinearGradient(-60, -65, -48, 66);
    shine.addColorStop(0, "#321e5266");
    shine.addColorStop(0.24, "#ffffff00");
    shine.addColorStop(0.3, "#fffadf75");
    shine.addColorStop(0.35, "#fffadf07");
    shine.addColorStop(0.59, "#fffadf00");
    shine.addColorStop(0.6, "#32074068");
    shine.addColorStop(0.83, "#55303a44");
    shine.addColorStop(0.84, "#fff5cd60");
    shine.addColorStop(1, "#330c3d55");
    c.fillStyle = shine;
    c.fillRect(-138, -160, 560, 320);
    return { bitmap: c.canvas, extension, color };
  }
  const upgrades = cast.map((_, id) => (id ? [null, attachment(id, 1), attachment(id, 2)] : []));
  const glint = new Path2D("M0 -16L5 -4 13 0 4 5 0 19 -4 5 -14 0 -5 -4Z");
  function mount(k, id, tier, t, kick) {
    if (!tier) return;
    const v = upgrades[id][tier];
    const size = id >= 5 ? 1.54 : 1;
    k.drawImage(v.bitmap, -138 * size, -160 * size, 560 * size, 320 * size);
    k.translate(v.extension * size, 0);
    k.save();
    k.scale(size, size);
    k.fillStyle = v.color;
    const count = tier === 2 ? 5 : 2;
    for (let i = 0; i < count; i++) {
      const drift = (t * 1.35 + i / count) % 1,
        a = i * 2.39 + t;
      k.save();
      k.translate(-drift * 88, Math.sin(a) * (20 + drift * 56));
      k.globalAlpha *= (1 - drift) * (0.78 + kick * 0.22);
      const s = 0.78 + Math.cos(a * 2) * 0.28 + kick * 0.7;
      k.scale(s, s);
      k.fill(glint);
      k.restore();
    }
    k.restore();
  }
  function weapon(k, u, id, g, sway, t) {
    const level = id && typeof fest !== "undefined" ? fest.forge?.[u.kind] || 0 : 0;
    const tier = Math.max(0, Math.min(2, level | 0));
    const [x, y] = g.pivot,
      [mx, my] = g.muzzle;
    const gun = id === 0 ? u.gun || 0 : 0;
    const dt = id === 0 ? Math.max(0.052, [0.106, 0.55, 0.66][gun] / (u.rate || 1)) : 0;
    const kick =
      id === 0
        ? Math.min(1, Math.max(0, 1 - (dt - (u.fire || 0)) / Math.min(dt, 0.13)))
        : Math.min(1, u.kick || 0);
    const angle = Math.max(-0.55, Math.min(1.37, u.angle || 0));
    const recoil = kick * kick;
    k.save();
    k.translate(x, y);
    let tilt = sway * 0.04;
    if (id === 1) {
      const strike = Math.sin(kick * Math.PI);
      const rx = 40 * strike,
        ry = -16 * sway - 20 * kick;
      k.save();
      k.lineCap = "round";
      k.beginPath();
      k.moveTo(-2, 8);
      k.lineTo(rx + 22, ry + 1);
      k.strokeStyle = ink;
      k.lineWidth = 57;
      k.stroke();
      k.strokeStyle = "#224086";
      k.lineWidth = 41;
      k.stroke();
      k.strokeStyle = "#447ed0";
      k.lineWidth = 12;
      k.stroke();
      k.restore();
      k.translate(rx, ry);
      k.translate(mx - x, my - y);
      k.save();
      k.rotate(-1.22 + 0.12 * sway + 1.54 * strike);
      k.drawImage(sheet, 1021, 675, 507, 196, -62, -98, 430, 168);
      if (tier) {
        k.save();
        mount(k, id, tier, t, kick);
        k.restore();
      }
      if (kick > 0.1 && kick < 0.85) {
        k.globalAlpha *= 0.72 * strike;
        k.fillStyle = tier === 2 ? "#ff8b38" : "#91fff7";
        k.fill(slash);
      }
      k.restore();
      k.translate(x - mx, y - my);
    } else {
      if (id === 0) tilt += u.reload > 0 ? 0.31 : -recoil * (gun ? 0.103 : 0.049);
      if (id === 2 || id === 5 || id === 6) tilt -= angle * 0.76 + 0.069 * recoil;
      if (id === 3) tilt -= 0.13 + 0.55 * angle + 0.13 * recoil;
      if (id === 4) tilt += 0.17 + 0.49 * Math.sin(Math.PI * kick) - 0.55 * angle;
      if (id === 7) tilt += 0.14 + 0.32 * Math.sin(Math.PI * kick) - 0.17 * angle;
      k.rotate(tilt);
      k.translate(-recoil * (id === 3 ? 26 : 14), 0);
    }
    k.translate(-x, -y);
    if (gun) {
      k.save();
      k.clip(holdingHands);
      k.drawImage(g.weapon, g.box[0], g.box[1]);
      k.restore();
    } else k.drawImage(g.weapon, g.box[0], g.box[1]);
    if (id === 0 && gun) {
      if (gun === 2) k.drawImage(guns, 284, 827, 964, 321, 287, 209, 409, 137);
      else k.drawImage(guns, 281, 452, 943, 269, 253, 237, 353, 103);
    }
    k.translate(mx + (id === 0 ? [0, 52, 136][gun] : 0), my);
    if (id === 4 || id === 7) {
      k.rotate(id === 4 ? -0.8 : -1.12);
      if (tier) mount(k, id, tier, t, kick);
      flash(k, element[id], (0.25 + 0.08 * Math.sin(6 * t) + kick) * (id === 7 ? 1.63 : 1));
    } else if (id !== 1) {
      if (tier) mount(k, id, tier, t, kick);
      if (kick > 0.57) flash(k, gun === 2 ? "#31fcff" : element[id], kick * (id === 3 || id >= 5 ? 1.55 : 1));
    }
    k.restore();
  }
  function draw(k, u, id, t) {
    const g = cast[id];
    const dir = u.dir || 1;
    const running = Math.min(1, Math.abs(u.vx || 0) * 0.5);
    const cycles = (((u.step || 0) * 100) / (stride * g.size)) * dir * Math.sign(u.vx || 1);
    const phase = cycles - Math.floor(cycles);
    const beat = TAU * (phase - support * 0.5);
    const sway = Math.sin(beat) * running;
    const breath = Math.sin(t * 3 + u.x * 0.24) * (1 - running);
    const hip = g.size * (104 - running * (5 + 4 * Math.cos(beat * 2)));
    k.save();
    k.translate(u.x, u.y || 0);
    k.scale(dir * 0.01, -0.01);
    k.fillStyle = "#160e2b78";
    k.beginPath();
    k.ellipse(0, 0, 70 * g.size, 10, 0, 0, TAU);
    k.fill();
    if (id === 0 && u.inv > 0.05 && Math.floor(t * 13) % 2 === 0) k.globalAlpha *= 0.6;
    leg(k, g, 1, hip, phase + 0.5, running);
    leg(k, g, 0, hip, phase, running);
    k.translate(0, -hip + breath * 1.6);
    const lean =
      id === 2 || id === 3 || id === 5 || id === 6 ? Math.max(-0.55, Math.min(1.37, u.angle || 0)) * 0.24 : 0;
    k.rotate(sway * 0.032 + (id === 1 ? 0.06 * (u.kick || 0) : 0) - (u.hit > 0 ? 0.11 : 0) - lean);
    k.scale(g.s, g.s);
    k.translate(-g.waist[0], -g.waist[1]);
    // Rumpf und Arm können gegeneinander schwenken. Die Schulter schließt die Naht.
    const [x, y] = g.pivot;
    k.fillStyle = ink;
    k.beginPath();
    k.ellipse(x - 5, y + 33, 42, 46, 0, 0, TAU);
    k.fill();
    k.drawImage(g.body[u.hit > 0 ? 1 : 0], g.box[0], g.box[1]);
    weapon(k, u, id, g, sway + breath * 0.36, t);
    k.restore();
  }
  function hero(k, p, t) {
    if (!loaded || !p.on || p.duck || p.roll > 0 || Math.abs(p.vx) < 0.35) return false;
    draw(k, p, 0, t);
    return true;
  }
  function ally(k, u, t) {
    if (!loaded || u.hp <= 0) return;
    draw(k, u, 1 + u.kind, t);
  }
  return { ready: () => built, hero, ally };
})();
