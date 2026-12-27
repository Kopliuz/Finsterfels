"use strict";
// Die Angriffsabsicht wird beim Ausholen festgelegt. Ausweichen danach
// ist wirksam. Ein Projektilfächer zählt als EIN Versuch, auch beim König.
const maxFehlversuche = 3;
function resolveAttack(e, success) {
  e.attempts++;
  if (success) e.hits++;
  else if (++e.missed >= maxFehlversuche) {
    e.advance = true;
    e.focus = false;
    e.state = "Durchbruch";
  }
  e.huntTime = 0;
}
function walkEnemy(e, to, dt, speed = 1) {
  const max = e.v * dt * speed * (e.slow > 0 ? e.chill : 1);
  const amount = clamp(to - e.x, -max, max);
  if (Math.abs(amount) > 0.001) e.dir = Math.sign(amount);
  e.step += Math.abs(amount);
  e.x = clamp(e.x + amount, -10.48, portalX);
}
function telegraph(e, who, ally = null) {
  e.action = who;
  e.siege = who === "Burg";
  e.blocked = ally;
  e.state = "Ausholen";
  e.wind = e.windMax = e.boss ? 0.74 : e.rock ? 0.56 : e.fly ? 0.51 : e.wolf ? 0.29 : 0.37;
  e.tx = ally ? ally.x : e.siege ? gateX : p.x;
  e.ty = ally ? 1.12 : e.siege ? 1.8 : p.y + (p.duck ? 0.7 : 1.55);
  e.dir = e.tx >= e.x ? 1 : -1;
  e.jumpY =
    !e.fly && !e.boss && !e.rock && who === "Heldin" && p.y > 1.45 ? Math.min(e.wolf ? 1.7 : 2.55, p.y) : 0;
  fx(e.type, e.x, e.boss ? 1 : 0.73);
}
function strike(e) {
  const ally = e.blocked;
  e.blocked = null;
  e.strike = 0.32;
  e.state = "Erholen";
  e.cool = e.boss ? 1.84 : e.fly ? 1.93 : e.wolf ? 0.68 : e.rock ? 1.12 : 0.84;
  if (e.siege) {
    strikeGate((e.boss ? 46 : e.rock ? 23 : e.witch ? 14 : e.wolf ? 9 : 11) * (e.elite ? 1.35 : 1));
    if (e.fly) blast(e.x, e.y + 1, gateX, 2.1, 0xc445ff, 0.12);
    return;
  }
  if (ally) {
    if (ally.hp > 0 && Math.abs(ally.x - e.x) < (e.boss ? 2.45 : 1.95)) {
      hitUnit(ally, e.boss ? 48 : e.rock ? 32 : e.wolf ? 16 : 21);
      if (e.boss) fx("impact", e.x);
    }
    return;
  }
  if (e.fly || e.boss) {
    const test = { hit: false };
    e.salvo = test;
    e.verdict = e.boss ? 1.71 : 1.52;
    const y = e.y + (e.boss ? 2 : 0.71);
    if (e.boss) {
      if (viewOf(e.x)) hitStop(0.13);
      sparks.burst(e.x, 0.25, colors.red, 45, 6);
      for (let d of [-1, 1]) orb(e, e.x, 0.32, d * 8.6, 0, 0.32, 1);
    }
    const a = Math.atan2(e.ty - y, e.tx - e.x),
      v = e.boss ? 7 : 8.6;
    const count = e.boss ? 2 : e.witch ? 1 : 0;
    for (let n = -count; n <= count; n++) {
      const angle = a + n * 0.22;
      orb(
        e,
        e.x,
        y,
        Math.cos(angle) * v,
        Math.sin(angle) * v,
        e.boss ? 0.28 : 0.22,
        e.boss ? 2 : e.witch ? 3 : 0,
      );
    }
    return;
  }
  const before = p.hp;
  const dx = (p.x - e.x) * e.dir;
  if (!revival && dx > -0.42 && dx < (e.rock ? 2.12 : 1.88) && p.y < e.y + 1.52 && p.y + 1.89 > e.y) {
    hurt((e.rock ? 24 : e.wolf ? 14 : 15) * (e.elite ? 1.28 : 1));
  }
  resolveAttack(e, p.hp < before);
}
function marchEnemy(e, dt) {
  if (e.salvo && (e.verdict -= dt) <= 0) {
    resolveAttack(e, e.salvo.hit);
    e.salvo = null;
  }
  if (e.fly) e.y += (e.alt + Math.sin(t * 2.7 + e.seed) * 0.45 - e.y) * dt * 3;
  else if (e.wind <= 0) e.y = Math.max(0, e.y - 11 * dt);
  if (e.wind > 0) {
    e.wind -= dt;
    if (e.jumpY > 0) e.y = e.jumpY * Math.sin((1 - Math.max(0, e.wind / e.windMax)) * Math.PI * 0.56);
    if (e.wind <= 0) strike(e);
    return;
  }
  if (e.strike > 0.16) return;
  const dist = Math.abs(e.x - p.x),
    ranged = e.fly || e.boss;
  const engage = e.boss ? 11 : e.witch ? 10 : e.fly ? 8 : e.wolf ? 6.6 : 5.4;
  const reach = e.boss ? 7.8 : e.witch ? 7.6 : e.fly ? 5.8 : e.rock ? 1.62 : 1.31;
  const side = e.x >= p.x ? 1 : -1;
  if (revival > 0) e.focus = false;
  else if (!e.advance && dist < engage) e.focus = true;

  // Die Nahkampflinie hält den Vormarsch auf. Fernkämpfer eröffnen
  // hinter ihr das Feuer. Auch ein Rückzug nach rechts ist verfolgbar.
  const guard = blocker(e);
  if (guard && (!e.focus || (guard.x - p.x) * side >= -0.1 || dist > reach)) {
    e.state = "Gefecht";
    e.dir = guard.x > e.x ? 1 : -1;
    if (e.cool <= 0) telegraph(e, "Trupp", guard);
    return;
  }
  if (e.focus) {
    e.state = "Verfolgen";
    e.dir = -side;
    if (dist <= reach + 0.12) {
      e.huntTime = 0;
      if (e.cool <= 0 && !e.salvo) {
        telegraph(e, "Heldin");
        return;
      }
      if (e.cool > 0.32 && dist < reach * 0.67) {
        // Etwas Platz zum Neuansetzen, ohne die Heldin zu durchqueren.
        walkEnemy(e, p.x + side * (ranged ? reach * 0.68 : reach * 0.81), dt, 0.5);
        e.dir = -side;
      }
    } else {
      const dash = e.huntTime > 0.6 ? 1.38 : 1.06;
      walkEnemy(e, p.x + side * reach * 0.86, dt, dash);
      // Ein entkommenes Ziel darf niemanden am Kartenende festhalten.
      if (dist > engage + 1 && (e.huntTime += dt) > 1.65) resolveAttack(e, false);
    }
    return;
  }
  const stop = sideRoad + (e.fly ? (e.witch ? 5.4 : 3.85) : e.boss ? 1.14 : 0.25);
  e.dir = -1;
  e.state = e.advance ? "Durchbruch" : "Marsch";
  if (e.x > stop + 0.045) walkEnemy(e, stop, dt, e.advance ? 1.12 : 1);
  else if (e.cool <= 0) telegraph(e, "Burg");
}

