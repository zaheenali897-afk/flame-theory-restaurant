// Turns master PNG renders into the three web renditions. Usage: node scripts/images.mjs <folder of PNGs>
import { readdirSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const from = process.argv[2];
if (!from) { console.error("Usage: node scripts/images.mjs <folder of PNGs>"); process.exit(1); }
for (const f of readdirSync(from).filter((f) => f.endsWith(".png"))) {
  for (const w of [480, 960, 1600]) await sharp(path.join(from, f)).resize({ width: w, withoutEnlargement: true }).webp({ quality: w === 480 ? 78 : 82, effort: 5 }).toFile(`public/media/${f.replace(".png", "")}-${w}.webp`);
}
