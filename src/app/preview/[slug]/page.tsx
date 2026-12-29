import { notFound } from "next/navigation";
import { Preview } from "@/components/editor/Preview";
import { CartProvider } from "@/components/site/Cart";
import { requireStaffPage } from "@/lib/auth";
import { getSiteData } from "@/lib/catalog";
import { getDraft } from "@/lib/cms/server";
export const metadata = { title: "Preview", robots: { index: false } };
/** The unpublished draft, for staff who can edit content. Shown inside the editor and in its own tab. */
export default async function PreviewPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireStaffPage("content");
  const [draft, data] = await Promise.all([getDraft((await params).slug), getSiteData()]);
  if (!draft) notFound();
  return <CartProvider><main><Preview initial={draft.sections} data={data} /></main></CartProvider>;
}
