import { CategoryForm } from "@/components/admin/CategoryForm";
import { Popup } from "@/components/admin/Popup";
import { Move } from "@/components/admin/Switch";
import { Empty, Head } from "@/components/admin/ui";
import { ActionButton } from "@/components/site/ActionButton";
import { Img } from "@/components/site/Img";
import { requireStaffPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { deleteCategory } from "@/server/actions/admin";
export const metadata = { title: "Categories" };
export default async function Categories() {
  await requireStaffPage("menu");
  const rows = await db.category.findMany({ orderBy: { position: "asc" }, include: { _count: { select: { products: true } } } }), ids = rows.map((r) => r.id);
  return <><Head title="Categories"><Popup label="New category" title="New category" className="btn btn-sm"><CategoryForm /></Popup></Head>{rows.length ? <div className="overflow-x-auto"><table className="table"><tbody>{rows.map((r, i) => ({ i, n: r._count.products, at: r.updatedAt.toISOString(), c: { id: r.id, name: r.name, slug: r.slug, description: r.description, image: r.image, color: r.color, visible: r.visible } })).map(({ i, n, at, c }) => <tr key={c.id}><td className="w-16"><Img url={c.image} alt="" sizes="3rem" className="h-14 w-11 object-cover" /></td><td><strong className="text-lg">{c.name}</strong>{!c.visible && " (hidden)"}<br />{n} {n === 1 ? "dish" : "dishes"}</td><td><Move kind="category" ids={ids} i={i} name={c.name} /></td><td><div className="flex justify-end gap-2"><Popup key={at} label="Edit" title={`Edit ${c.name}`}><CategoryForm c={c} /></Popup><ActionButton action={deleteCategory.bind(null, c.id)} confirm={`Delete ${c.name}?`} className="btn btn-line btn-sm">Delete</ActionButton></div></td></tr>)}</tbody></table></div> : <Empty>No categories yet.</Empty>}</>;
}
