import Link from "next/link";
import { NewPage } from "@/components/admin/NewPage";
import { Popup } from "@/components/admin/Popup";
import { Head, Pill, when } from "@/components/admin/ui";
import { ActionButton } from "@/components/site/ActionButton";
import { requireStaffPage } from "@/lib/auth";
import { pagePath } from "@/lib/cms/server";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { deletePage } from "@/server/actions/pages";
export const metadata = { title: "Pages" };
export default async function Pages() {
  await requireStaffPage("content");
  const [rows, { hours }] = await Promise.all([db.page.findMany({ orderBy: [{ system: "desc" }, { createdAt: "asc" }], include: { publishedRevision: { select: { number: true, createdAt: true } } } }), getSettings()]);
  return <><Head title="Pages"><Popup label="New page" title="New page" className="btn btn-sm"><NewPage /></Popup></Head><div className="overflow-x-auto"><table className="table"><thead><tr><th>Page</th><th>Address</th><th>Status</th><th>Last published</th><th><span className="sr-only">Actions</span></th></tr></thead><tbody>{rows.map((p) => <tr key={p.id}><td><Link href={`/admin/editor/${p.slug}`} className="link text-lg font-bold">{p.title}</Link></td><td>{pagePath(p.slug)}</td><td>{p.publishedRevision ? <Pill s="PAID">Live, version {p.publishedRevision.number}</Pill> : <Pill s="VOID">Draft only</Pill>}</td><td>{p.publishedRevision ? when(p.publishedRevision.createdAt, hours.timezone) : "Never"}</td><td><div className="flex justify-end gap-2"><Link href={`/admin/editor/${p.slug}`} className="btn btn-dark btn-sm">Edit</Link>{!p.system && <ActionButton action={deletePage.bind(null, p.id)} confirm={`Delete ${p.title} and its history?`} className="btn btn-line btn-sm">Delete</ActionButton>}</div></td></tr>)}</tbody></table></div></>;
}
