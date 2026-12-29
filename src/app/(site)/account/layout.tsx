import { AccountNav } from "@/components/site/AccountNav";
import { LogoutButton } from "@/components/site/AuthForms";
import { Shell } from "@/components/site/Shell";
import { getUser } from "@/lib/auth";
export const metadata = { title: "Your account", robots: { index: false } };
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser(); // each page below sends visitors to log in, with the right way back
  return <Shell title={user?.profile?.name ? `Hello, ${user.profile.name.split(" ")[0]}` : "Your account"}><div className="mb-12 flex flex-wrap justify-between gap-4"><AccountNav /><LogoutButton /></div>{children}</Shell>;
}
