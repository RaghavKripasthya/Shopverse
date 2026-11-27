import { db } from "@/lib/db";

const PAID_STATUSES = ["PAID", "PROCESSING", "SHIPPED", "DELIVERED"] as const;

export async function dashboardStats(days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const [revenue, orderCount, customerCount, lowStock, recentOrders, byStatus, topItems] = await Promise.all([
    db.order.aggregate({
      where: { createdAt: { gte: since }, status: { in: [...PAID_STATUSES] } },
      _sum: { totalCents: true },
    }),
    db.order.count({ where: { createdAt: { gte: since } } }),
    db.user.count({ where: { role: "CUSTOMER", createdAt: { gte: since } } }),
    db.product.findMany({
      where: { isActive: true, stock: { lte: 5 } },
      select: { id: true, name: true, sku: true, stock: true },
      orderBy: { stock: "asc" },
      take: 10,
    }),
    db.order.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: { user: { select: { name: true, email: true } } },
    }),
    db.order.groupBy({ by: ["status"], _count: { _all: true } }),
    db.orderItem.groupBy({
      by: ["productId", "name"],
      where: { order: { createdAt: { gte: since }, status: { in: [...PAID_STATUSES] } } },
      _sum: { quantity: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
  ]);

  const revenueCents = revenue._sum.totalCents ?? 0;
  return {
    periodDays: days,
    revenueCents,
    orderCount,
    averageOrderCents: orderCount ? Math.round(revenueCents / orderCount) : 0,
    newCustomers: customerCount,
    lowStock,
    recentOrders,
    ordersByStatus: Object.fromEntries(byStatus.map((s) => [s.status, s._count._all])),
    topProducts: topItems.map((t) => ({ productId: t.productId, name: t.name, unitsSold: t._sum.quantity ?? 0 })),
  };
}

export async function dailyRevenue(days = 14) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const orders = await db.order.findMany({
    where: { createdAt: { gte: since }, status: { in: [...PAID_STATUSES] } },
    select: { createdAt: true, totalCents: true },
  });
  return bucketByDay(orders, days);
}

export function bucketByDay(
  orders: { createdAt: Date; totalCents: number }[],
  days: number,
  today: Date = new Date(),
): { date: string; revenueCents: number; orders: number }[] {
  const buckets = new Map<string, { revenueCents: number; orders: number }>();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - i);
    buckets.set(d.toISOString().slice(0, 10), { revenueCents: 0, orders: 0 });
  }
  for (const o of orders) {
    const key = o.createdAt.toISOString().slice(0, 10);
    const b = buckets.get(key);
    if (b) {
      b.revenueCents += o.totalCents;
      b.orders += 1;
    }
  }
  return Array.from(buckets.entries()).map(([date, v]) => ({ date, ...v }));
}
