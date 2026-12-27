"use strict";
// Getrennte Kopien für die erste Ankunft und den letzten friedlichen Stand je Ort.
// Der Wechsel ersetzt den Zustand komplett, damit sich Rohstoffe nicht vervielfachen.
window.Reise = (() => {
  const key = "finsterfels.dorf.v2";
  const towns = ["Mühlheim", "Eisenfurt", "Falkenwacht"],
    regions = ["Sonnau", "Eisgrat", "Bernsteinküste"];
  const keeps = ["Uhrturm", "Feuerburg", "Sturmburg"];
  let record = { now: 0, nodes: [] },
    error = false,
    shattered = 0,
    approach = 0;
  const copy = (a) => JSON.parse(JSON.stringify(a));
  try {
    const data = JSON.parse(localStorage.getItem(key));
    if (
      data?.nodes?.length &&
      data.nodes[data.now]?.state?.p &&
      data.nodes.every((a, i) => a.arrival?.fest?.chapter === i && a.state?.fest?.towers?.length === 2)
    )
      record = data;
  } catch {
    error = true;
  }
  function title(n) {
    return towns[n % 3];
  }
  function region(n) {
    return regions[Math.floor(n / 3) % 3];
  }
  function unlock(n) {
    return n === 0
      ? "Balliste, Gatling und drei Truppentypen"
      : n === 1
        ? "Feuerburg, Mörser, Bombardier und Alchemistin"
        : n === 2
          ? "Sturmburg, Frostturm, Runenmagier und Ordensheiler"
          : "Schmiede bis Stufe " + (n + 3);
  }
  function menu() {
    const have = record.nodes.length > 0;
    $("newGame").hidden = !have;
    setText("goLabel", have ? "Weiterspielen" : "Burg verteidigen");
    if (have) $("go").title = title(record.now) + " · Welle " + (record.nodes[record.now].state.waves + 1);
  }
  function save() {
    if (mode !== "build" || fest.midwave) return;
    const i = fest.chapter;
    record.heroes = fest.heroes.slice();
    const state = copy({
      p,
      fest,
      waves,
      score,
      kills,
      challenge: cfg.challenge,
      trupp: trupp.filter((a) => a.hp > 0).map((a) => ({ ...a, target: null })),
    });
    record.now = i;
    if (!record.nodes[i]) record.nodes[i] = { arrival: state };
    record.nodes[i].state = state;
    try {
      localStorage.setItem(key, JSON.stringify(record));
      error = false;
    } catch {
      error = true;
    }
    menu();
  }
  function load(i = record.now, arrival = false) {
    if (!record.nodes[i]) return;
    const s = copy(record.nodes[i][arrival ? "arrival" : "state"]);
    p = s.p;
    fest = s.fest;
    fest.heroes = (record.heroes || fest.heroes).slice();
    waves = s.waves;
    score = s.score;
    kills = s.kills;
    cfg.challenge = s.challenge;
    trupp.length = 0;
    trupp.push(...s.trupp);
    foes.length = balls.length = beams.length = labels.length = picks.length = 0;
    left = total = combo = streak = delay = revival = flash = camShake = sparks.n = acc = 0;
    Reise.defeated = false;
    shattered = approach = 0;
    openYard(false, true);
    music.play().catch(() => {});
    last = performance.now();
  }
  function reset() {
    record = { now: 0, nodes: [] };
    Reise.defeated = false;
    shattered = 0;
    freshFort();
  }
  function triumph() {
    Reise.defeated = false;
    change("crossing");
    left = 0;
    foes.length = balls.length = beams.length = picks.length = labels.length = 0;
    revival = 0;
    p.hp = Math.max(1, p.hp);
    p.duck = false;
    p.dir = 1;
    p.roll = p.reload = p.fire = p.inv = p.vy = 0;
    flash = camShake = boost = 0;
    standort = null;
    approach = 0;
    shattered = 0;
    portalPulse = 1;
    retain(trupp, (u) => u.hp > 0);
    trupp.forEach((u) => {
      u.target = null;
      u.dir = 1;
      u.kick = u.angle = 0;
    });
    fx("horn", soft, 0.94);
    toast(Bosse.name(fest.chapter % 4) + " besiegt", 1.65);
  }
  function step(dt) {
    if (dt <= 0) return;
    t += dt;
    approach += dt;
    banner -= dt;
    camShake = Math.max(0, camShake - dt * 0.72);
    let before = p.x;
    p.x = Math.min(portalX, p.x + dt * 9.15);
    p.step += p.x - before;
    p.vx = (p.x - before) / dt;
    p.vy -= 24 * dt;
    p.y = Math.max(0, p.y + p.vy * dt);
    p.on = !p.y;
    trupp.forEach((u, i) => {
      const d = clamp(portalX - 2 - i * 1.35 - u.x, 0, dt * 8.6);
      u.x += d;
      u.vx = d / dt;
      u.step += d;
    });
    Helden.step(dt);
    cameraStep(dt);
    sparks.step(dt);
    portalPulse = 0.75 + 0.24 * Math.cos(t * 18);
    if (p.x >= portalX - 0.06 && approach > 0.65) {
      if (!shattered) {
        fx("nova", portalX);
        fx("gate", portalX);
        hitStop(0.29);
        for (let i = 0; i < 4; i++)
          sparks.burst(portalX, 1 + 1.68 * i, i % 2 ? colors.aqua : colors.purple, 48, 9, 0);
        toast("Tor gebrochen", 1.12);
      }
      shattered += dt;
      if (shattered >= 1.55) {
        const next = fest.chapter + 1;
        if (record.nodes[next]) {
          load(next);
          Bau.notice("Gesicherter Stand in " + title(next) + " wiederhergestellt");
          return;
        }
        fest.chapter = next;
        fest.level = 1;
        fest.castle = 0;
        fest.hp = fest.max = 280 + next * 55;
        fest.shield = 0;
        refit();
        fest.iron += 47;
        fest.steel += 2;
        score += waves * 75;
        p.hp = p.max;
        p.power *= 1.13;
        for (const a of [...trupp, ...fest.reserve]) if (a.hp > 0) a.hp = a.max;
        shattered = 0;
        syncBest();
        openYard(false);
        fx("loot", 0);
        Bau.notice(title(next) + " erreicht  ·  Neu verfügbar  ·  " + unlock(next), 5200);
      }
    }
  }
  return {
    save,
    load,
    menu,
    step,
    reset,
    triumph,
    title,
    region,
    unlock,
    keeps,
    defeated: false,
    get broken() {
      return shattered;
    },
    get nodes() {
      return record.nodes;
    },
    get error() {
      return error;
    },
  };
})();
