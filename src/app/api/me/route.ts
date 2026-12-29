import { getUser } from "@/lib/auth";
import { cartView } from "@/lib/cart";
import { isStaff } from "@/lib/permissions";

export async function GET() {
  const [user, cart] = await Promise.all([getUser(), cartView()]);
  return Response.json({ user: user && { name: user.profile?.name ?? "", staff: isStaff(user.role) }, cart }, { headers: { "Cache-Control": "private, no-store" } });
}
