import { db } from "@/lib/db";

/** Serves uploads kept in Postgres while Supabase Storage is not configured. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string; width: string }> }) {
  const { id, width } = await params;
  const w = Number(width);
  if (!/^[\w-]{1,40}$/.test(id) || !Number.isInteger(w) || w < 1 || w > 5000) return new Response("Not found", { status: 404 });
  const blob = await db.mediaBlob.findUnique({ where: { mediaId_width: { mediaId: id, width: w } } });
  if (!blob) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(blob.data), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "Content-Security-Policy": "default-src 'none'" } });
}
