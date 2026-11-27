import { z } from "zod";

/** Query-string schema shared by every generated admin list endpoint. */
export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(25),
  q: z.string().trim().max(100).optional(),
  sort: z.string().trim().max(60).optional(),
  direction: z.enum(["asc", "desc"]).optional(),
});

export type ListQuery = z.infer<typeof listQuerySchema>;
