import { ResetForm } from "@/components/site/AuthForms";
import { Shell } from "@/components/site/Shell";
export const metadata = { title: "Choose a new password", robots: { index: false }, referrer: "no-referrer" as const };
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) { const { token } = await searchParams; return <Shell narrow title="Choose a new password">{typeof token === "string" && token ? <ResetForm token={token} /> : <p className="reading">This link is incomplete. Open the full link you were given.</p>}</Shell>; }
