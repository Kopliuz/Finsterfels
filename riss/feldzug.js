"use strict";
// Die Wartezeit vor jeder Horde gehört zum ersten Gegner des Trupps.
const challengeNames = ["Normal", "Veteran", "Albtraum"];
const challengeOptions = challengeNames
  .map((name, i) => '<option value="' + i + '">' + name + "</option>")
  .join("");
const difficultyControl = document.createElement("label");
difficultyControl.id = "challenge";
difficultyControl.innerHTML = 'Schwierigkeit <select id="risk">' + challengeOptions + "</select>";
$("world").append(difficultyControl);
$("risk").onchange = () => {
  if (waves !== 0 || mode !== "build") return;
  cfg.challenge = Number($("risk").value);
  persist();
  prepareMarch(1);
  Reise.save();
  refreshFort();
};
let march,
  queue = [],
  packIndex = 0,
  portalPulse = 0,
  savedCamera = 0,
  headingTime = 0;
function prepareMarch(number) {
  march = Horden.plan(number);
  const ch = Math.floor((number - 1) / 5);
  const packs = march.packs;
  const idx = packs.findIndex((a) => a.units.some((u) => u.type === "boss"));
  if (idx >= 0) {
    const royal = packs.splice(idx, 1)[0];
    const boss = royal.units.find((u) => u.type === "boss");
    boss.bossId = ch % 4;
    boss.hp = 2600 * Math.pow(1.68, ch);
    royal.name = Bosse.name(boss.bossId);
    packs.push(royal);
  }
  let ordinal = 0;
  for (const a of packs)
    for (const u of a.units) {
      if (u.type === "boss") continue;
      ordinal++;
      if (number >= 6 && ordinal % 7 === 0) {
        u.type = "geist";
        u.v = 3.45 * Math.min(1.65, 1 + 0.03 * ch);
        u.hp *= 1.08;
      } else if (number >= 3 && ordinal % 5 === 0) {
        u.type = "ritter";
        u.hp *= 1.36;
        u.v = Math.min(u.v, 3.54);
      }
    }
  queue = march.packs.flatMap((pack, index) =>
    pack.units.map((unit, i) => ({ ...unit, index, first: i === 0 })),
  );
  $("risk").value = cfg.challenge;
  for (let u of queue) {
    u.hp = Math.round(u.hp * [1, 1.22, 1.48][cfg.challenge]);
    u.v *= [1, 1.05, 1.12][cfg.challenge];
    if (!u.first) u.delay *= [1, 0.94, 0.87][cfg.challenge];
  }
  packIndex = portalPulse = headingTime = 0;
}
function cameraStep(dt) {
  const destination = revival > 0 ? 0 : clamp(p.x + 2.35, 0, lastCam);
  soft += (destination - soft) * (1 - Math.exp(-dt * 6.8));
  if (Math.abs(soft - destination) < 0.004) soft = destination;
  aim.x = aim.screen + soft;
}
function viewOf(x, margin = 2.8) {
  return Math.abs(x - soft) < 14 + margin;
}
function fx(key, x = soft, gain = 1) {
  if (key === "geist") key = "witch";
  if (key === "ritter") key = "golem";
  if (!cfg.mute && cfg.fx) window.Klang?.play(key, x - soft, gain);
}
function advanceHorde(dt) {
  portalPulse = Math.max(0, portalPulse - 2.2 * dt);
  headingTime = Math.max(0, headingTime - dt);
  if (!left || (spawn -= dt) > 0 || foes.length >= 42) return;
  const unit = queue[total - left];
  if (unit.first) {
    packIndex = unit.index;
    const pack = march.packs[packIndex];
    if (packIndex > 0) toast("Horde " + (packIndex + 1) + " · " + pack.name, 1.05);
    fx("horn", soft, packIndex === 0 ? 0.86 : 0.6);
  }
  spawnFoe(unit);
  portalPulse = 1;
  if (left) spawn = queue[total - left].delay;
}
function labelMarch(pre) {
  const enable = pre && waves === 0;
  if (difficultyControl.hidden === enable) difficultyControl.hidden = !enable;
  const count = pre ? queue.length : left + foes.length;
  const label = pre
    ? march.packs.length + " Horden"
    : "Horde " + (packIndex + 1) + " / " + march.packs.length;
  setText(
    "waveName",
    sky.name + " · " + (sky.night ? "Nacht" : "Tag") + "   /   Welle " + keyNo(waves + (pre ? 1 : 0)),
  );
  setText("packLabel", label + "  ·  " + count + (count === 1 ? " Feind" : " Feinde"));
  if (pre) setText("objective", march.name + "   ·   " + march.packs.map((h) => h.name).join("  ›  "));
  else if (mode === "build")
    setText("objective", "Baupause   ·   " + march.packs[packIndex].name + "   ·   B zum Fortsetzen");
  else setText("objective", "");
  bar("progress", pre ? 0 : 1 - count / total);
}
const mapInk = $("radar").getContext("2d");
let nextRadar = 0;
function radar() {
  if (mode !== "active" || (nextRadar > t && nextRadar - t < 0.08)) return;
  nextRadar = t + 0.033;
  const ctx = mapInk,
    pos = (x) => 10 + ((x + 14) * 620) / 56;
  ctx.clearRect(0, 0, 640, 48);
  ctx.fillStyle = "#6efbf31d";
  ctx.fillRect(pos(soft - 14), 3, 310, 42);
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#95fefda5";
  ctx.strokeRect(pos(soft - 14), 3, 310, 42);
  ctx.fillStyle = "#766994";
  ctx.fillRect(10, 26, 620, 3);
  for (let i = 0; i < ledges.length; i++) {
    ctx.fillStyle = fest.towers[i] ? "#ffdb67" : "#726484";
    ctx.fillRect(pos(ledges[i]) - 4, 17, 8, 11);
  }
  for (const e of foes) {
    if (e.hp <= 0) continue;
    ctx.fillStyle = e.boss ? "#ff9927" : e.elite ? "#ff79ef" : "#ff4652";
    ctx.strokeStyle = "#350f31";
    ctx.beginPath();
    ctx.arc(pos(e.x), e.fly ? 13 : 29, e.boss ? 10 : e.elite ? 8 : 6, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
  }
  for (const friend of Helden.allies()) {
    if (friend.hp <= 0) continue;
    ctx.fillStyle = trupp.includes(friend) ? "#62cfff" : "#dd81ff";
    ctx.fillRect(pos(friend.x) - 4, 28, 8, 10);
  }
  if (revival <= 0) {
    const x = pos(p.x);
    ctx.beginPath();
    ctx.moveTo(x, 4);
    ctx.lineTo(x + 10, 21);
    ctx.lineTo(x, 38);
    ctx.lineTo(x - 10, 21);
    ctx.closePath();
    ctx.fillStyle = "#56ffea";
    ctx.strokeStyle = "#0d1930";
    ctx.lineWidth = 3;
    ctx.fill();
    ctx.stroke();
  }
  const danger = foes.some((e) => e.hp > 0 && e.x < -5.2);
  $("route").classList.toggle("danger", danger);
  setText(
    "front",
    danger && soft > 5 ? "«  Burg in Gefahr" : headingTime > 0 && soft < 5 ? "D  ·  Zum Tor  »" : "",
  );
}
// Statische Standarten und Laternen gemeinsam mit der Brücke vorzeichnen.
function signs(c) {
  c.save();
  c.lineJoin = "round";
  function shape(pts, fill, width = 0.045) {
    c.beginPath();
    for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    c.fillStyle = fill;
    c.strokeStyle = "#211528";
    c.lineWidth = width;
    c.fill();
    if (width) c.stroke();
  }
  function bar(x, y, w, h, fill) {
    c.fillStyle = fill;
    c.fillRect(x, y, w, h);
  }
  for (let x of [18.15, 26.8, 34.4]) {
    c.save();
    c.translate(x, 0);
    bar(-0.08, -2.8, 0.16, 2.85, "#160d26");
    bar(-0.036, -2.7, 0.064, 2.6, "#cc7e40");
    shape([-0.22, -0.1, -0.13, -0.55, 0.13, -0.55, 0.22, -0.1], "#503a49");
    shape([-0.22, -2.24, 0.22, -2.24, 0.17, -1.62, -0.17, -1.62], "#ff7b32", 0.071);
    shape([-0.12, -2.1, 0, -2.22, 0.13, -2.1, 0.07, -1.72, -0.06, -1.72], "#fff59c", 0);
    shape([-0.3, -2.21, 0, -2.66, 0.3, -2.21], "#483056");
    for (let i of [-2.26, -1.69, -0.55])
      shape([-0.22, i, 0.22, i, 0.22, i + 0.09, -0.22, i + 0.09], "#fcbe48", 0.03);
    c.restore();
  }
  for (let x of outposts) {
    c.save();
    c.translate(x, -topY + 0.82);
    shape([-0.59, 0, 0.59, 0, 0.53, 0.98, 0, 1.48, -0.53, 0.98], "#eeb342", 0.06);
    shape([-0.49, 0, 0.49, 0, 0.44, 0.89, 0, 1.33, -0.44, 0.89], "#6d1855", 0.03);
    shape([-0.44, 0.17, 0.22, 0.11, 0.44, 0.91, 0, 1.28, -0.45, 0.9], "#aa235a", 0);
    shape([-0.46, 0.91, -0.44, 0.19, -0.28, 0.27, -0.32, 0.93, 0, 1.28], "#561942", 0);
    shape([0, 0.27, 0.25, 0.7, 0, 1.04, -0.25, 0.7], "#ffc562", 0.04);
    shape([0, 0.45, 0.11, 0.67, 0, 0.88, -0.11, 0.67], "#9f2b50", 0);
    for (let k of [-0.6, 0.6]) {
      bar(k, -0.03, 0.026, 0.81, "#4c2639");
      shape([k, 0.65, k + 0.1, 0.82, k, 1.1, k - 0.1, 0.82], "#ffce68", 0.035);
    }
    c.restore();
  }
  c.restore();
}
