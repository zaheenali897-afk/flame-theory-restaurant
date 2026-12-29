/** Pure price rules. The server is the only caller whose result is ever charged. */
export type PricedChoice = { id: string; name: string; priceDelta: number; available: boolean };
export type PricedGroup = { id: string; name: string; minSelect: number; maxSelect: number; choices: PricedChoice[] };
export type PricedProduct = { price: number; available: boolean; soldOut: boolean; optionGroups: PricedGroup[] };

export type LinePrice =
  | { ok: true; unitPrice: number; options: { group: string; name: string; priceDelta: number }[] }
  | { ok: false; error: string };

export function priceLine(product: PricedProduct, choiceIds: string[]): LinePrice {
  if (!product.available) return { ok: false, error: "This dish is not on the menu right now." };
  if (product.soldOut) return { ok: false, error: "This dish is sold out." };
  const wanted = new Set(choiceIds);
  if (wanted.size !== choiceIds.length) return { ok: false, error: "An option was selected twice." };
  let unitPrice = product.price;
  const options: { group: string; name: string; priceDelta: number }[] = [];
  for (const group of product.optionGroups) {
    const picked = group.choices.filter((c) => wanted.delete(c.id));
    const gone = picked.find((c) => !c.available);
    if (gone) return { ok: false, error: `${gone.name} is not available right now.` };
    if (picked.length < group.minSelect) return { ok: false, error: `Choose ${group.minSelect === 1 ? "an option" : `at least ${group.minSelect}`} for ${group.name}.` };
    if (picked.length > group.maxSelect) return { ok: false, error: `Choose up to ${group.maxSelect} for ${group.name}.` };
    for (const c of picked) {
      unitPrice += c.priceDelta;
      options.push({ group: group.name, name: c.name, priceDelta: c.priceDelta });
    }
  }
  if (wanted.size) return { ok: false, error: "That option is no longer offered for this dish." };
  return { ok: true, unitPrice: Math.max(0, unitPrice), options };
}

export type CouponRule = { code: string; percentOff: number | null; amountOff: number | null; minSubtotal: number; maxUses: number | null; uses: number; expiresAt: Date | null; active: boolean };

export function couponDiscount(coupon: CouponRule, subtotal: number, now = new Date()): number | null {
  if (!coupon.active || (coupon.expiresAt && coupon.expiresAt < now)) return null;
  if (coupon.maxUses !== null && coupon.uses >= coupon.maxUses) return null;
  if (subtotal < coupon.minSubtotal) return null;
  const off = coupon.percentOff ? Math.round((subtotal * coupon.percentOff) / 100) : (coupon.amountOff ?? 0);
  return Math.min(subtotal, off);
}

export type FeeRules = { deliveryFee: number; freeDeliveryOver: number; taxPercent: number; taxIncluded: boolean };

/** Tax applies to food after discount. When prices already include tax, it is shown but not added. */
export function orderTotals(subtotal: number, discount: number, delivery: boolean, rules: FeeRules) {
  const food = Math.max(0, subtotal - discount);
  const waived = rules.freeDeliveryOver > 0 && food >= rules.freeDeliveryOver;
  const deliveryFee = delivery && !waived ? rules.deliveryFee : 0;
  const tax = rules.taxIncluded ? Math.round(food - food / (1 + rules.taxPercent / 100)) : Math.round((food * rules.taxPercent) / 100);
  return { subtotal, discount, deliveryFee, tax, total: food + deliveryFee + (rules.taxIncluded ? 0 : tax) };
}
