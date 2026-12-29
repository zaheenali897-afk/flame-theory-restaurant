import { notFound } from "next/navigation";
import { MenuBrowser } from "@/components/shop/MenuBrowser";
import { Img } from "@/components/site/Img";
import { getSiteData } from "@/lib/catalog";
import { groundClass } from "@/lib/cms/schema";

type P = { params: Promise<{ category: string }> };
const find = async (slug: string) => { const data = await getSiteData(); return { data, category: data.categories.find((c) => c.slug === slug) }; };

export async function generateMetadata({ params }: P) {
  const { category: c } = await find((await params).category);
  return c ? { title: c.name, description: c.description, alternates: { canonical: `/menu/${c.slug}` } } : {};
}
export default async function CategoryPage({ params }: P) {
  const { data, category: c } = await find((await params).category);
  if (!c) notFound();
  return (
    <>
      <header className={`${groundClass(c.color)} grid text-ink md:min-h-[62svh] md:grid-cols-2`} style={{ background: c.color }}>
        <div className="flex flex-col justify-end gap-5 px-(--gutter) pb-10 pt-[calc(var(--header)+40px)]"><h1 className="heat-in text-[clamp(3.4rem,9vw,9rem)]">{c.name}</h1><p className="reading rise">{c.description}</p></div>
        {c.image && <div className="relative min-h-64"><Img url={c.image} alt="" sizes="(min-width:768px) 50vw, 100vw" priority className="absolute inset-0 h-full w-full object-cover" /></div>}
      </header>
      <div className="pb-32 pt-10"><MenuBrowser key={c.slug} data={data} category={c.slug} /></div>
    </>
  );
}
