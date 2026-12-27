// Nach Änderungen an den WAVs mit Node starten, auch ohne npm-Pakete.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const js = path.join(__dirname, "..", "klang.js");
const code = fs.readFileSync(js, "utf8");
const profile = code.split("const profile = {")[1].split("};")[0];
const entries = [];
for (const [, name] of profile.matchAll(/^\s*(\w+):/gm)) {
  const wav = fs.readFileSync(path.join(__dirname, name + ".wav"));
  const type = (i) => wav.toString("ascii", i, i + 4);
  const fail = () => { throw Error(name + ".wav muss eine Mono-PCM-WAV mit 24000 Hz und 16 Bit sein."); };
  if (type(0) !== "RIFF" || type(8) !== "WAVE") fail();
  let fmt = false, pcm;
  for (let i = 12; i + 8 <= wav.length;) {
    const n = wav.readUInt32LE(i + 4);
    if (i + 8 + n > wav.length) fail();
    if (type(i) === "fmt ") {
      fmt = n >= 16 && wav.readUInt16LE(i + 8) === 1 && wav.readUInt16LE(i + 10) === 1
        && wav.readUInt32LE(i + 12) === 24000 && wav.readUInt16LE(i + 22) === 16;
    }
    if (type(i) === "data") pcm = wav.subarray(i + 8, i + 8 + n);
    i += 8 + n + (n & 1);
  }
  if (!fmt || !pcm?.length || pcm.length % 2) fail();
  entries.push("    " + name + ': "' + pcm.toString("base64") + '",');
}
const start = "  // <PCM>";
const end = "  // </PCM>";
if (!entries.length || !code.includes(start) || !code.includes(end)) throw Error("Keine Audiomarker gefunden.");
const updated = code.slice(0, code.indexOf(start)) + start + "\n  const pcm = {\n"
  + entries.join("\n") + "\n  };\n" + code.slice(code.indexOf(end));
fs.writeFileSync(js, updated);
console.log(entries.length + " Klänge eingebettet.");
