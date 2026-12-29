import { CartPage } from "@/components/shop/CartPage";
import { Shell } from "@/components/site/Shell";
export const metadata = { title: "Your order", robots: { index: false } };
export default function Page() { return <Shell title="Your order"><CartPage /></Shell>; }
