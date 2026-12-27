// Finsterfels · Ein Feldzug umfasst je 15 Wellen auf derselben Karte.
// Zeitangaben gelten relativ zur vorigen Einheit, auch am Hordenwechsel.
window.Horden = (() => {
  "use strict";

  // Typ, Anteil am Lebenspunktebudget, Grundtempo in Weltkoordinaten pro Sekunde.
  const roster = {
    k: ["goblin", 1, 3.14],
    w: ["wolf", 0.79, 4.52],
    f: ["bat", 0.73, 3.52],
    h: ["witch", 1.24, 2.94],
    g: ["golem", 2.42, 2.49],
    b: ["boss", 0, 2.72],
  };

  // Die Marschfolge bestimmt auch die Gewichte. Schwere Gegner laufen voraus,
  // schnelle Tiere holen sie auf dem Weg ein. Der König führt die zweite Horde.
  const orders = {
    vor: ["Vorhut", "kkkkk"],
    jagd: ["Jagdtrupp", "kkwkw"],
    rudel: ["Wolfsrudel", "wwkww"],
    schar: ["Flügelschar", "fkffk"],
    stoß: ["Stoßtrupp", "gkkkw"],
    flug: ["Sturzflug", "ffwfw"],
    mauer: ["Steinwall", "gkgkgk"],
    zirkel: ["Hexenzirkel", "hfhkhf"],
    pakt: ["Blutpakt", "ghkkhw"],
    treiben: ["Treibjagd", "kwfwwh"],
    keil: ["Sturmkeil", "gkwwgww"],
    sturm: ["Sturmflug", "ghffkf"],
    garde: ["Leibgarde", "gkfkhw"],
    krone: ["Glutkönig", "kkfwgkh"],
  };

  const fields = [
    [
      ["Am Mühlbach", "vor", "jagd"],
      ["Flügelschlag", "jagd", "schar"],
      ["Der Steinbruch", "stoß", "rudel"],
      ["Krähentanz", "schar", "stoß", "zirkel"],
      ["Die brennende Mühle", "jagd", "krone", "garde"],
      ["Über den Kornfeldern", "schar", "flug", "treiben"],
      ["Tritt aus Stein", "mauer", "jagd", "keil"],
      ["Die wilde Jagd", "treiben", "rudel", "flug"],
      ["Die schwarze Messe", "pakt", "zirkel", "sturm"],
      ["Zoll der Krone", "mauer", "krone", "treiben"],
      ["Bruch im Deich", "stoß", "keil", "mauer", "flug"],
      ["Die letzte Ernte", "zirkel", "jagd", "pakt", "rudel"],
      ["Hexenritt", "flug", "zirkel", "sturm", "treiben"],
      ["Sturm auf den Wall", "mauer", "sturm", "keil", "garde"],
      ["Fall der Sonne", "garde", "krone", "pakt", "keil"],
    ],
    [
      ["Der weiße Pass", "keil", "rudel", "sturm"],
      ["Heulen im Eis", "treiben", "rudel", "flug", "pakt"],
      ["Hangrutsch", "mauer", "keil", "sturm"],
      ["Gletscherhexen", "zirkel", "sturm", "flug", "treiben"],
      ["Feuer unter Eis", "keil", "krone", "garde", "rudel"],
      ["Die Bergwacht", "stoß", "garde", "mauer"],
      ["Frostspuren", "jagd", "treiben", "zirkel", "flug"],
      ["Der enge Grat", "mauer", "keil", "rudel", "pakt"],
      ["Im Schneesturm", "flug", "sturm", "schar", "zirkel"],
      ["Schwarzer Schnee", "sturm", "krone", "mauer", "pakt"],
      ["Eisbruch", "stoß", "mauer", "stoß", "keil"],
      ["Heulender Wind", "rudel", "flug", "treiben", "sturm"],
      ["Der alte Schwur", "pakt", "zirkel", "garde", "schar"],
      ["Die Lawine", "mauer", "sturm", "keil", "rudel"],
      ["Thron am Abgrund", "garde", "krone", "sturm", "keil"],
    ],
    [
      ["An der Steilküste", "sturm", "mauer", "flug"],
      ["Schwarm im Nebel", "schar", "zirkel", "treiben", "flug"],
      ["Klippenläufer", "jagd", "rudel", "keil"],
      ["Die Flut kehrt um", "stoß", "sturm", "pakt", "zirkel"],
      ["Der rote Hafen", "flug", "krone", "garde", "treiben"],
      ["Wellenbrecher", "mauer", "stoß", "garde", "rudel"],
      ["Ruf der Tiefe", "zirkel", "pakt", "schar", "sturm"],
      ["Vor den Klippen", "keil", "treiben", "mauer", "flug"],
      ["Sturmwarnung", "sturm", "schar", "zirkel", "flug"],
      ["Die Seeblockade", "garde", "krone", "mauer", "sturm"],
      ["Die letzte Fähre", "treiben", "jagd", "keil", "rudel"],
      ["Hexen über See", "zirkel", "sturm", "pakt", "flug"],
      ["Der Damm bricht", "stoß", "mauer", "treiben", "sturm"],
      ["Flut der Schatten", "schar", "zirkel", "keil", "garde"],
      ["Der gläserne Thron", "pakt", "krone", "sturm", "mauer"],
    ],
  ];

  // Die ersten 15 Wellen folgen der Ausbaukurve. Danach flacht der Anstieg ab.
  // Auch weit im Endlosspiel steigt der Druck über mehr LP statt immer mehr
  // gleichzeitiger Gegner. Ein Boss kostet einen Teil des Budgets seiner Welle.
  const strength = 1;
  function budget(n) {
    const start = Math.min(14, n),
      late = n - start;
    return 1310 + start * (422 + 75 * start) + late * (2700 + 56 * late);
  }

  function plan(wave) {
    const n = Math.max(0, Math.trunc(wave) - 1);
    const region = Math.floor(n / 15) % fields.length;
    const [name, ...order] = fields[region][n % 15];
    const boss = order.includes("krone");
    const base = budget(n);
    const peak = boss ? Math.min(base * 0.08, (budget(n + 1) - base) * 0.68) : 0;
    const hp = Math.round(strength * (base + peak));
    const king = boss ? Math.round(hp * 0.27) : 0;
    const speed = 1 + Math.min(0.39, n * 0.016);
    const eliteRate = n < 5 ? 0 : Math.min(0.32, 0.08 + 0.013 * (n - 5));
    const count = Math.round(Math.min(56, 13 + 2 * n) * (boss ? 0.86 : 1));
    const gap = Math.max(0.34, 0.58 - n * 0.013);
    let seed = Math.imul(n + 1, 2654435761) >>> 0;
    function roll() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    }

    // Erst bei der Rückkehr zur ersten Karte andere Kombinationen einmischen.
    if (n >= fields.length * 15) {
      const pool = ["keil", "flug", "pakt", "treiben", "sturm", "mauer", "zirkel"];
      const i = order.length - 1;
      const choices = pool.filter((key) => key !== order[i] && key !== order[i - 1]);
      order[i] = choices[Math.floor(roll() * choices.length)];
    }

    let assigned = 0,
      weight = 0;
    const packs = order.map((key, i) => {
      const [title, sequence] = orders[key];
      // Die letzte Horde erhält den Rest. Mit jeder Horde wächst der Anteil.
      const share = (i + 1) / order.length;
      const size = Math.round(count * share * (0.78 + 0.22 * share)) - assigned;
      assigned += size;
      const units = [];
      const lead = key === "krone" ? 1 : 0;
      for (let j = 0; j < size + lead; j++) {
        const code = j < lead ? "b" : sequence[(j - lead) % sequence.length];
        const [type, cost, pace] = roster[code];
        const elite = type !== "boss" && roll() < eliteRate;
        const points = cost * (elite ? 1.7 : 1) * (0.96 + roll() * 0.08);
        weight += points;
        const v = pace * speed * (elite ? 1.07 : 1) * (0.97 + roll() * 0.06);
        const delay = j === 0 ? (i === 0 ? 0.4 : 1.65 + gap) : gap * (0.9 + roll() * 0.2);
        units.push({ type, hp: points, v, delay, elite });
      }
      return { name: title, units };
    });

    let spent = 0,
      sum = 0;
    for (const pack of packs) {
      for (const unit of pack.units) {
        if (unit.type === "boss") unit.hp = king;
        else {
          sum += unit.hp;
          const target = Math.round((sum / weight) * (hp - king));
          unit.hp = target - spent;
          spent = target;
        }
      }
    }
    return { name, packs };
  }

  return { plan };
})();
