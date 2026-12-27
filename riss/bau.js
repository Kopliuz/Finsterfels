"use strict";
const plans = [
  {
    name: "Balliste",
    cost: 18,
    range: 8,
    desc: "Schwere Bolzen",
    branches: ["Durchschlag", "Mehrfachschuss"],
  },
  { name: "Gatling", cost: 24, range: 7, desc: "Schnelles Dauerfeuer", branches: ["Schnellfeuer", "Flak"] },
  {
    name: "Mörser",
    cost: 30,
    range: 9,
    desc: "Flächenschaden am Boden",
    branches: ["Brandbomben", "Großkaliber"],
  },
  { name: "Frost", cost: 22, range: 6, desc: "Verlangsamt Feinde", branches: ["Eisstarre", "Kettenblitz"] },
];
window.Bau = (() => {
  const root = document.createElement("section");
  root.id = "bau";
  root.hidden = true;
  root.innerHTML = `<div id="places"></div><footer><button id="karte"></button><div class="village"><small id="district"></small><b id="town"></b></div><div class="walk"><span id="directions"></span><small id="status"></small></div><button id="rosterPick" title="Kaserne öffnen und die beiden Klassen wählen"></button><button id="launch">Welle starten »</button></footer>
<div id="shade" hidden><div id="shop" role="dialog" aria-modal="true" aria-labelledby="shopTitle"></div></div><output id="message" hidden></output>`;
  $("world").append(root);
  const stages = [
    "Weiler",
    "Bauerndorf",
    "Marktflecken",
    "Bürgerstadt",
    "Wehrdorf",
    "Wehrstadt",
    "Burg",
    "Zitadelle",
  ];
  let slot = 0;
  const arms = [
    ["Wachschwert", "Frostklinge", "Sonnenbrand"],
    ["Karabiner", "Doppellauf", "Sturmgewehr"],
    ["Granatwerfer", "Mörser", "Höllenrohr"],
    ["Blitzstab", "Donnergabel", "Sturmkrone"],
    ["Armbrust", "Doppelbogen", "Drachenjäger"],
    ["Giftwerfer", "Säurespritze", "Seuchenkanone"],
    ["Lichtstab", "Sonnenkelch", "Morgenstern"],
  ];
  const sites = [
    ["Dorf", -11.9, 6.6, "M2 3h4v3h3V3h5v3h3V3h4v7l-2 2 1 10h-6v-5a2.5 2.5 0 0 0-5 0v5H3l1-10-2-2Z"],
    ["Westturm", -7.45, 5.9, "M2 10h4V4h3v3h6V4h3v6h4v3H2zM6 14h12l2 8H4z"],
    ["Schmiede", -3.4, 4.7, "M1 7h8V4h14v5l-5 2-2 4H9l-2-4Q2 11 1 7M9 16h7l4 4v1H5v-1z"],
    ["Kaserne", 0.5, 4.7, "M12 2l9 3v6q0 7-9 12Q3 18 3 11V5Zm0 4v12q6-4 6-8V7Z"],
    ["Ostturm", 5.1, 5.9, "M2 10h4V4h3v3h6V4h3v6h4v3H2zM6 14h12l2 8H4z"],
    ["Heldenrat", 9.3, 4.9, "M2 5l5 5 5-8 5 8 5-5-3 13H5zm3 14h14v3H5z"],
  ];
  const icon = (i) => '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="' + sites[i][3] + '"/></svg>';
  let target = -1,
    shop = -1,
    near = -1,
    inspect = 0,
    timer,
    preview = 0,
    offers = [];
  const places = $("places"),
    shade = $("shade"),
    box = $("shop");
  function notice(str, ms = 2100) {
    clearTimeout(timer);
    $("message").hidden = !str;
    setText("message", str);
    timer = setTimeout(() => ($("message").hidden = true), ms);
  }
  function resize() {
    [...places.children].forEach((el, i) => {
      const [, x, raw] = sites[i],
        h = i === 0 && fest.level <= 4 ? 4.95 : raw;
      el.style.left = ((x + 14) / 28) * 100 + "%";
      const bottom = Math.min(60, ((base + h) / H) * 100);
      el.style.bottom = bottom + "%";
      el.style.setProperty("--reach", Math.max(1, bottom - (100 * base) / H) + "vh");
    });
  }
  function refresh() {
    const i = fest.chapter;
    const troop = trupp.length + " / 4";
    $("rosterPick").innerHTML = fest.slots
      .map(
        (k, j) =>
          "<span><b>" + (j ? "V" : "T") + "</b> " + units[k][0] + " <i>R" + fest.forge[k] + "</i></span>",
      )
      .join("");
    $("rosterPick").title = fest.midwave
      ? "Kaserne öffnen und Verstärkung holen"
      : "Kaserne öffnen und die beiden Klassen wählen";
    setText(
      "district",
      fest.midwave
        ? "Baupause"
        : "Dorf " + keyNo(i + 1) + "  /  " + stages[fest.level - 1] + " " + fest.level + "/8",
    );
    setText("town", Reise.title(i));
    $("karte").disabled = false;
    $("karte").innerHTML = fest.midwave
      ? "B · Zurück"
      : '<svg viewBox="0 0 24 24"><path d="M1 5l7-3v17l-7 3zm9-3 5 3v17l-5-3zm7 3 6-3v17l-6 3z"/></svg> K · Karte';
    setText("launch", fest.midwave ? "Fortsetzen  »" : "Welle " + keyNo(waves + 1) + " starten  »");
    setText(
      "status",
      Reise.error
        ? "Speichern blockiert · Nur diese Sitzung"
        : fest.midwave
          ? "Schmiede und Karte öffnen nach der Welle"
          : "Trupp " + troop + "   ·   " + Bosse.name(i % 4) + " in Welle " + (i + 1) * 5,
    );
    places.innerHTML = sites
      .map(([name], j) => {
        const a = fest.towers[j === 1 ? 0 : 1];
        const text = j === 1 || j === 4 ? (a ? plans[a.type].name + " " + a.level : name) : name;
        return (
          '<button data-site="' +
          j +
          '" ' +
          (fest.midwave && (j === 2 || j === 5) ? "disabled" : "") +
          ">" +
          icon(j) +
          text +
          "</button>"
        );
      })
      .join("");
    resize();
    near = -1;
    hint();
  }
  function hint() {
    let d = 1.69,
      at = -1;
    for (let j = 0; j < sites.length; j++) {
      const gap = Math.abs(p.x - sites[j][1]);
      if (gap < d) {
        d = gap;
        at = j;
      }
    }
    near = at;
    for (let i = 0; i < sites.length; i++)
      places.children[i]?.classList.toggle("closeBy", !fest.midwave && i === (target >= 0 ? target : near));
    setText(
      "directions",
      fest.midwave
        ? "Gebäude zum Ausbauen wählen"
        : target >= 0
          ? "Auf dem Weg zur Station · " + sites[target][0]
          : near >= 0
            ? "E · " + sites[near][0] + " öffnen     /     A D · Laufen"
            : "A D · Laufen     /     Gebäude anklicken",
    );
  }
  function leave() {
    shade.hidden = true;
    shop = -1;
    target = -1;
    preview = 0;
    fest.selected = -1;
    box.innerHTML = "";
    offers = [];
    clearKeys();
  }
  function open() {
    root.hidden = false;
    leave();
    refresh();
  }
  function close() {
    root.hidden = true;
    notice("");
  }
  function tick(dt) {
    if (shop !== -1) {
      p.vx = 0;
      return;
    }
    let axis = +held("KeyD", "ArrowRight") - held("KeyA", "ArrowLeft");
    if (axis) target = -1;
    const dest = target < 0 ? p.x : clamp(sites[target][1], -10.51, 10.8);
    if (target >= 0) axis = Math.sign(dest - p.x);
    if (tap("Space", "KeyW", "ArrowUp") && p.jumps < 2) {
      p.jumps++;
      p.vy = 11.6;
      p.on = false;
      fx("jump", p.x, 0.58);
    }
    const prev = p.x;
    p.x = clamp(
      prev + axis * (target < 0 ? 7.45 * dt : Math.min(9 * dt, Math.abs(dest - prev))),
      -10.51,
      10.8,
    );
    p.step += Math.abs(p.x - prev);
    p.vx = dt ? (p.x - prev) / dt : 0;
    if (axis) p.dir = axis;
    p.vy -= 24 * dt;
    p.y = Math.max(0, p.y + p.vy * dt);
    p.on = !p.y;
    if (p.on) p.jumps = p.vy = 0;
    pressed = {};
    hint();
    if (target >= 0 && Math.abs(dest - p.x) < 0.05 && p.on) enter(target);
  }
  function pick(j) {
    if (j < 0 || j >= sites.length || mode !== "build" || (fest.midwave && (j === 2 || j === 5))) return;
    leave();
    if (fest.midwave) enter(j);
    else target = j;
  }
  function enter(j) {
    clearKeys();
    target = -1;
    shop = j;
    shade.hidden = false;
    if (!fest.midwave) p.vx = 0;
    fest.selected = j === 1 ? 0 : j === 4 ? 1 : -1;
    hint();
    if (j === 6) inspect = fest.chapter;
    paint();
  }
  function updated() {
    Reise.save();
    refreshFort();
    refresh();
    if (shop >= 0) paint();
  }
  function offer(title, desc, price, fn, tag = "", action = "", v = 0) {
    const [a = 0, b = 0] = price;
    const poor = fest.iron < a || fest.steel < b;
    const cost = [a ? a + " Eisen" : "", b ? b + " Stahl" : ""].filter(Boolean).join(" · ");
    const id = offers.push({ a, b, fn }) - 1;
    const flag =
      tag ||
      (poor
        ? "Fehlt " +
          [fest.iron < a ? a - fest.iron + " Eisen" : "", fest.steel < b ? b - fest.steel + " Stahl" : ""]
            .filter(Boolean)
            .join(" · ")
        : cost || "Kostenlos");
    return (
      '<button class="offer ' +
      (tag === "Aktiv" ? "on" : "") +
      '" data-order="' +
      id +
      '" data-action="' +
      action +
      '" data-v="' +
      v +
      '" ' +
      (!fn || poor ? "disabled" : "") +
      "><b>" +
      title +
      "</b><span>" +
      desc +
      "</span><strong>" +
      (poor && !tag ? cost + "  ·  " : "") +
      flag +
      "</strong></button>"
    );
  }
  function buy(id) {
    const o = offers[id];
    if (mode !== "build" || shop < 0 || !o?.fn || fest.iron < o.a || fest.steel < o.b) return;
    if (shop === 3) {
      const card = box.querySelector('[data-order="' + id + '"]');
      if (card?.dataset.action === "hire" && !muster(+card.dataset.v)) return;
    }
    fest.iron -= o.a;
    fest.steel -= o.b;
    o.fn();
    fx("build", soft, 0.68);
    updated();
  }
  function paint() {
    offers = [];
    const level = fest.level;
    let cards = "",
      title = sites[shop]?.[0],
      sub = "",
      n = fest.chapter;
    if (shop === 6) return map();
    let extra = "";
    const locked = (k) => (k > n ? "Ab " + Reise.title(k) : "");
    if (shop === 0) {
      title = (level >= 5 ? Reise.keeps[fest.castle] : stages[level - 1]) + " · Stufe " + level + " / 8";
      sub =
        level < 5
          ? "Mit Stufe 5 erhält der Ort einen eigenen Burgfried."
          : "Burgform wechseln oder Dorf befestigen";
      const repair = Math.min(100, fest.max - fest.hp);
      cards += offer(
        level < 8 ? stages[level] + " errichten" : "Zitadelle",
        "+95 Burg-LP und stärkere Truppen",
        [[0], [16], [20], [25, 1], [32, 1], [38, 1], [44, 2], [52, 2]][level] || [],
        level < 8
          ? () => {
              fest.level++;
              fest.hp += 95;
              fest.max += 95;
              refit();
              if (!fest.midwave) Helden.camp();
            }
          : null,
        level === 8 ? "Maximum" : "",
        "fortify",
      );
      cards += offer(
        "Reparieren",
        repair ? "+" + repair + " Lebenspunkte" : "Mauern intakt",
        [Math.ceil(repair / 5)],
        repair ? () => (fest.hp += repair) : null,
        repair ? "" : "Vollständig",
        "repair",
      );
      cards += offer(
        "Trupp versorgen",
        "Alle Helfer vollständig heilen",
        [12],
        trupp.some((u) => u.hp < u.max) ? () => trupp.forEach((u) => (u.hp = u.max)) : null,
        trupp.some((u) => u.hp < u.max) ? "" : "Kein Bedarf",
        "heal",
      );
      Reise.keeps.forEach(
        (name, k) =>
          (cards += offer(
            name,
            [
              "+" + 15 * level + " Schild pro Welle",
              "Feuerschaden im Umkreis",
              "Mehr Reichweite und Verlangsamung",
            ][k],
            k === fest.castle ? [] : [10],
            level >= 5 && k !== fest.castle && k <= n ? () => (fest.castle = k) : null,
            locked(k) || (level < 5 ? "Ab Dorfstufe 5" : "") || (k === fest.castle ? "Aktiv" : ""),
            "castle",
            k,
          )),
      );
    } else if (shop === 5) {
      sub = "Einmal pro Feldzug · Gefallene Helden kehren in der nächsten Welle zurück";
      ["König Arthur", "Merlin"].forEach((name, j) => {
        const active = fest.heroes[j],
          delay = j > n;
        cards += offer(
          name,
          j
            ? "Arkangeschosse und ein Regen aus fünf Kometen"
            : "Excalibur und Königsschlag gegen alle nahen Gegner",
          active ? [] : j ? [72, 4] : [54, 2],
          active || delay
            ? null
            : () => {
                fest.heroes[j] = true;
                Helden.camp();
              },
          active ? "Im Gefolge" : delay ? "Ab Eisenfurt" : "",
          "hero",
          j,
        );
      });
    } else if (shop === 2 || shop === 3) {
      const forge = shop === 2;
      sub = forge
        ? "Alle Ränge geben +27 % Grundschaden und +22 % Basis-LP. Zwei Waffenwechsel je Klasse."
        : "Trupp " +
          trupp.length +
          " / 4   ·   Reserve " +
          fest.reserve.length +
          "   ·   " +
          (fest.midwave ? "Auswahl nach der Welle" : "Platz wählen, dann Klasse zuweisen");
      if (!forge) {
        extra =
          '<div class="slots">' +
          fest.slots
            .map(
              (k, j) =>
                '<button data-slot="' +
                j +
                '" class="' +
                (slot === j ? "sel" : "") +
                '" ' +
                (fest.midwave ? "disabled" : "") +
                ">" +
                (j ? "V" : "T") +
                " · " +
                units[k][0] +
                "<small>" +
                arms[k][Math.min(2, fest.forge[k])] +
                "</small></button>",
            )
            .join("") +
          "</div>";
      }
      units.forEach(([name, a, b, hp, k, desc], i) => {
        const l = fest.forge[i],
          lock = locked(k);
        if (forge) {
          const max = l >= n + 3,
            current = arms[i][Math.min(2, l)],
            next = arms[i][Math.min(2, l + 1)];
          cards += offer(
            name + " · Rang " + l,
            current + " → " + (l < 2 ? next : "Rang " + (l + 1)) + "<br>" + skillText(i, l + 1),
            [18 + l * 10, 1 + Math.floor(l / 2)],
            !lock && !max
              ? () => {
                  fest.forge[i]++;
                  refit();
                }
              : null,
            lock || (max ? "Nächste Stufe im Folgedorf" : ""),
            "forge",
            i,
          );
        } else {
          const current = fest.slots.indexOf(i);
          if (current >= 0) {
            const tag = trupp.length >= 4 ? "Trupp voll" : callTimer > 0 ? "Ruf lädt" : "";
            cards += offer(
              (current ? "V" : "T") + " · " + name,
              desc + " · " + maxUnit(i) + " LP",
              [a, b],
              !tag ? () => callUnit(i, true) : null,
              tag,
              "hire",
              i,
            );
          } else
            cards += offer(
              name,
              desc,
              [],
              lock || fest.midwave
                ? null
                : () => {
                    switchSlot(slot, i);
                    slot = 1 - slot;
                  },
              lock || (fest.midwave ? "Gesperrt" : "Auf " + (slot ? "V" : "T") + " legen"),
              "slot",
              i,
            );
        }
      });
    } else {
      const i = fest.selected,
        a = fest.towers[i];
      if (!a) {
        sub = "Wähle ein Geschütz für die Wehrplattform";
        plans.forEach(({ name, desc, range, cost }, j) => {
          const tag = locked(Math.max(0, j - 1));
          cards += offer(
            name,
            desc + " · Reichweite " + range,
            [cost],
            tag
              ? null
              : () => {
                  fest.towers[i] = {
                    type: j,
                    level: 1,
                    paid: cost,
                    attack: 0,
                    defense: 0,
                    form: 0,
                    angle: 0,
                    face: 1,
                    kick: 0,
                    cd: 0.22,
                  };
                },
            tag,
            "build",
            j,
          );
        });
      } else {
        const plan = plans[a.type],
          l = a.level,
          up = [[0], [14], [22, 1], [32, 1], [44, 2]][l] || [];
        title = plan.name + " · Stufe " + l;
        sub =
          sites[shop][0] +
          "   /   Reichweite " +
          rangeOf(a).toLocaleString("de-DE") +
          "   /   Je ein Modul für Angriff und Abwehr";
        cards += offer(
          "Ausbau",
          l < 5 ? "Mehr Schaden, +0,4 Reichweite" : "Höchste Stufe erreicht",
          up,
          l < 5
            ? () => {
                a.paid += up[0];
                a.level++;
              }
            : null,
          l === 5 ? "Maximum" : "",
          "upgrade",
        );
        plan.branches.forEach((name, j) => {
          const info = [
            ["Durchbohrt eine Reihe", "Trifft drei Gegner"],
            ["+60 % Feuerrate", "Priorisiert Flieger"],
            ["Brennende Splitter", "Größerer Radius"],
            ["Starke Verlangsamung", "Springt auf zwei Ziele"],
          ];
          cards += offer(
            name,
            info[a.type][j],
            a.form ? [8] : [],
            l >= 3 && a.form !== j + 1 ? () => (a.form = j + 1) : null,
            l < 3 ? "Ab Stufe 3" : a.form === j + 1 ? "Aktiv" : "",
            "form",
            j + 1,
          );
        });
        [
          ["attack", "Sprengkern", "+30 % Schaden"],
          ["attack", "Turbine", "+25 % Feuerrate"],
          ["defense", "Schutzrune", "+40 Schild pro Welle"],
          ["defense", "Werkstatt", "+2 Burg-LP alle 5 s"],
        ].forEach(([key, name, desc], j) => {
          const v = (j % 2) + 1,
            active = a[key] === v;
          cards += offer(
            name,
            (j < 2 ? "Angriff · " : "Abwehr · ") + desc,
            active ? [] : [a[key] ? 8 : 14],
            active ? null : () => (a[key] = v),
            active ? "Aktiv" : "",
            key,
            v,
          );
        });
        const back = Math.floor(a.paid * 0.65);
        cards += offer(
          "Geschütz abbauen",
          "Aufsätze gehen verloren",
          [],
          () => {
            fest.towers[i] = null;
            fest.iron += back;
          },
          "+" + back + " Eisen",
          "sell",
        );
      }
    }
    box.innerHTML =
      "<header>" +
      icon(shop) +
      '<div><h2 id="shopTitle">' +
      title +
      "</h2><span>" +
      sub +
      "</span></div><button data-back>Esc ×</button></header>" +
      extra +
      '<div class="offers ' +
      (cards.split("data-order").length === 7 ? "six" : "") +
      '">' +
      cards +
      "</div>";
  }

  function map() {
    const nodes = Reise.nodes,
      max = nodes.length;
    const pick = nodes[inspect].state;
    const file = ["sonnau", "eisgrat", "bernstein"][Math.floor(inspect / 3) % 3];
    let road = "";
    for (let n = 0; n <= max; n++) {
      road +=
        '<button data-stop="' +
        n +
        '" ' +
        (n === max ? "disabled" : "") +
        ' class="' +
        (inspect === n ? "chosen" : "") +
        '"><em>' +
        keyNo(n + 1) +
        "</em><b>" +
        Reise.title(n) +
        "</b><small>" +
        (n === max ? "Tor geschlossen" : n === fest.chapter ? "Hier bist du" : Reise.region(n)) +
        "</small></button>";
    }
    box.innerHTML =
      "<header>" +
      icon(0) +
      '<div><h2 id="shopTitle">Landkarte</h2><span>Die Reise lädt den letzten Dorfstand. Spätere Orte bleiben erhalten.</span></div><button data-back>Esc ×</button></header>' +
      '<div class="road" style="background-image:linear-gradient(#180e2a39,#1206228a),url(riss/welten/' +
      file +
      '.png)"><div>' +
      road +
      "</div></div>" +
      '<div class="snapshot"><div><b>' +
      Reise.region(inspect) +
      " · " +
      Reise.title(inspect) +
      " · Welle " +
      (pick.waves + 1) +
      "</b><span>" +
      stages[pick.fest.level - 1] +
      " · " +
      pick.fest.iron +
      " Eisen · " +
      pick.fest.steel +
      " Stahl</span><span>" +
      Reise.unlock(inspect) +
      "</span></div><button data-return>" +
      (inspect === fest.chapter ? "Zurück ins Dorf" : "Dorthin reisen »") +
      "</button></div>";
    const roadBox = box.querySelector(".road");
    const node = roadBox.querySelector(".chosen");
    roadBox.scrollLeft = node.offsetLeft + (node.offsetWidth - roadBox.clientWidth) / 2;
  }
  places.onclick = (e) => {
    const b = e.target.closest("[data-site]");
    if (b) pick(+b.dataset.site);
  };
  $("karte").onclick = () => {
    if (fest.midwave) launchWave();
    else enter(6);
  };
  $("rosterPick").onclick = () => pick(3);
  $("launch").onclick = () => launchWave();
  shade.onclick = (e) => {
    if (e.target === shade || e.target.closest("[data-back]")) {
      leave();
      return;
    }
    const b = e.target.closest("button");
    if (!b || b.disabled) return;
    const d = b.dataset;
    if (d.slot != null && !fest.midwave) {
      slot = +d.slot;
      paint();
    }
    if (d.order != null) buy(+d.order);
    if (d.stop != null) {
      inspect = +d.stop;
      paint();
    }
    if (d.return != null) {
      if (inspect === fest.chapter) leave();
      else Reise.load(inspect);
    }
  };
  function key(c) {
    if (c === "KeyK" && !fest.midwave) {
      if (shop === 6) leave();
      else enter(6);
      return true;
    }
    if (shop !== -1) {
      if (c === "Escape" || c === "KeyE") leave();
      return c !== "KeyP";
    }
    if (c === "Escape" && target >= 0) {
      target = -1;
      return true;
    }
    if (c === "Enter" || (c === "KeyB" && fest.midwave)) {
      launchWave();
      return true;
    }
    if (c === "KeyE" && near >= 0) {
      pick(near);
      return true;
    }
    if (/^Digit[1-6]$/.test(c)) {
      pick(+c.at(-1) - 1);
      return true;
    }
    return false;
  }
  return {
    stages,
    open,
    close,
    resize,
    key,
    tick,
    updated,
    pick,
    notice,
    get busy() {
      return shop >= 0;
    },
    get previewRange() {
      return preview;
    },
  };
})();
