import { TrackLookup } from "@/components/shop/TrackLookup";
import { Shell } from "@/components/site/Shell";
export const metadata = { title: "Track an order" };
export default function Page() { return <Shell narrow title="Track an order" intro="Use the order number from your confirmation."><TrackLookup /></Shell>; }
