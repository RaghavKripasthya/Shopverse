import { db } from "@/lib/db";
import { hashPassword, verifyPassword, type SessionPayload } from "@/lib/auth";
import { ConflictError, NotFoundError, UnauthorizedError } from "@/lib/errors";
import type { z } from "zod";
import type { addressSchema } from "@/lib/validators";

const publicUser = { id: true, email: true, name: true, role: true, phone: true, createdAt: true } as const;

export async function registerUser(input: { name: string; email: string; password: string }) {
  const existing = await db.user.findUnique({ where: { email: input.email } });
  if (existing) throw new ConflictError("An account with this email already exists");
  const passwordHash = await hashPassword(input.password);
  return db.user.create({
    data: { name: input.name, email: input.email, passwordHash },
    select: publicUser,
  });
}

export async function authenticate(email: string, password: string) {
  const user = await db.user.findUnique({ where: { email } });
  // Always run bcrypt to keep timing similar whether or not the user exists.
  const ok = await verifyPassword(password, user?.passwordHash ?? "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva");
  if (!user || !ok) throw new UnauthorizedError("Incorrect email or password");
  return user;
}

export function toSession(user: { id: string; email: string; name: string; role: SessionPayload["role"] }): SessionPayload {
  return { sub: user.id, email: user.email, name: user.name, role: user.role };
}

export async function getUserProfile(userId: string) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { ...publicUser, addresses: { orderBy: { isDefault: "desc" } } },
  });
  if (!user) throw new NotFoundError("User");
  return user;
}

export async function updateProfile(userId: string, data: { name?: string; phone?: string | null }) {
  return db.user.update({ where: { id: userId }, data, select: publicUser });
}

export async function changePassword(userId: string, current: string, next: string) {
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) throw new NotFoundError("User");
  if (!(await verifyPassword(current, user.passwordHash))) {
    throw new UnauthorizedError("Your current password is incorrect");
  }
  await db.user.update({ where: { id: userId }, data: { passwordHash: await hashPassword(next) } });
}

type AddressInput = z.infer<typeof addressSchema>;

export async function addAddress(userId: string, input: AddressInput, makeDefault = false) {
  const count = await db.address.count({ where: { userId } });
  const isDefault = makeDefault || count === 0;
  return db.$transaction(async (tx) => {
    if (isDefault) await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
    return tx.address.create({
      data: { ...input, line2: input.line2 || null, userId, isDefault },
    });
  });
}

export async function deleteAddress(userId: string, addressId: string) {
  const address = await db.address.findFirst({ where: { id: addressId, userId } });
  if (!address) throw new NotFoundError("Address");
  await db.address.delete({ where: { id: addressId } });
}

export async function listUsers(page = 1, pageSize = 20, q?: string) {
  const where = q
    ? { OR: [{ email: { contains: q, mode: "insensitive" as const } }, { name: { contains: q, mode: "insensitive" as const } }] }
    : {};
  const [items, total] = await Promise.all([
    db.user.findMany({
      where,
      select: { ...publicUser, _count: { select: { orders: true } } },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
    db.user.count({ where }),
  ]);
  return { items, total, page, pageSize, totalPages: Math.max(Math.ceil(total / pageSize), 1) };
}
