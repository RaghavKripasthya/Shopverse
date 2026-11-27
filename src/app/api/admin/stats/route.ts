import { z } from "zod";
import { handler, json, parseQuery } from "@/lib/http";
import { requireStaff } from "@/lib/session";
import { dailyRevenue, dashboardStats } from "@/services/stats.service";

export const dynamic = "force-dynamic";

export const GET = handler(async (req: Request) => {
  await requireStaff();
  const { days } = parseQuery(req, z.object({ days: z.coerce.number().int().min(1).max(365).default(30) }));
  const [stats, daily] = await Promise.all([dashboardStats(days), dailyRevenue(Math.min(days, 60))]);
  return json({ stats, daily });
});
