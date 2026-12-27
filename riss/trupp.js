"use strict";
// Name, Eisen, Stahl, Grund-LP, erstes Dorf, Beschreibung
const trupp = [];
const units = [
  ["Schildwache", 14, 0, 180, 0, "Bindet Bodengegner und blockt Geschosse"],
  ["Feldschütze", 0, 1, 96, 0, "Fernkampf, heilt und lädt nach"],
  ["Bombardier", 18, 1, 114, 1, "Granaten treffen ganze Gruppen"],
  ["Runenmagier", 10, 2, 106, 2, "Blitz springt von Feind zu Feind"],
  ["Jägerin", 19, 0, 94, 0, "Fernkampf mit Bonus gegen Flieger"],
  ["Alchemistin", 15, 1, 103, 1, "Vergiftet Gegner über mehrere Sekunden"],
  ["Ordensheiler", 16, 2, 108, 2, "Heilt die Heldin und verletzte Helfer"],
];
const unitSkills = [
  ["Blockt Geschosse", "Frost verlangsamt Feinde", "Brennender Rundschlag"],
  ["Munition und 14 LP", "Doppelschuss", "Dreiersalve und 22 LP"],
  ["Explosive Granate", "Größerer Explosionsradius", "Feuerregen im Zielgebiet"],
  ["Kette auf 2 Ziele", "Kette auf 3 Ziele", "5 Ziele und Lähmung"],
  ["+45 % gegen Flieger", "Zweiter Bolzen", "Durchschlag und Bossbonus"],
  ["Gift für 3 Sekunden", "Ätzendes Flächengift", "Seuche mit Verlangsamung"],
  ["Heilt ein Ziel", "Heilt alle im Umkreis", "Gruppenheilung mit Schutz"],
];
function skillText(k, level) {
  return unitSkills[k]?.[clamp(Math.floor(level), 0, 2)] ?? "";
}
function maxUnit(k) {
  return Math.round(units[k][3] * (1 + 0.12 * (fest.level - 1) + 0.22 * fest.forge[k]));
}
function refit() {
  for (const u of [...trupp, ...fest.reserve]) {
    if (u.hp <= 0) continue;
    const next = maxUnit(u.kind);
    u.hp = Math.max(1, Math.min(next, u.hp + next - u.max));
    u.max = next;
  }
}
function muster(k) {
  if (!units[k] || !fest.slots.includes(k)) return false;
  const [, a, b, , town] = units[k];
  return fest.chapter >= town && trupp.length < 4 && callTimer <= 0 && fest.iron >= a && fest.steel >= b;
}
let standort = null,
  aidTimer = 0,
  callTimer = 0,
  infoTime = 0;
