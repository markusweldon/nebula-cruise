import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const read = (path) => readFileSync(path, "utf8");
const html = read("index.html"),
  code = read("main.js");
const rows = [...html.matchAll(/<section>([^<]+)<b>([^<]+)<\/b><\/section>/g)];
const sectors = code.match(/const names = (\[[^\]]+\])/);
if (!rows.length || !sectors)
  throw Error("Update the README parser for the new control or sector format");
const table = rows
  .map(
    ([, action, keys]) =>
      "| " +
      action.trim() +
      " | " +
      keys
        .split(" / ")
        .map((k) => "<kbd>" + k + "</kbd>")
        .join(" / ") +
      " |",
  )
  .join("\n");
const route = JSON.parse(sectors[1].replace(/,\s*\]$/, "]"))
  .map((s, i) => "**0" + (i + 1) + "** · " + s)
  .join(" &nbsp; → &nbsp; ");
const start = "<!-- flight-data -->",
  end = "<!-- /flight-data -->";
const doc = read("README.md");
if (!doc.includes(start) || !doc.includes(end))
  throw Error("README markers missing");
const next =
  doc.split(start)[0] +
  start +
  "\n\n" +
  route +
  "\n\n| Flight control | Desktop |\n| --- | --- |\n" +
  table +
  "\n\n" +
  end +
  doc.split(end)[1];
if (process.argv.includes("--write")) writeFileSync("README.md", next);
else if (next !== doc) {
  console.error("Flight guide changed. Run npm run docs:sync");
  process.exitCode = 1;
}
const hash = createHash("sha256");
for (const file of [
  "main.js",
  "views.js",
  "public/fleet/kestrel.webp",
  "public/fleet/vesper.webp",
  "public/fleet/manta.webp",
  "public/fleet/comet.webp",
  "combat.js",
  "jump.js",
  "public/armor.webp",
  "public/ember.webp",
  "images/entry.jpg",
  "images/azure.jpg",
  "images/orbit.jpg",
  "images/cinder.jpg",
  "images/kestrel.jpg",
  "images/manta.jpg",
  "images/comet.jpg",
  "images/transit.jpg",
  "public/strata.webp",
  "public/vesper.webp",
  "public/nebula.svg",
  "public/insignia.svg",
  "public/nebula-cruise-vesper.jpg",
  "index.html",
  "styles.css",
  "sky.js",
  "surface.js",
  "public/sand.png",
  "public/aster.png",
  "public/tide.png",
  "public/rift.png",
  "public/cirrus.png",
  "public/ice.png",
  "images/desert.jpg",
  "images/glacier.jpg",
  "cockpit.js",
  "fighter.js",
  "hull.js",
  "carrier.js",
  "images/galaxy-abyss.png",
  "public/clouds.png",
  "public/world.jpg",
  "images/hangar.jpg",
  "images/combat.jpg",
  "images/cockpit.jpg",
  "images/flight.gif",
])
  hash.update(readFileSync(file));
const stamp = hash.digest("hex") + "\n";
if (process.argv.includes("--captured"))
  writeFileSync("tools/media.sha256", stamp);
else if (read("tools/media.sha256") !== stamp) {
  console.error(
    "Flight visuals changed. Refresh the README media using tools/capture.py.",
  );
  process.exitCode = 1;
}
