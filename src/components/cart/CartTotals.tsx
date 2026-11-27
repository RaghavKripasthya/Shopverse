import { formatMoney } from "@/lib/money";
import type { PriceBreakdown } from "@/lib/pricing";

export function CartTotals({ pricing }: { pricing: PriceBreakdown }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 text-sm">
      <h2 className="mb-3 text-base font-semibold">Order summary</h2>
      <dl className="space-y-2">
        <Row label={`Subtotal (${pricing.itemCount} item${pricing.itemCount === 1 ? "" : "s"})`} value={formatMoney(pricing.subtotalCents)} />
        {pricing.discountCents > 0 && (
          <Row label={`Discount (${pricing.couponCode})`} value={`− ${formatMoney(pricing.discountCents)}`} className="text-green-700" />
        )}
        <Row label="Shipping" value={pricing.shippingCents === 0 ? "FREE" : formatMoney(pricing.shippingCents)} />
        <Row label="GST" value={formatMoney(pricing.taxCents)} />
        <div className="border-t border-gray-200 pt-2">
          <Row label="Total" value={formatMoney(pricing.totalCents)} className="text-base font-bold" />
        </div>
      </dl>
      {pricing.freeShippingRemainingCents > 0 && (
        <p className="mt-3 rounded-lg bg-brand-50 p-2 text-xs text-brand-800">
          Add {formatMoney(pricing.freeShippingRemainingCents)} more for free delivery.
        </p>
      )}
      {pricing.couponError && <p className="mt-2 text-xs text-red-600">{pricing.couponError}</p>}
    </div>
  );
}

function Row({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={`flex justify-between ${className ?? ""}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}
