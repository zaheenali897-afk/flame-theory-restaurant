import { Empty, Head, one, pageNo, Pager, Pill, Tabs, when, type Query } from "@/components/admin/ui";
import { ActionButton } from "@/components/site/ActionButton";
import { Img } from "@/components/site/Img";
import { ReviewStatus } from "@/generated/prisma/enums";
import { requireStaffPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { moderateReview } from "@/server/actions/admin";
export const metadata = { title: "Reviews" };
const SIZE = 20, LABEL = { PENDING: "Waiting", APPROVED: "Published", REJECTED: "Rejected" };
export default async function Reviews({ searchParams }: Query) {
  await requireStaffPage("reviews");
  const sp = await searchParams, page = pageNo(sp.page), raw = one(sp.status) || "PENDING", status = (raw in ReviewStatus ? raw : "PENDING") as ReviewStatus;
  const [rows, counts, { hours }] = await Promise.all([db.review.findMany({ where: { status }, orderBy: { createdAt: "desc" }, take: SIZE, skip: (page - 1) * SIZE, include: { product: { select: { name: true } }, user: { select: { email: true } } } }), db.review.groupBy({ by: ["status"], _count: true }), getSettings()]);
  const n = (s: string) => counts.find((c) => c.status === s)?._count ?? 0;
  return (
    <>
      <Head title="Reviews" /><Tabs active={status} href={(v) => `/admin/reviews?status=${v}`} items={Object.entries(LABEL).map(([v, l]) => ({ v, l, n: n(v) }))} />
      {rows.length ? <ul className="grid gap-4">{rows.map((r) => <li key={r.id} className="panel grid gap-5 md:grid-cols-[1fr_auto]"><div className="flex gap-5">{r.image && <Img url={r.image} alt="Photo with this review" sizes="8rem" className="h-32 w-28 shrink-0 object-cover" />}<div><p className="text-lg font-extrabold">{r.rating} out of 5, {r.product?.name ?? "the restaurant overall"}</p><p className="reading my-2 whitespace-pre-line !text-lg">{r.body}</p><p>{r.displayName}, {r.user.email}. {when(r.createdAt, hours.timezone)}. {r.verified && <Pill s="APPROVED">Verified purchase</Pill>}</p></div></div>
        <div className="flex flex-wrap content-start gap-2 md:w-32 md:flex-col">{r.status !== "APPROVED" && <ActionButton action={moderateReview.bind(null, r.id, "APPROVED")}>Publish</ActionButton>}{r.status !== "REJECTED" && <ActionButton action={moderateReview.bind(null, r.id, "REJECTED")} className="btn btn-line btn-sm">Reject</ActionButton>}<ActionButton action={moderateReview.bind(null, r.id, "DELETE")} confirm="Delete this review for good?" className="btn btn-line btn-sm">Delete</ActionButton></div></li>)}</ul> : <Empty>{status === "PENDING" ? "Nothing waiting to be checked." : "None here."}</Empty>}
      <Pager page={page} total={n(status)} size={SIZE} href={(p) => `/admin/reviews?status=${status}&page=${p}`} />
    </>
  );
}
