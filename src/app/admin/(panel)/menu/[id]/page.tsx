import { notFound } from "next/navigation";
import { DishEditor } from "@/components/admin/DishEditor";
import { Empty, Head } from "@/components/admin/ui";
import { requireStaffPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
export const metadata = { title: "Dish" };
export default async function DishPage({ params }: { params: Promise<{ id: string }> }) {
  await requireStaffPage("menu");
  const { id } = await params, back = { href: "/admin/menu", label: "All dishes" };
  const [categories, { ordering }, p] = await Promise.all([db.category.findMany({ orderBy: { position: "asc" }, select: { id: true, name: true } }), getSettings(), id === "new" ? null : db.product.findUnique({ where: { id }, include: { images: { orderBy: { position: "asc" } }, optionGroups: { orderBy: { position: "asc" }, include: { choices: { orderBy: { position: "asc" } } } } } })]);
  if (id !== "new" && !p) notFound();
  if (!categories.length) return <><Head title="New dish" back={back} /><Empty>Create a category first.</Empty></>;
  const blank = { categoryId: categories[0].id, name: "", slug: "", tagline: "", description: "", price: 0, heatC: null, cookTime: "", fuel: "", dietary: [], allergens: "", available: true, soldOut: false, featured: false, images: [], optionGroups: [] };
  const initial = p ? { id: p.id, categoryId: p.categoryId, name: p.name, slug: p.slug, tagline: p.tagline, description: p.description, price: p.price, heatC: p.heatC, cookTime: p.cookTime, fuel: p.fuel, dietary: p.dietary, allergens: p.allergens, available: p.available, soldOut: p.soldOut, featured: p.featured, images: p.images.map(({ url, alt }) => ({ url, alt })), optionGroups: p.optionGroups.map((g) => ({ name: g.name, kind: g.kind, minSelect: g.minSelect, maxSelect: g.maxSelect, choices: g.choices.map(({ name, priceDelta, available, isDefault }) => ({ name, priceDelta, available, isDefault })) })) } : blank;
  return <><Head title={p?.name ?? "New dish"} back={back}>{p?.available && <a className="btn btn-line btn-sm" href={`/dish/${p.slug}`} target="_blank">View on website</a>}</Head><DishEditor key={id} initial={initial} categories={categories} currency={ordering.currency} /></>;
}
