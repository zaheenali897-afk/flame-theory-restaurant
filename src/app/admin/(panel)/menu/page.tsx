import Link from "next/link";
import { DishSwitch, Move } from "@/components/admin/Switch";
import { Empty, Head, one, Search, type Query } from "@/components/admin/ui";
import { Img } from "@/components/site/Img";
import { requireStaffPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { formatMoney } from "@/lib/money";
import { getSettings } from "@/lib/settings";
export const metadata = { title: "Dishes" };
export default async function Menu({ searchParams }: Query) {
  await requireStaffPage("menu");
  const q = one((await searchParams).q);
  const [cats, { ordering: { currency } }] = await Promise.all([db.category.findMany({ orderBy: { position: "asc" }, include: { products: { where: q ? { name: { contains: q, mode: "insensitive" } } : {}, orderBy: { position: "asc" }, include: { images: { orderBy: { position: "asc" }, take: 1 } } } } }), getSettings()]);
  const shown = cats.filter((c) => c.products.length || !q);
  return (
    <>
      <Head title="Dishes"><Link href="/admin/menu/new" className="btn btn-sm">New dish</Link></Head><Search q={q} label="Search dishes" />
      {shown.length ? shown.map((c) => <section key={c.id} className="mb-10"><h2 className="mb-2">{c.name}{!c.visible && " (hidden)"}</h2>{c.products.length ? <div className="overflow-x-auto"><table className="table"><thead><tr><th className="w-14"><span className="sr-only">Photo</span></th><th>Dish</th><th className="w-28">Price</th><th className="w-28">On the menu</th><th className="w-24">Sold out</th><th className="w-24">Featured</th><th className="w-24">Order</th></tr></thead><tbody>{c.products.map((p, i) => <tr key={p.id}><td><Img url={p.images[0]?.url ?? ""} alt="" sizes="3rem" className="h-14 w-11 object-cover" /></td><td><Link href={`/admin/menu/${p.id}`} className="link text-lg font-bold">{p.name}</Link></td><td className="tabular-nums">{formatMoney(p.price, currency)}</td><td><DishSwitch id={p.id} field="available" on={p.available} label={`${p.name} on the menu`} /></td><td><DishSwitch id={p.id} field="soldOut" on={p.soldOut} label={`${p.name} sold out`} /></td><td><DishSwitch id={p.id} field="featured" on={p.featured} label={`${p.name} featured`} /></td><td>{!q && <Move kind="product" ids={c.products.map((x) => x.id)} i={i} name={p.name} />}</td></tr>)}</tbody></table></div> : <p>No dishes in this category.</p>}</section>) : <Empty>No dishes match.</Empty>}
    </>
  );
}
