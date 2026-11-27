import { formatMoney } from "@/lib/money";

/** Dependency-free SVG bar chart for daily revenue. */
export function RevenueChart({ data }: { data: { date: string; revenueCents: number; orders: number }[] }) {
  const width = 700;
  const height = 200;
  const pad = { top: 10, right: 10, bottom: 24, left: 10 };
  const max = Math.max(...data.map((d) => d.revenueCents), 1);
  const barW = (width - pad.left - pad.right) / Math.max(data.length, 1);

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="h-52 w-full" role="img" aria-label="Daily revenue chart">
      {data.map((d, i) => {
        const h = ((height - pad.top - pad.bottom) * d.revenueCents) / max;
        const x = pad.left + i * barW + barW * 0.15;
        const y = height - pad.bottom - h;
        return (
          <g key={d.date}>
            <title>
              {d.date}: {formatMoney(d.revenueCents)} from {d.orders} orders
            </title>
            <rect x={x} y={y} width={barW * 0.7} height={Math.max(h, 1)} rx={4} className="fill-brand-500" />
            {i % 2 === 0 && (
              <text x={x + barW * 0.35} y={height - 6} textAnchor="middle" className="fill-gray-400 text-[10px]">
                {d.date.slice(5)}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
