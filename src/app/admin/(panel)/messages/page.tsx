import { Empty, Head, one, Tabs, when, type Query } from "@/components/admin/ui";
import { ActionButton } from "@/components/site/ActionButton";
import { requireStaffPage } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { deleteMessage, markMessage } from "@/server/actions/admin";
export const metadata = { title: "Messages" };
export default async function Messages({ searchParams }: Query) {
  await requireStaffPage("customers");
  const view = one((await searchParams).view) || "inbox";
  const [rows, subs, { hours }] = await Promise.all([db.contactMessage.findMany({ orderBy: [{ readAt: { sort: "desc", nulls: "first" } }, { createdAt: "desc" }], take: 100 }), db.subscriber.findMany({ orderBy: { createdAt: "desc" } }), getSettings()]);
  return (
    <>
      <Head title="Messages" /><Tabs active={view} href={(v) => `/admin/messages?view=${v}`} items={[{ v: "inbox", l: "Inbox", n: rows.filter((r) => !r.readAt).length }, { v: "subscribers", l: "Newsletter list", n: subs.length }]} />
      {view === "subscribers" ? (subs.length ? <label className="field"><span>Copy these into your email tool</span><textarea readOnly className="input !min-h-80" value={subs.map((s) => s.email).join("\n")} /></label> : <Empty>No one has signed up yet.</Empty>)
        : rows.length ? <ul className="grid gap-4">{rows.map((m) => <li key={m.id} className={`panel ${m.readAt ? "" : "border-l-4 !border-l-tomato"}`}><p className="text-lg font-extrabold">{m.subject || "No subject"}</p><p>{m.name}, <a className="link" href={`mailto:${m.email}`}>{m.email}</a>. {when(m.createdAt, hours.timezone)}</p><p className="reading my-3 whitespace-pre-line !text-lg">{m.body}</p><div className="flex gap-2"><a className="btn btn-sm" href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || "your message"}`)}`}>Reply by email</a><ActionButton action={markMessage.bind(null, m.id, !m.readAt)} className="btn btn-line btn-sm">{m.readAt ? "Mark unread" : "Mark read"}</ActionButton><ActionButton action={deleteMessage.bind(null, m.id)} confirm="Delete this message?" className="btn btn-line btn-sm">Delete</ActionButton></div></li>)}</ul> : <Empty>No messages yet.</Empty>}
    </>
  );
}
