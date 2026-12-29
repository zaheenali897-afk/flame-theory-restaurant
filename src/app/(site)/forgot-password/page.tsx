import { ForgotForm } from "@/components/site/AuthForms";
import { Shell } from "@/components/site/Shell";
import { getSettings } from "@/lib/settings";
export const metadata = { title: "Reset your password", robots: { index: false } };
export default async function Page() { const { contact } = await getSettings(); return <Shell narrow title="Reset your password"><ForgotForm contact={contact.email || contact.phone} /></Shell>; }