// Trupp-KI. Freier Vormarsch bis zur Front, optionaler Haltepunkt.
// Jede Einheit wählt ein eigenes Ziel und wechselt erst nach einer kurzen Bindung.
function think(u, slot, mark) {
  const ranged = u.kind !== 0,
    hold = standort !== null;
  let best = Infinity,
    enemy = null,
    danger = null,
    near = Infinity;
  for (const f of foes) {
    if (f.entry > 0 || f.hp <= 0) continue;
    const dist = Math.abs(f.x - u.x),
      home = Math.abs(f.x - mark);
    if (!f.fly && dist < near) {
      near = dist;
      danger = f;
    }
    if (f.fly && !ranged) continue;
    if (hold && home > (ranged ? 12 : 5.3) && dist > 3) continue;
    if (dist > (ranged ? 15.6 : 9.8)) continue;
    const priority =
      0.61 * dist +
      (hold ? 0.25 * home : 0) -
      (f.focus ? 1.5 : 0) -
      (f.x < mark - 1 ? 1.8 : 0) -
      (ranged && f.fly ? (u.kind === 4 ? 6.2 : 3.7) : 0) -
      (f === u.target ? 1.5 : 0) -
      (f.boss ? 0.8 : 0) +
      (trupp.some((a) => a !== u && a.target === f && a.kind === u.kind) ? 1.8 : 0);
    if (priority < best) {
      best = priority;
      enemy = f;
    }
  }
  u.target = enemy;
  u.think = 0.12 + (u.step % 1) * 0.07;
  let destination = slot,
    order = hold ? "Halten" : "Vormarsch";
  if (u.hp < u.max * 0.23 && danger && near < 3.6 && u.retreat <= 0) {
    u.fallback = 1.36;
    u.retreat = 6;
  }
  if (u.fallback > 0) {
    destination = u.x - 3.1;
    order = "Rückzug";
  } else if (!ranged && enemy) {
    // Wache stürmt vor und bindet im direkten Kontakt.
    const facing = enemy.x >= u.x ? 1 : -1;
    destination = enemy.x - facing * 1.04;
    order = "Abfangen";
  } else if (ranged && danger && near < 2.8) {
    // Abstand zum Nahkampf halten, hinter die nächste Deckung ausweichen.
    const away = danger.x < u.x ? 1 : -1;
    destination = u.x + away * 2.7;
    let cover = trupp.find(
      (a) => !a.kind && a.hp > 0 && Math.abs(a.x - u.x) < 5.4 && (a.x - danger.x) * away > 0,
    );
    if (cover) destination = cover.x + away * 1.85;
    order = "Deckung";
  } else if (ranged && enemy) {
    const dist = Math.abs(enemy.x - u.x);
    if (dist > unitRange[u.kind] - 0.86) {
      destination = enemy.x - Math.sign(enemy.x - u.x) * unitRange[u.kind] * 0.74;
      order = "Aufschließen";
    } else {
      destination = u.x;
      order = "Feuer";
    }
  }
  if (u.kind === 6 && u.mend <= 1.5 && u.fallback <= 0 && near > 3.1) {
    const patient = trupp.find(
      (a) =>
        a !== u && a.hp > 0 && a.hp < a.max * 0.8 && Math.abs(a.x - u.x) > 6.25 && Math.abs(a.x - u.x) < 13,
    );
    if (patient) {
      destination = patient.x + Math.sign(u.x - patient.x) * 4.6;
      order = "Versorgen";
    }
  }
  if (hold) destination = clamp(destination, slot - 2.25, slot + 2.25);
  u.goal = clamp(destination, -10.36, 37.2);
  u.order = order;
}
function companion(u, slot, mark, dt) {
  u.fallback -= dt;
  u.retreat -= dt;
  if ((u.think -= dt) <= 0 || u.target?.hp <= 0) think(u, slot, mark);
  const target = u.target;
  const gun = u.kind !== 0;
  let goal = u.goal;
  if (u.order === "Abfangen" && target?.hp > 0) {
    if (Math.abs(target.x - u.x) < 1.33) goal = u.x;
  }
  if (u.order === "Vormarsch") goal = slot;
  // Federnde Abstände verhindern, dass mehrere Helfer zu einer Figur verschmelzen.
  for (const ally of trupp) {
    if (ally === u || ally.hp <= 0) continue;
    const d = u.x - ally.x;
    if (Math.abs(d) < 1.32) goal += Math.sign(d || (gun ? -1 : 1)) * (1.32 - Math.abs(d)) * 0.82;
  }

  if (standort !== null) goal = clamp(goal, slot - 2.25, slot + 2.25);
  let delta = goal - u.x;
  const sprint = u.order === "Vormarsch" || u.order === "Versorgen" || u.order === "Aufschließen";
  const speed = sprint ? unitPace[u.kind] : gun ? 4.65 : 6.9;
  const wanted = Math.abs(delta) < 0.11 ? 0 : clamp(delta * 7, -speed, speed);
  u.vx += (wanted - u.vx) * Math.min(1, dt * 14);
  const x0 = u.x;
  u.x = clamp(u.x + u.vx * dt, -10.46, 37.8);
  u.step += Math.abs(u.x - x0);
  if (Math.abs(u.vx) > 0.35) u.dir = Math.sign(u.vx);
  if (target?.hp > 0 && Math.abs(target.x - u.x) < unitRange[u.kind]) return target;
  return null;
}
