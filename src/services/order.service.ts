import type { OrderStatus, Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { AppError, NotFoundError, OutOfStockError, ValidationError } from "@/lib/errors";
import { storeConfig } from "@/lib/config";
import { priceCart } from "@/lib/pricing";
import { orderNumber } from "@/lib/slug";
import { getPaymentProvider, type PaymentMethod } from "@/lib/payments";
import { cartLines, getOrCreateCart, loadCoupon } from "./cart.service";
import type { z } from "zod";
import type { addressSchema } from "@/lib/validators";

type AddressInput = z.infer<typeof addressSchema>;

/** Allowed order status transitions for staff updates. */
export const ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["PAID", "PROCESSING", "CANCELLED"],
  PAID: ["PROCESSING", "CANCELLED", "REFUNDED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: ["REFUNDED"],
  CANCELLED: [],
  REFUNDED: [],
};

export function canTransition(from: OrderStatus, to: OrderStatus): boolean {
  return ORDER_TRANSITIONS[from].includes(to);
}

export async function placeOrder(
  user: { id: string; email: string },
  address: AddressInput,
  paymentMethod: PaymentMethod,
) {
  const cart = await getOrCreateCart(user.id);
  if (cart.items.length === 0) throw new ValidationError("Your cart is empty");

  const lines = cartLines(cart);
  if (lines.length !== cart.items.length) {
    throw new ValidationError("Some items in your cart are no longer available. Please review your cart.");
  }
  const coupon = await loadCoupon(cart.couponCode);
  const pricing = priceCart(lines, storeConfig, coupon);

  const order = await db.$transaction(async (tx) => {
    // Reserve stock atomically: decrement only if enough stock remains.
    for (const item of cart.items) {
      if (item.variantId) {
        const res = await tx.productVariant.updateMany({
          where: { id: item.variantId, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        });
        if (res.count === 0) throw new OutOfStockError(item.product.name, item.variant?.stock ?? 0);
      }
      const res = await tx.product.updateMany({
        where: { id: item.productId, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      });
      if (res.count === 0) throw new OutOfStockError(item.product.name, item.product.stock);
    }

    if (pricing.couponCode) {
      await tx.coupon.update({
        where: { code: pricing.couponCode },
        data: { usedCount: { increment: 1 } },
      });
    }

    const created = await tx.order.create({
      data: {
        number: orderNumber(),
        userId: user.id,
        subtotalCents: pricing.subtotalCents,
        discountCents: pricing.discountCents,
        shippingCents: pricing.shippingCents,
        taxCents: pricing.taxCents,
        totalCents: pricing.totalCents,
        couponCode: pricing.couponCode,
        shippingName: address.fullName,
        shippingLine1: address.line1,
        shippingLine2: address.line2 || null,
        shippingCity: address.city,
        shippingState: address.state,
        shippingPostal: address.postalCode,
        shippingCountry: address.country,
        shippingPhone: address.phone,
        items: {
          create: lines.map((l) => ({
            productId: l.productId,
            variantId: l.variantId ?? null,
            name: l.name,
            unitPriceCents: l.unitPriceCents,
            quantity: l.quantity,
          })),
        },
      },
    });

    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    await tx.cart.update({ where: { id: cart.id }, data: { couponCode: null } });
    return created;
  });

  const provider = getPaymentProvider();
  const payment = await provider.createPayment({
    orderId: order.id,
    orderNumber: order.number,
    amountCents: order.totalCents,
    currency: storeConfig.currency,
    method: paymentMethod,
    customerEmail: user.email,
  });

  await db.payment.create({
    data: {
      orderId: order.id,
      provider: provider.name,
      providerRef: payment.providerRef,
      amountCents: order.totalCents,
      status: payment.status,
    },
  });

  if (payment.status === "CAPTURED" || payment.status === "AUTHORIZED") {
    await db.order.update({ where: { id: order.id }, data: { status: "PAID" } });
  } else if (payment.status === "FAILED") {
    await cancelOrder(order.id, "payment_failed");
    throw new AppError("Payment failed. You have not been charged.", 402, "PAYMENT_FAILED");
  }

  return { orderId: order.id, number: order.number, redirectUrl: payment.redirectUrl ?? null };
}

/** Cancels an order and returns its stock to inventory. */
export async function cancelOrder(orderId: string, _reason = "customer_request") {
  return db.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id: orderId }, include: { items: true } });
    if (!order) throw new NotFoundError("Order");
    if (!canTransition(order.status, "CANCELLED")) {
      throw new ValidationError(`An order that is ${order.status.toLowerCase()} cannot be cancelled`);
    }
    for (const item of order.items) {
      await tx.product.update({ where: { id: item.productId }, data: { stock: { increment: item.quantity } } });
      if (item.variantId) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        });
      }
    }
    return tx.order.update({ where: { id: orderId }, data: { status: "CANCELLED" } });
  });
}

export async function listOrdersForUser(userId: string, page = 1, pageSize = 10) {
  const where = { userId };
  const [items, total] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { items: true },
    }),
    db.order.count({ where }),
  ]);
  return { items, total, page, pageSize, totalPages: Math.max(Math.ceil(total / pageSize), 1) };
}

export async function getOrderForUser(orderId: string, userId: string, isStaff = false) {
  const order = await db.order.findUnique({
    where: { id: orderId },
    include: {
      items: { include: { product: { select: { slug: true, images: { take: 1 } } } } },
      payment: true,
      user: { select: { name: true, email: true } },
    },
  });
  if (!order || (!isStaff && order.userId !== userId)) throw new NotFoundError("Order");
  return order;
}

export async function listAllOrders(params: { page: number; pageSize: number; status?: OrderStatus; q?: string }) {
  const where: Prisma.OrderWhereInput = {};
  if (params.status) where.status = params.status;
  if (params.q) {
    where.OR = [
      { number: { contains: params.q, mode: "insensitive" } },
      { user: { email: { contains: params.q, mode: "insensitive" } } },
    ];
  }
  const [items, total] = await Promise.all([
    db.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
      include: { user: { select: { name: true, email: true } }, payment: { select: { status: true } } },
    }),
    db.order.count({ where }),
  ]);
  return { items, total, page: params.page, pageSize: params.pageSize, totalPages: Math.max(Math.ceil(total / params.pageSize), 1) };
}

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  if (status === "CANCELLED") return cancelOrder(orderId, "staff");
  const order = await db.order.findUnique({ where: { id: orderId }, include: { payment: true } });
  if (!order) throw new NotFoundError("Order");
  if (!canTransition(order.status, status)) {
    throw new ValidationError(`Cannot move an order from ${order.status} to ${status}`);
  }
  if (status === "REFUNDED" && order.payment?.providerRef) {
    const res = await getPaymentProvider().refund(order.payment.providerRef, order.totalCents);
    if (!res.ok) throw new AppError("Refund failed at payment provider", 502, "REFUND_FAILED");
    await db.payment.update({ where: { id: order.payment.id }, data: { status: "REFUNDED" } });
  }
  return db.order.update({ where: { id: orderId }, data: { status } });
}

export async function markPaymentFromWebhook(providerRef: string, status: "CAPTURED" | "FAILED") {
  const payment = await db.payment.findUnique({ where: { providerRef } });
  if (!payment) throw new NotFoundError("Payment");
  if (payment.status === status) return payment; // idempotent
  await db.payment.update({ where: { id: payment.id }, data: { status } });
  if (status === "CAPTURED") {
    await db.order.update({ where: { id: payment.orderId }, data: { status: "PAID" } });
  } else {
    await cancelOrder(payment.orderId, "payment_failed");
  }
  return payment;
}
