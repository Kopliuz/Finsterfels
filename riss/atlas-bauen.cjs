// Run with Node.js after replacing any of the sprite sheets.
// Data URLs allow WebGL to run directly from file:// without an HTTP server.
const fs = require("node:fs"),
  path = require("node:path");
const sources = {
  ATLAS: "actors",
  RUN: "run",
  MOB: "foes",
  KEEP: "keep",
  TOWER: "turret",
  STEPS: "steps",
  MARCH: "march",
  GEARS: "gears",
  BASES: "bases",
};
const data = Object.entries(sources).map(([id, file]) => {
  const raw = fs.readFileSync(path.join(__dirname, file + ".png"));
  return "const " + id + "_URL=" + JSON.stringify("data:image/png;base64," + raw.toString("base64")) + ";";
});
fs.writeFileSync(path.join(__dirname, "atlas.js"), data.join("\n"));
