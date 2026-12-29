import { MyReview, NewReview } from "@/components/site/ReviewForms";
import { requireUser } from "@/lib/auth";
import { getSiteData } from "@/lib/catalog";
import { db } from "@/lib/db";
export default async function Page({ searchParams }: { searchParams: Promise<{ dish?: string }> }) {
  const { dish } = await searchParams, id = typeof dish === "string" ? dish : "";
  const user = await requireUser(`/account/reviews${id ? `?dish=${encodeURIComponent(id)}` : ""}`);
  const [mine, data] = await Promise.all([db.review.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, include: { product: { select: { name: true } } } }), getSiteData()]);
  return (
    <div className="grid gap-16 lg:grid-cols-2">
      <section><h2 className="mb-6 text-3xl">Write a review</h2><NewReview key={id} dish={id} dishes={data.products.map(({ id, name }) => ({ id, name }))} /></section>
      <section><h2 className="mb-6 text-3xl">Your reviews</h2>{mine.length ? <ul>{mine.map((r) => <MyReview key={r.id} r={{ id: r.id, rating: r.rating, body: r.body, status: r.status, dish: r.product?.name ?? "The restaurant overall" }} />)}</ul> : <p className="reading">You have not written any yet.</p>}</section>
    </div>
  );
}
