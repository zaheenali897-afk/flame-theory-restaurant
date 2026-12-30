// Fetches the licensed photographs listed in photos.json, crops them and writes the three web renditions.
// Usage: node scripts/images.mjs <folder for the originals> [names…]
// "above" adds that much plain backdrop over the top (part of the height), for a wide photo of tall food on a plain ground.
// "crop" is [left, top, width] as a part of the original. "ratio" is height ÷ width (dishes are 4:5).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import sharp from "sharp";

const [from, ...only] = process.argv.slice(2);
if (!from) { console.error("Usage: node scripts/images.mjs <folder for the originals> [names…]"); process.exit(1); }
mkdirSync(from, { recursive: true });
const photos = JSON.parse(readFileSync(new URL("./photos.json", import.meta.url), "utf8"));

async function original(id) {
  const file = path.join(from, `${id}.jpg`);
  if (!existsSync(file)) {
    const res = await fetch(`https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg`);
    if (!res.ok) throw new Error(`Photo ${id}: ${res.status}`);
    writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return file;
}
async function cut({ id, crop: [x, y, w], above }, ratio, width) {
  let file = await original(id), m = await sharp(file).metadata();
  if (above) { file = await sharp(file).extend({ top: Math.round(above * m.height), extendWith: "mirror" }).jpeg({ quality: 95 }).toBuffer(); m = await sharp(file).metadata(); }
  const left = Math.round(x * m.width), top = Math.round(y * m.height), cw = Math.min(m.width - left, Math.round(w * m.width)), ch = Math.min(m.height - top, Math.round(cw * ratio));
  if (ch < cw * ratio - 3) throw new Error(`Photo ${id}: the crop runs past the edge (${ch} of ${Math.round(cw * ratio)})`);
  return sharp(file).extract({ left, top, width: cw, height: ch }).resize({ width, height: Math.round(width * ratio), fit: "cover", withoutEnlargement: true }).toColourspace("srgb").png().toBuffer();
}
for (const [name, p] of Object.entries(photos)) {
  if (only.length && !only.includes(name)) continue;
  const ratio = p.ratio ?? 1.25;
  let full;
  if (p.grid) {
    const gap = 12, pw = (1600 - gap) / 2, ph = Math.round((1600 * ratio - gap) / 2);
    const parts = await Promise.all(p.grid.map((g) => cut(g, ph / pw, pw).then((b) => sharp(b).resize(pw, ph, { fit: "cover" }).toBuffer())));
    full = await sharp({ create: { width: 1600, height: ph * 2 + gap, channels: 3, background: "#171715" } }).composite(parts.map((input, i) => ({ input, left: (i % 2) * (pw + gap), top: (i >> 1) * (ph + gap) }))).png().toBuffer();
  } else full = await cut(p, ratio, 1600);
  for (const w of [480, 960, 1600]) await sharp(full).resize({ width: w, withoutEnlargement: true }).webp({ quality: w === 480 ? 80 : 82, effort: 5 }).toFile(`public/media/${name}-${w}.webp`);
}
