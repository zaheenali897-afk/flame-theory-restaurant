import { redirect } from "next/navigation";
import { LoginForm } from "@/components/site/AuthForms";
import { Shell } from "@/components/site/Shell";
import { getUser } from "@/lib/auth";
import { isStaff } from "@/lib/permissions";
export const metadata = { title: "Log in", robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await getUser();
  if (user) redirect(isStaff(user.role) ? "/admin" : "/account");
  const { next } = await searchParams;
  return <Shell narrow title="Log in"><LoginForm next={typeof next === "string" ? next : ""} /></Shell>;
}
