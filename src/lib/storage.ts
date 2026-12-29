import "server-only";
import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { db } from "./db";
import { UserError } from "./action";

const BUCKET = process.env.SUPABASE_BUCKET ?? "flame-theory-media";
export const MAX_UPLOAD = 4 * 1024 * 1024;
export const WIDTHS = [480, 960, 1600];

const supabase = () => {
  const url = process.env.SUPABASE_URL?.replace(/\/$/, ""), key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? { url, key } : null;
};
export const storageDriver = () => (supabase() ? "supabase" : "database");

async function api(path: string, init: RequestInit) {
  const s = supabase()!;
  const res = await fetch(`${s.url}/storage/v1/${path}`, { ...init, headers: { Authorization: `Bearer ${s.key}`, apikey: s.key, ...init.headers } });
  if (!res.ok) throw new Error(`Supabase Storage ${res.status}: ${(await res.text()).slice(0, 200)}`);
}

/**
 * Decodes the upload with sharp (so a renamed non-image is rejected), strips metadata,
 * and re-encodes to WebP renditions. The original bytes are never stored or served.
 */
async function process_(file: File) {
  if (file.size > MAX_UPLOAD) throw new UserError("That image is over 4 MB. Export a smaller version and try again.");
  const input = Buffer.from(await file.arrayBuffer());
  try {
    const probe = sharp(input, { limitInputPixels: 50_000_000 });
    const meta = await probe.metadata();
    if (!["jpeg", "png", "webp", "avif", "heif"].includes(meta.format ?? "")) throw new Error("format");
    const base = probe.rotate();
    const renditions = await Promise.all(WIDTHS.map(async (width) => ({ width, ...(await base.clone().resize({ width, withoutEnlargement: true }).webp({ quality: 80 }).toBuffer({ resolveWithObject: true })) })));
    return renditions;
  } catch {
    throw new UserError("That file is not an image we can read. Use a JPG, PNG, WebP or AVIF.");
  }
}

export async function storeImage(file: File, opts: { name?: string; folder?: string; alt?: string; userId?: string }) {
  const out = await process_(file);
  const largest = out[out.length - 1];
  const key = `${new Date().toISOString().slice(0, 7)}/${randomUUID()}`;
  const s = supabase();
  const media = {
    name: (opts.name ?? file.name).slice(0, 120), folder: opts.folder || "General", alt: opts.alt ?? "", uploadedBy: opts.userId,
    width: largest.info.width, height: largest.info.height, bytes: out.reduce((n, r) => n + r.data.length, 0), key,
  };
  if (s) {
    await Promise.all(out.map((r) => api(`object/${BUCKET}/${key}-${r.width}.webp`, { method: "POST", body: new Uint8Array(r.data), headers: { "Content-Type": "image/webp", "Cache-Control": "max-age=31536000" } })));
    return db.media.create({ data: { ...media, storage: "supabase", url: `${s.url}/storage/v1/object/public/${BUCKET}/${key}-{w}.webp` } });
  }
  const id = randomUUID();
  return db.media.create({
    data: { ...media, id, storage: "database", url: `/api/media/${id}/{w}`, blobs: { create: out.map((r) => ({ width: r.width, data: new Uint8Array(r.data) })) } },
  });
}

export async function deleteStored(media: { storage: string; key: string }) {
  if (media.storage !== "supabase" || !supabase()) return;
  await api(`object/${BUCKET}`, { method: "DELETE", body: JSON.stringify({ prefixes: WIDTHS.map((w) => `${media.key}-${w}.webp`) }), headers: { "Content-Type": "application/json" } });
}