const squadUI = document.createElement("aside");
squadUI.id = "squad";
squadUI.innerHTML = `
<div class="squadLine"><b id="company">Trupp · 0 / 4</b><button id="order" title="Position der Truppe halten oder vorrücken"><kbd>H</kbd> <span id="orders"></span></button></div>
<div class="squadCall">
<button id="sword"><span><kbd>T</kbd> <span id="squadName0"></span></span><strong id="squadCost0"></strong></button>
<button id="musket"><span><kbd>V</kbd> <span id="squadName1"></span></span><strong id="squadCost1"></strong></button>
</div><output id="squadInfo"></output>`;
$("world").append(squadUI);
$("sword").onclick = () => callUnit(fest.slots[0]);
$("musket").onclick = () => callUnit(fest.slots[1]);
$("order").onclick = rally;
function squadMessage(msg) {
  setText("squadInfo", msg);
  infoTime = performance.now() + 1650;
  return false;
}
function squadLabel() {
  for (let i = 0; i < 2; i++) {
    const k = fest.slots[i];
    const button = $(i ? "musket" : "sword");
    const tag = k + "-" + fest.forge[k];
    if (button.dataset.tier !== tag) {
      const [name, iron, steel, , , role] = units[k];
      setText("squadName" + i, name);
      setText(
        "squadCost" + i,
        steel && iron ? iron + " E · " + steel + " S" : iron ? iron + " Eisen" : steel + " Stahl",
      );
      button.title = role + " · " + skillText(k, fest.forge[k]);
      button.dataset.tier = tag;
    }
    button.classList.toggle("costly", !muster(k));
  }
  setText("company", "Trupp · " + trupp.length + " / 4");
  setText("orders", standort === null ? "Halten" : "Vorrücken");
  if (performance.now() > infoTime) setText("squadInfo", "");
}
function rally() {
  if (!["active", "build"].includes(mode)) return;
  standort =
    standort === null ? clamp(trupp.length ? Math.max(...trupp.map((u) => u.x)) - 0.6 : p.x, -9, 36) : null;
  for (let u of trupp) u.think = 0;
  fx("horn", soft, 0.48);
  squadMessage(standort === null ? "Trupp rückt vor" : "Stellung halten");
  squadLabel();
}
function callUnit(kind, paid = false) {
  if (!["active", "build"].includes(mode) || !units[kind]) return false;
  if (!fest.slots.includes(kind)) return squadMessage("Zuerst in der Kaserne wählen");
  const [name, iron, steel, , town] = units[kind];
  if (fest.chapter < town) return squadMessage("Noch nicht freigeschaltet");
  if (trupp.length >= 4) return squadMessage("Trupp vollständig");
  if (callTimer > 0) return squadMessage("Verstärkung in " + Math.ceil(callTimer) + " s");
  if (!paid) {
    if (!muster(kind)) return squadMessage("Benötigt " + iron + " Eisen · " + steel + " Stahl");
    fest.iron -= iron;
    fest.steel -= steel;
  }
  const hp = maxUnit(kind);
  const x = mode === "build" && !fest.midwave ? -9.9 + trupp.length * 1.22 : gateX + 1.55;
  trupp.push({
    x,
    y: 0,
    kind,
    step: 0,
    dir: 1,
    hp,
    max: hp,
    kick: 0,
    hit: 0,
    angle: 0,
    cd: 0.22,
    guard: 0,
    think: 0,
    retreat: 0,
    fallback: 0,
    vx: 0,
    order: "Sammeln",
    target: null,
    mend: 0,
    burst: 0,
  });
  if (mode === "active" || fest.midwave) callTimer = 2.5;
  fx("build", soft, 0.85);
  sparks.burst(x, 0.48, colors.aqua, 24);
  squadMessage(name + " rückt aus");
  if (!paid) {
    if (mode === "build") Bau.updated();
    refreshFort();
  }
  return true;
}
function switchSlot(i, k) {
  if (mode !== "build" || fest.midwave || ![0, 1].includes(i) || !units[k] || fest.chapter < units[k][4])
    return false;
  const slots = fest.slots;
  if (slots[i] === k) return true;
  if (slots[1 - i] === k) slots[1 - i] = slots[i];
  slots[i] = k;
  campTrupp(false);
  squadLabel();
  return true;
}
// Auch beim Laden älterer Spielstände haben alle Rekruten ihren letzten
// Lebensstand. Ein Klassenwechsel heilt nicht und erzeugt keine Kopien.
function campTrupp(heal = true) {
  standort = null;
  callTimer = aidTimer = infoTime = 0;
  fest.slots ??= [0, 1];
  fest.reserve ??= [];
  fest.forge = units.map((_, k) => fest.forge?.[k] ?? 0);
  const roster = [...trupp, ...fest.reserve];
  trupp.length = fest.reserve.length = 0;
  for (const s of roster) {
    if (s.hp <= 0 || !units[s.kind]) continue;
    s.target = null;
    s.cd =
      s.hit =
      s.kick =
      s.angle =
      s.guard =
      s.think =
      s.retreat =
      s.fallback =
      s.vx =
      s.mend =
      s.burst =
      s.delay =
        0;
    s.dir = 1;
    s.order = "Sammeln";
    s.hp = Math.min(s.max, s.hp + (heal ? 32 : 0));
    if (fest.slots.includes(s.kind) && trupp.length < 4) {
      s.x = -9.9 + trupp.length * 1.22;
      trupp.push(s);
    } else fest.reserve.push(s);
  }
  refit();
}
function hitUnit(s, n) {
  if (s.hp <= 0 || s.guard > 0) return;
  s.hp = Math.max(0, s.hp - Math.ceil(n * (1 + 0.042 * (waves - 1))));
  s.guard = 0.23;
  s.hit = 0.1;
  fx(s.kind ? "impact" : "shield", s.x, 0.68);
  sparks.burst(s.x, 1.1, s.kind ? colors.pink : colors.aqua, 7);
  if (!s.hp) {
    sparks.burst(s.x, 0.9, colors.aqua, 24);
    addText(s.x, 2.1, "Gefallen", "#ff926a");
  }
}
function blocker(e) {
  if (e.fly) return null;
  let unit = null,
    near = Infinity;
  for (let u of Helden.allies()) {
    let d = Math.abs(e.x - u.x);
    if (u.hp > 0 && d < (e.boss ? 1.84 : u.kind ? 0.89 : 1.38) && d < near) {
      unit = u;
      near = d;
    }
  }
  return unit;
}
function intercept(b) {
  if (b.age > 7 || b.y > 2.05 || b.y < 0) return false;
  for (let u of Helden.allies())
    if (u.hp > 0 && Math.abs(b.x - u.x) < (u.kind ? 0.34 : 0.53) + b.r) {
      hitUnit(u, u.kind ? 14 : 7);
      b.age = 10;
      return true;
    }
  return false;
}
// Entfernung, Marschtempo, Abklingzeit und Basisschaden jeder Waffe.
// Die Reichweite verwendet auch die Zielwahl in front.js.
const unitRange = [1.75, 10.6, 12.7, 9.6, 12.4, 8.2, 8.9];
const unitPace = [6.45, 5.9, 5.35, 6.1, 6.55, 5.78, 5.85];
const unitReload = [0.82, 0.62, 1.56, 1.06, 1.08, 1.44, 0.95];
const unitPower = [29, 26, 57, 38, 43, 23, 17];
function allyChill(e, duration, ratio) {
  e.chill = e.slow > 0 ? Math.min(e.chill, ratio) : ratio;
  e.slow = Math.max(e.slow, duration);
}
function allyBurn(e, n) {
  e.fireDmg = e.burn > 0 ? Math.max(n, e.fireDmg) : n;
  e.ember = e.burn > 0 ? e.ember : 0.4;
  e.burn = Math.max(e.burn, 1.65);
}
function allyPoison(e, n, tier) {
  e.venom = Math.max(e.venom || 0, n * 0.26);
  // Erneute Treffer frischen die Dauer auf, ohne den nächsten Tick zu verschieben.
  e.venomTime = e.venomTime || 0.5;
  e.venomTicks = 6;
  if (tier === 2) allyChill(e, 2.1, 0.54);
}
function venomStep(dt) {
  for (const e of foes) {
    if (!e.venomTicks || e.hp <= 0) continue;
    e.venomTime -= dt;
    if (e.venomTime > 0) continue;
    damage(e, e.venom);
    sparks.burst(e.x, e.y + 0.8, 0xb6ff45, 5, 2);
    if (--e.venomTicks) e.venomTime += 0.5;
    else e.venom = e.venomTime = 0;
  }
}
function allyHeal(u, tier) {
  if (u.mend > 0) return;
  const near = trupp.filter((a) => a.hp > 0 && a.hp < a.max && Math.abs(a.x - u.x) < 7);
  if (!revival && p.hp > 0 && p.hp < p.max && Math.abs(p.x - u.x) < 7) near.push(p);
  if (!near.length) return;
  if (!tier) {
    near.sort((a, b) => a.hp / a.max - b.hp / b.max);
    near.length = 1;
  }
  u.mend = tier === 2 ? 3.9 : 4.7;
  u.kick = 1;
  fx("loot", u.x, 0.54);
  for (const a of near) {
    const hp = Math.min(a.max - a.hp, 19 + 3 * fest.forge[6]);
    a.hp += hp;
    if (tier === 2) {
      if (a === p) p.inv = Math.max(p.inv, 0.55);
      else a.guard = Math.max(a.guard, 0.65);
    }
    blast(u.x, 1.65, a.x, a.y + 1.3, 0x85ffcf, 0.065);
    addText(a.x, a.y + 2.55, "+" + hp, "#9dffd6");
  }
}
// Angriffe lösen eigenständige Effekte aus. Nur Salven planen Folge-
// schüsse, die beim Verlust des Ziels ein neues Ziel anvisieren dürfen.
function allyAttack(u, enemy, tier) {
  const k = u.kind,
    vx = enemy.x - u.x,
    ty = enemy.y + enemy.h * 0.53;
  const n =
    unitPower[k] * (1 + 0.12 * (fest.level - 1) + 0.27 * fest.forge[k]) * Math.pow(1.13, fest.chapter);
  const x = u.x + u.dir * 1.1 * Math.cos(u.angle),
    y = 1.36 + 1.1 * Math.sin(u.angle);
  u.kick = 1;
  u.cd = unitReload[k];
  if (k === 0) {
    fx("impact", u.x, 0.74);
    sparks.burst(enemy.x, 1, tier === 1 ? 0x5bdeff : colors.gold, 10, 3);
    if (tier === 1) allyChill(enemy, 1.55, 0.38);
    if (tier === 2) {
      for (const f of foes) {
        if (f.hp <= 0 || f.entry > 0 || f.y > 2 || Math.abs(f.x - u.x) > 2.35) continue;
        allyBurn(f, n * 0.14);
        if (f !== enemy) damage(f, n * 0.68);
      }
      blast(u.x - 1.6, 1, u.x + 1.6, 1.22, 0xff6821, 0.13);
    }
  } else if (k === 1) {
    if (!u.burst) u.burst = tier + 1;
    u.cd = --u.burst > 0 ? 0.115 : unitReload[k];
    fx("rifle", u.x, 0.54);
    blast(x, y, enemy.x, ty, 0x6dffee, 0.062);
    damage(enemy, n * [1, 0.74, 0.68][tier]);
    return;
  } else if (k === 2) {
    fx("mortar", u.x, 0.68);
    let ax = u.x,
      ay = 1.42;
    for (let i = 1; i <= 9; i++) {
      const f = i / 9,
        tx = u.x + vx * f,
        ey = 1.42 + (ty - 1.42) * f + (7 + 3 * tier) * f * (1 - f);
      beams.push({ x: ax, y: ay, tx, ty: ey, c: 0xff9a22, r: 0.065, time: 0.2, max: 0.2 });
      ax = tx;
      ay = ey;
    }
    sparks.burst(enemy.x, ty, colors.gold, 23, 6);
    for (const f of foes) {
      if (f.hp <= 0 || f.entry > 0 || Math.hypot(f.x - enemy.x, f.y + f.h * 0.5 - ty) > (tier ? 3.7 : 2.7))
        continue;
      if (tier === 2) {
        blast(f.x + 0.35, f.y + 4.7, f.x, f.y + 0.66, 0xff8524);
        allyBurn(f, n * 0.14);
      }
      if (f !== enemy) damage(f, n * 0.72);
    }
  } else if (k === 3) {
    fx("frost", u.x, 0.66);
    let ax = u.x,
      ay = 1.65;
    const chain = [enemy];
    for (let i = 0; i < [2, 3, 5][tier]; i++) {
      const a = chain[i];
      if (!a) break;
      const tx = a.x,
        ey = a.y + a.h * 0.53,
        m = (ax + tx) * 0.5,
        h = (ay + ey) * 0.5 + 0.55;
      blast(ax, ay, m, h, 0xc17bff);
      blast(m, h, tx, ey, 0x72ffff);
      ax = tx;
      ay = ey;
      if (tier === 2) allyChill(a, 0.65, 0.14);
      if (i) damage(a, n * Math.pow(0.84, i));
      chain.push(
        foes.find((f) => f.hp > 0 && f.entry <= 0 && !chain.includes(f) && Math.abs(f.x - tx) < 4.4),
      );
    }
  } else if (k === 4) {
    fx("rifle", u.x, 0.43);
    const bolt = (f, ratio, offset = 0) => {
      const ex = f.x,
        ey = f.y + f.h * 0.53 + offset;
      blast(x, y + offset * 0.38, ex, ey, 0xffdb83, 0.042);
      const strong = f.fly || (tier === 2 && f.boss);
      damage(f, n * ratio * (strong ? 1.45 : 1), strong);
    };
    if (tier === 1) {
      const other = foes.find(
        (f) => f !== enemy && f.hp > 0 && f.entry <= 0 && Math.abs(f.x - u.x) < unitRange[k],
      );
      bolt(other || enemy, 0.65, 0.23);
    } else if (tier === 2) {
      // Je Richtung bis zu drei entlang der verlängerten Fluglinie.
      let left = 3;
      for (const f of foes) {
        if (f === enemy || f.hp <= 0 || f.entry > 0) continue;
        const d = (f.x - u.x) * u.dir;
        const yAt = 1.36 + ((ty - 1.36) * d) / Math.max(0.4, Math.abs(vx));
        if (d < 0 || d > unitRange[k] + 2.5 || yAt < f.y - 0.3 || yAt > f.y + f.h + 0.3) continue;
        bolt(f, 0.74);
        if (!--left) break;
      }
    }
    bolt(enemy, tier === 2 ? 1.35 : 1);
    return;
  } else if (k === 5) {
    fx("witch", u.x, 0.52);
    blast(x, y, enemy.x, ty, 0xbaff4d, 0.11);
    allyPoison(enemy, n, tier);
    if (tier) {
      for (const f of foes) {
        if (
          f === enemy ||
          f.hp <= 0 ||
          f.entry > 0 ||
          Math.hypot(f.x - enemy.x, f.y + f.h * 0.5 - ty) > (tier === 2 ? 3.65 : 2.25)
        )
          continue;
        allyPoison(f, n, tier);
        sparks.burst(f.x, f.y + 0.7, 0xbaff4d, 8, 3);
        damage(f, n * 0.38);
      }
    }
  } else {
    fx("frost", u.x, 0.36);
    blast(x, y, enemy.x, ty, 0xffef99);
  }
  damage(enemy, n);
}
function squadStep(dt) {
  retain(trupp, (u) => u.hp > 0);
  venomStep(dt);
  callTimer = Math.max(0, callTimer - dt);
  aidTimer = Math.max(0, aidTimer - dt);
  const mark = standort ?? 34.6;
  let guards = 0,
    shooters = 0;
  for (const u of trupp) {
    u.guard -= dt;
    u.cd -= dt;
    u.mend -= dt;
    u.hit = Math.max(0, u.hit - dt);
    u.kick = Math.max(0, u.kick - dt * 4.25);
    const gun = u.kind !== 0,
      tier = Math.min(2, fest.forge[u.kind]);
    const slot = clamp(mark + (gun ? -1.6 - 1.42 * shooters++ : 1.9 - 1.42 * guards++), -10.2, 36.7);
    const enemy = companion(u, slot, mark, dt);
    if (enemy) {
      const vx = enemy.x - u.x,
        ty = enemy.y + enemy.h * 0.53;
      u.dir = vx < 0 ? -1 : 1;
      u.angle = gun ? Math.atan2(ty - 1.36, Math.abs(vx)) : 0;
      if (u.cd <= 0) allyAttack(u, enemy, tier);
    } else u.angle = 0;
    if (u.kind === 6) allyHeal(u, tier);
    if (
      u.kind === 1 &&
      !revival &&
      aidTimer <= 0 &&
      Math.abs(p.x - u.x) < 4 &&
      (p.hp < p.max - 9 || p.ammo[p.gun] <= cap(p.gun) * 0.35)
    ) {
      const hp = Math.min(tier === 2 ? 22 : 14, p.max - p.hp);
      p.hp += hp;
      p.ammo[p.gun] = cap(p.gun);
      p.reload = 0;
      aidTimer = 13;
      fx("loot", p.x);
      addText(p.x, p.y + 2.25, hp ? "+" + hp + " LP · Munition" : "Munition", "#89ffda");
    }
  }
}
function drawSquad() {
  if (standort !== null && viewOf(standort)) {
    line(standort, 0, standort, 2.1, "#164134", 0.08);
    line(standort, 2, standort + 0.7, 2, "#5affdc", 0.31);
    glow(standort, 2, 0.95, 1.8, colors.aqua, 0.42);
  }
  for (const u of trupp) {
    if (u.hp <= 0 || !viewOf(u.x)) continue;
    Lauf.ally(ink, u, t);
    if (mode === "build" && u.hp >= u.max) continue;
    ink.fillStyle = "#151631";
    ink.fillRect(u.x - 0.54, 2.2, 1.08, 0.16);
    ink.fillStyle = u.kind ? "#79daff" : "#69fbbc";
    ink.fillRect(u.x - 0.5, 2.24, (1.0 * u.hp) / u.max, 0.08);
  }
}
