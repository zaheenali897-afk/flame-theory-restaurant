import Link from "next/link";
import { SetupForm } from "@/components/site/AuthForms";
import { Shell } from "@/components/site/Shell";
import { db } from "@/lib/db";
export const metadata = { title: "Set up the admin", robots: { index: false } };
export default async function Page() {
  const taken = await db.user.count({ where: { role: "OWNER" } });
  return <main><Shell narrow title="Set up the admin">{taken ? <><p className="reading mb-6">This restaurant already has an owner.</p><Link href="/login?next=/admin" className="btn">Log in</Link></> : <SetupForm />}</Shell></main>;
}
