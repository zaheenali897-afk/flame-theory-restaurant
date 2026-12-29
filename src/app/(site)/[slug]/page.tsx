import { notFound } from "next/navigation";
import { CmsPage, cmsMetadata } from "@/components/cms/CmsPage";
import { PAGE_PATHS } from "@/lib/cms/server";

type P = { params: Promise<{ slug: string }> };
const known = (slug: string) => slug !== "home" && Object.hasOwn(PAGE_PATHS, slug);
/** The built-in pages: about, story, contact, reservations, reviews, privacy, terms and refunds. */
export const generateMetadata = async ({ params }: P) => { const { slug } = await params; return known(slug) ? cmsMetadata(slug) : {}; };
export default async function BuiltInPage({ params }: P) {
  const { slug } = await params;
  if (!known(slug)) notFound();
  return <CmsPage slug={slug} />;
}
