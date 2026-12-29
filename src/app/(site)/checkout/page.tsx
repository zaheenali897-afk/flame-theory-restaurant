import { Checkout } from "@/components/shop/Checkout";
import { Shell } from "@/components/site/Shell";
import { getUser } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
export const metadata = { title: "Checkout", robots: { index: false } };
export default async function Page() {
  const [user, { ordering }] = await Promise.all([getUser(), getSettings()]), p = user?.profile;
  return <Shell title="Checkout"><Checkout ordering={ordering} prefill={user && { email: user.email, name: p?.name ?? "", phone: p?.phone ?? "", address: p?.address ?? "", city: p?.city ?? "", postcode: p?.postcode ?? "" }} /></Shell>;
}
