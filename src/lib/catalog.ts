import "server-only";
import { unstable_cache } from "next/cache";
import { db } from "./db";
import { getSettings } from "./settings";

/** Everything public pages and CMS sections can show. One cached payload, one round trip. */
export const getSiteData = unstable_cache(
  async () => {
    const [settings, categories, products, reviews, stats] = await Promise.all([
      getSettings(),
      db.category.findMany({ where: { visible: true }, orderBy: { position: "asc" }, select: { id: true, slug: true, name: true, description: true, image: true, color: true } }),
      db.product.findMany({
        where: { available: true, category: { visible: true } },
        orderBy: [{ category: { position: "asc" } }, { position: "asc" }],
        select: { id: true, slug: true, name: true, tagline: true, price: true, heatC: true, cookTime: true, fuel: true, dietary: true, soldOut: true, featured: true, createdAt: true, category: { select: { slug: true, name: true, color: true } }, images: { orderBy: { position: "asc" }, take: 2, select: { url: true, alt: true } }, optionGroups: { select: { minSelect: true, kind: true } } },
      }),
      db.review.findMany({ where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 60, select: { id: true, displayName: true, rating: true, body: true, image: true, verified: true, createdAt: true, product: { select: { name: true, slug: true } } } }),
      db.review.aggregate({ where: { status: "APPROVED" }, _avg: { rating: true }, _count: true }),
    ]);
    return {
      settings,
      categories,
      products: products.map(({ optionGroups, createdAt, ...p }) => ({ ...p, createdAt: createdAt.toISOString(), hasOptions: optionGroups.length > 0, needsChoice: optionGroups.some((g) => g.minSelect > 0) })),
      reviews: reviews.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
      reviewStats: { average: stats._avg.rating ?? 0, count: stats._count },
    };
  },
  ["site-data", "ember"],
  { tags: ["settings", "catalog", "reviews"], revalidate: 300 },
);
export type SiteData = Awaited<ReturnType<typeof getSiteData>>;
export type ProductCard = SiteData["products"][number];
export type ReviewCard = SiteData["reviews"][number];

export const getProduct = (slug: string) =>
  unstable_cache(
    async () => {
      const p = await db.product.findFirst({
        where: { slug, available: true, category: { visible: true } },
        include: { category: true, images: { orderBy: { position: "asc" } }, optionGroups: { orderBy: { position: "asc" }, include: { choices: { orderBy: { position: "asc" } } } }, reviews: { where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 12, select: { id: true, displayName: true, rating: true, body: true, image: true, verified: true, createdAt: true } } },
      });
      return p && { ...p, createdAt: p.createdAt.toISOString(), updatedAt: p.updatedAt.toISOString(), category: { slug: p.category.slug, name: p.category.name, color: p.category.color }, reviews: p.reviews.map((r) => ({ ...r, createdAt: r.createdAt.toISOString(), product: null })) };
    },
    ["product", "ember", slug],
    { tags: ["catalog", "reviews"], revalidate: 300 },
  )();
export type ProductDetail = NonNullable<Awaited<ReturnType<typeof getProduct>>>;
