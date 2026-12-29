import { MediaLibrary } from "@/components/admin/MediaLibrary";
import { Head } from "@/components/admin/ui";
import { requireStaffPage } from "@/lib/auth";
export const metadata = { title: "Images" };
export default async function Page() { await requireStaffPage("media"); return <><Head title="Images" /><MediaLibrary /></>; }
