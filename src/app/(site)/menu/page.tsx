import { CmsPage, cmsMetadata } from "@/components/cms/CmsPage";
export const generateMetadata = () => cmsMetadata("menu");
export default function MenuPage() { return <CmsPage slug="menu" />; }
