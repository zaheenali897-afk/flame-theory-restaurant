import { redirect } from "next/navigation";
import { SignupForm } from "@/components/site/AuthForms";
import { Shell } from "@/components/site/Shell";
import { getUser } from "@/lib/auth";
export const metadata = { title: "Create an account" };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  if (await getUser()) redirect("/account");
  const { next } = await searchParams;
  return <Shell narrow title="Create an account" intro="Save your details, follow orders and manage bookings."><SignupForm next={typeof next === "string" ? next : ""} /></Shell>;
}
