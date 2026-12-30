"use server";
import { run, UserError } from "@/lib/action";
import { audit, slugify } from "@/lib/admin";
import { requirePermission } from "@/lib/auth";
import { postSchema, type PostInput } from "@/lib/blog-schema";
import { db } from "@/lib/db";
import { expire } from "@/lib/settings";

const code = (e: unknown) => (typeof e === "object" && e !== null ? (e as { code?: string }).code : undefined);

export async function savePost(input: PostInput) {
  return run(async () => {
    const user = await requirePermission("content");
    const { id, slug, productId, ...d } = postSchema.parse(input);
    if (productId && !(await db.product.count({ where: { id: productId } }))) throw new UserError("That dish no longer exists. Choose another.");
    const old = id ? await db.post.findUnique({ where: { id }, select: { publishedAt: true } }) : null;
    if (id && !old) throw new UserError("Someone deleted this article.");
    const data = { ...d, productId, slug: slugify(slug || d.title) || `article-${Date.now()}`, publishedAt: old?.publishedAt ?? (d.published ? new Date() : null) };
    try {
      const saved = id ? await db.post.update({ where: { id }, data }) : await db.post.create({ data });
      expire("blog");
      await audit(user.id, id ? "post.edit" : "post.create", saved.title);
      return { id: saved.id, slug: saved.slug };
    } catch (e) {
      if (code(e) === "P2002") throw new UserError("Another article already uses that web address.", { slug: "Already used" });
      if (code(e) === "P2025") throw new UserError("Someone deleted this article.");
      throw e;
    }
  }, "Article saved.");
}

export async function deletePost(postId: string) {
  return run(async () => {
    const user = await requirePermission("content");
    const p = await db.post.findUnique({ where: { id: String(postId) }, select: { id: true, title: true } });
    if (!p) throw new UserError("Someone already deleted this article.");
    await db.post.delete({ where: { id: p.id } });
    expire("blog");
    await audit(user.id, "post.delete", p.title);
    return undefined;
  }, "Article deleted.");
}
