import Link from "next/link";

export const Head = ({ title, children, back }: { title: string; children?: React.ReactNode; back?: { href: string; label: string } }) => <header className="mb-7">{back && <Link href={back.href} className="link mb-3 inline-block font-semibold">{back.label}</Link>}<div className="flex flex-wrap items-center justify-between gap-4"><h1>{title}</h1>{children && <div className="flex flex-wrap items-center gap-2">{children}</div>}</div></header>;

const DO = "bg-ember text-obsidian", ON = "bg-charcoal text-ivory", DONE = "bg-(--hover) text-ink", OFF = "text-ink shadow-[inset_0_0_0_1px_var(--line)]";
const TONE: Record<string, string> = { PENDING: DO, CONFIRMED: ON, PREPARING: ON, READY: ON, OUT_FOR_DELIVERY: ON, SEATED: ON, COMPLETED: DONE, APPROVED: DONE, PAID: DONE, CANCELLED: OFF, REJECTED: OFF, NO_SHOW: OFF, VOID: OFF, REFUNDED: OFF, UNPAID: "shadow-[inset_0_0_0_1px_currentColor]" };
export const Pill = ({ s, children }: { s: string; children: React.ReactNode }) => <span className={`inline-block whitespace-nowrap rounded-[3px] px-2.5 py-1 text-[0.86rem] font-semibold ${TONE[s] ?? "bg-(--hover)"}`}>{children}</span>;

export const Empty = ({ children }: { children: React.ReactNode }) => <p className="panel text-lg">{children}</p>;
export const Tabs = ({ items, active, href }: { items: { v: string; l: string; n?: number }[]; active: string; href: (v: string) => string }) => <nav aria-label="Filter" className="mb-5 flex flex-wrap gap-1.5">{items.map((i) => <Link key={i.v} href={href(i.v)} aria-current={active === i.v ? "page" : undefined} className="chip !min-h-10 !px-3 no-underline">{i.l}{i.n !== undefined && <span className="ml-2 font-normal tabular-nums">{i.n}</span>}</Link>)}</nav>;
export const Search = ({ q, label, hidden }: { q: string; label: string; hidden?: Record<string, string> }) => <form className="mb-5 flex max-w-lg gap-2">{Object.entries(hidden ?? {}).map(([k, v]) => v && <input key={k} type="hidden" name={k} value={v} />)}<input type="search" name="q" defaultValue={q} aria-label={label} placeholder={label} className="input" /><button className="btn btn-dark btn-sm">Search</button></form>;
export const Pager = ({ page, total, size, href }: { page: number; total: number; size: number; href: (p: number) => string }) => (total > size ? <nav aria-label="Pages" className="mt-6 flex items-center gap-3">{page > 1 && <Link href={href(page - 1)} className="btn btn-line btn-sm">Newer</Link>}<span>Page {page} of {Math.ceil(total / size)}</span>{page * size < total && <Link href={href(page + 1)} className="btn btn-line btn-sm">Older</Link>}</nav> : null);
export const when = (d: Date, timeZone: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone }).format(d);
export const one = (v: string | string[] | undefined) => (typeof v === "string" ? v.slice(0, 80) : "");
export const pageNo = (v: string | string[] | undefined) => Math.min(10000, Math.max(1, Math.floor(Number(one(v))) || 1));
export type Query = { searchParams: Promise<Record<string, string | string[] | undefined>> };
