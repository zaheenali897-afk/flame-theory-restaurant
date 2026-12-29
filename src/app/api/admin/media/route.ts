import { assertSameOrigin, Forbidden, requirePermission } from "@/lib/auth";
import { UserError } from "@/lib/action";
import { db } from "@/lib/db";
import { storeImage } from "@/lib/storage";

const fail = (e: unknown) => {
  if (e instanceof Forbidden) return Response.json({ error: e.message }, { status: 403 });
  if (e instanceof UserError) return Response.json({ error: e.message }, { status: 400 });
  console.error("[media]", e);
  return Response.json({ error: "The image library did not respond. Try again." }, { status: 500 });
};

export async function GET(req: Request) {
  try {
    await requirePermission("media");
    const q = new URL(req.url).searchParams;
    const search = (q.get("q") ?? "").slice(0, 80), folder = (q.get("folder") ?? "").slice(0, 40);
    const [items, folders] = await Promise.all([
      db.media.findMany({
        where: { ...(folder && { folder }), ...(search && { OR: [{ name: { contains: search, mode: "insensitive" } }, { alt: { contains: search, mode: "insensitive" } }] }) },
        orderBy: { createdAt: "desc" }, take: 60, skip: Math.max(0, Number(q.get("skip")) || 0), omit: { key: true, uploadedBy: true },
      }),
      db.media.groupBy({ by: ["folder"], _count: true, orderBy: { folder: "asc" } }),
    ]);
    return Response.json({ items, folders: folders.map((f) => ({ name: f.folder, count: f._count })) });
  } catch (e) { return fail(e); }
}

export async function POST(req: Request) {
  try {
    await assertSameOrigin();
    const user = await requirePermission("media");
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File) || !file.size) throw new UserError("Choose an image to upload.");
    const folder = String(form.get("folder") ?? "").trim().slice(0, 40) || "General";
    const m = await storeImage(file, { folder, name: file.name.replace(/\.[^.]+$/, ""), userId: user.id });
    return Response.json({ item: { ...m, key: undefined, uploadedBy: undefined } }, { status: 201 });
  } catch (e) { return fail(e); }
}
