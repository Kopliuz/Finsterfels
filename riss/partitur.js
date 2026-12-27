"use strict";
// Die Musik läuft auf der Audio-Uhr. Sie bleibt auch bei kurzen Renderpausen
// im Takt. Ein Wechsel während einer Blende übernimmt die momentanen Pegel.
const music = (() => {
  const names = ["Zinnenwacht", "Stahlwacht", "Sturmwall", "Aschenkrone"];
  const levels = [1.05, 0.82, 1, 0.84];
  const tracks = names.map((name) => ({ name, buffer: null, node: null, offset: 0, amp: null }));
  let ctx,
    bus,
    loading,
    playing = false,
    focus = -1,
    alarm = 0,
    volume = 0.32,
    softPause = false;
  const overlap = 0.68;
  function bytes(data) {
    if (Uint8Array.fromBase64) return Uint8Array.fromBase64(data).buffer;
    const raw = atob(data),
      values = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) values[i] = raw.charCodeAt(i);
    return values.buffer;
  }
  async function load() {
    for (const [i, s] of tracks.entries()) {
      const buffer = await ctx.decodeAudioData(bytes(FinsterfelsMusik[i]));
      FinsterfelsMusik[i] = null;
      // Ende und Anfang mit gleicher Leistung verschränken. Beim Umsprung
      // setzt die Wiedergabe unmittelbar hinter den überblendeten Samples ein.
      const n = Math.round(buffer.sampleRate * overlap);
      for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
        let data = buffer.getChannelData(channel),
          start = data.length - n;
        for (let j = 0; j < n; j++) {
          let x = (j / (n - 1)) * Math.PI * 0.5;
          data[start + j] = data[start + j] * Math.cos(x) + data[j] * Math.sin(x);
        }
      }
      s.buffer = buffer;
      s.amp = ctx.createGain();
      s.amp.gain.value = 0;
      s.amp.connect(bus);
      if (playing && focus < 0) swap(i);
    }
  }
  function launch(s, now) {
    if (s.node) return;
    const src = ctx.createBufferSource();
    src.buffer = s.buffer;
    src.loop = true;
    src.loopStart = overlap;
    src.loopEnd = s.buffer.duration;
    src.connect(s.amp);
    src.start(now, s.offset);
    s.epoch = now - s.offset;
    s.node = src;
  }
  function release(s, now) {
    let elapsed = now - s.epoch;
    s.offset =
      elapsed < s.buffer.duration ? elapsed : overlap + ((elapsed - overlap) % (s.buffer.duration - overlap));
    s.node.stop();
    s.node.disconnect();
    s.node = null;
  }
  function swap(id) {
    if (id === focus || !tracks[id]?.buffer) return;
    let now = ctx.currentTime,
      span = focus < 0 ? 0.36 : id === 3 ? 1.38 : id === 0 ? 2.9 : 2.25;
    focus = id;
    launch(tracks[id], now);
    tracks.forEach((s, i) => {
      if (!s.node) return;
      const gain = s.amp.gain;
      const v = gain.value;
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(v, now);
      // Kurze lineare Teilstücke erlauben erneutes Überblenden mitten im Übergang.
      for (let n = 1; n <= 32; n++) {
        const k = n / 32;
        const to = i === id ? levels[i] : 0;
        gain.linearRampToValueAtTime(Math.sqrt((1 - k) * v * v + k * to * to), now + k * span);
      }
      s.fadeEnd = now + span;
    });
  }
  function mix(muted, level) {
    volume = muted ? 0 : level;
    if (ctx) bus.gain.setTargetAtTime(volume, ctx.currentTime, 0.018);
  }
  async function play() {
    if (!ctx) {
      ctx = new AudioContext({ sampleRate: 32000 });
      bus = ctx.createGain();
      bus.gain.value = volume;
      bus.connect(ctx.destination);
      loading = load().catch((e) => console.warn("Musik konnte nicht geladen werden", e));
    }
    playing = true;
    if (ctx.state !== "running") await ctx.resume();
    await loading;
  }
  function pause() {
    playing = false;
    if (ctx?.state === "running") ctx.suspend().catch(() => {});
  }
  function reset() {
    alarm = 0;
    for (const s of tracks) {
      if (s.node) release(s, ctx.currentTime);
      if (s.amp) {
        s.amp.gain.cancelScheduledValues(ctx.currentTime);
        s.amp.gain.value = 0;
      }
      s.offset = 0;
    }
    focus = -1;
  }
  function tick(dt) {
    if (!ctx || !playing) return;
    let id = 0;
    const inBattle =
      mode === "active" ||
      (mode === "build" && fest?.midwave) ||
      (mode === "paused" && pauseOrigin === "active");
    if (inBattle) {
      const boss = foes.some((e) => e.boss && e.hp > 0);
      if (foes.length >= 12 || foes.some((e) => e.x < -5.4 && e.hp > 0) || fest.hp < fest.max * 0.42 || boss)
        alarm = 5;
      else if (mode === "active") alarm = Math.max(0, alarm - dt);
      id = boss
        ? 3
        : cfg.challenge === 2 ||
            (waves >= 8 && packIndex >= 1) ||
            alarm > 0 ||
            (waves >= 4 - 2 * cfg.challenge && packIndex === march.packs.length - 1)
          ? 2
          : 1;
    } else alarm = 0;
    if (cfg.song >= 0 && cfg.song < 4) id = Number(cfg.song);
    swap(id);
    const quiet = mode !== "active" && sub !== "options";
    if (quiet !== softPause) {
      softPause = quiet;
      levelChange();
    }
    for (let s of tracks)
      if (s.node && s !== tracks[focus] && s.fadeEnd <= ctx.currentTime) release(s, ctx.currentTime);
  }
  function levelChange() {
    if (ctx) bus.gain.setTargetAtTime(volume * (softPause ? 0.68 : 1), ctx.currentTime, 0.24);
  }
  return {
    play,
    pause,
    reset,
    mix: (mute, level) => {
      mix(mute, level);
      if (softPause) levelChange();
    },
    tick,
    names,
    get title() {
      return names[focus] || names[0];
    },
    get status() {
      return tracks.map((s) => ({
        track: s.name,
        seconds: s.buffer?.duration,
        active: !!s.node,
        gain: s.amp?.gain.value,
      }));
    },
  };
})();
