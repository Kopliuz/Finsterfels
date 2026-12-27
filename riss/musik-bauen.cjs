// Einbetten für den lokalen Start per Doppelklick ohne Server oder Netz.
const fs = require("node:fs"),
  path = require("node:path");
const tracks = ["Zinnenwacht", "Stahlwacht", "Sturmwall", "Aschenkrone"];
const clips = tracks.map((name) => fs.readFileSync(path.join(__dirname, name + ".mp3")).toString("base64"));
fs.writeFileSync(
  path.join(__dirname, "musikdaten.js"),
  "window.FinsterfelsMusik=" + JSON.stringify(clips) + ";\n",
);
