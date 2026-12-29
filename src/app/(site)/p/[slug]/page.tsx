import { redirect } from "next/navigation";
import { CmsPage, cmsMetadata } from "@/components/cms/CmsPage";
import { PAGE_PATHS } from "@/lib/cms/server";

type P = { params: Promise<{ slug: string }> };
export const generateMetadata = async ({ params }: P) => cmsMetadata((await params).slug);
export default async function CustomPage({ params }: P) {
  const { slug } = await params;
  if (Object.hasOwn(PAGE_PATHS, slug)) redirect(PAGE_PATHS[slug]);
  return <CmsPage slug={slug} />;
}
