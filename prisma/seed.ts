/**
 * Seeds the database with categories, the generated product catalog,
 * demo users, coupons and some back-office records.
 *
 *   npm run db:seed
 *   SEED_LIMIT=20 npm run db:seed     # only 20 products per subcategory (faster)
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { CATALOG } from "../src/data/catalog/generated";
import type { CatalogProduct } from "../src/data/catalog/types";

const db = new PrismaClient();
const LIMIT = Number(process.env.SEED_LIMIT ?? Infinity);
const BATCH = 25;

async function seedUsers() {
  const adminPassword = await bcrypt.hash("Admin@12345", 12);
  const customerPassword = await bcrypt.hash("Customer@123", 12);
  await db.user.upsert({
    where: { email: "admin@shopverse.dev" },
    update: {},
    create: { email: "admin@shopverse.dev", name: "Store Admin", role: "ADMIN", passwordHash: adminPassword },
  });
  await db.user.upsert({
    where: { email: "staff@shopverse.dev" },
    update: {},
    create: { email: "staff@shopverse.dev", name: "Support Staff", role: "STAFF", passwordHash: adminPassword },
  });
  await db.user.upsert({
    where: { email: "priya@example.com" },
    update: {},
    create: {
      email: "priya@example.com",
      name: "Priya Sharma",
      passwordHash: customerPassword,
      phone: "9876543210",
      addresses: {
        create: {
          fullName: "Priya Sharma",
          line1: "12, MG Road",
          line2: "Near Metro Station",
          city: "Bengaluru",
          state: "Karnataka",
          postalCode: "560001",
          phone: "9876543210",
          isDefault: true,
        },
      },
    },
  });
}

async function seedCoupons() {
  const coupons = [
    { code: "WELCOME10", type: "PERCENT" as const, value: 10, minOrderCents: 0, maxDiscountCents: 50_000 },
    { code: "FLAT200", type: "FIXED" as const, value: 20_000, minOrderCents: 149_900 },
    { code: "FREESHIP", type: "FREE_SHIPPING" as const, value: 0, minOrderCents: 0 },
    { code: "DIWALI25", type: "PERCENT" as const, value: 25, minOrderCents: 299_900, maxDiscountCents: 150_000, usageLimit: 1000 },
  ];
  for (const c of coupons) {
    await db.coupon.upsert({ where: { code: c.code }, update: {}, create: c });
  }
}

async function upsertProduct(p: CatalogProduct, categoryId: string) {
  const existing = await db.product.findUnique({ where: { sku: p.sku }, select: { id: true } });
  if (existing) return false;
  await db.product.create({
    data: {
      sku: p.sku,
      slug: p.slug,
      name: p.name,
      brand: p.brand,
      description: p.description,
      priceCents: p.priceCents,
      mrpCents: p.mrpCents,
      stock: p.stock,
      ratingAvg: p.ratingAvg,
      ratingCount: p.ratingCount,
      isFeatured: p.isFeatured,
      tags: p.tags,
      categoryId,
      images: { create: p.images.map((img, i) => ({ ...img, position: i })) },
      specs: { create: p.specs },
      variants: { create: p.variants },
    },
  });
  return true;
}

async function seedCatalog() {
  let created = 0;
  let deptOrder = 0;
  for (const dept of CATALOG) {
    const parent = await db.category.upsert({
      where: { slug: dept.slug },
      update: { name: dept.name, description: dept.description, sortOrder: deptOrder },
      create: { slug: dept.slug, name: dept.name, description: dept.description, sortOrder: deptOrder },
    });
    deptOrder++;

    let subOrder = 0;
    for (const subRef of dept.subcategories) {
      const sub = await subRef.load();
      const category = await db.category.upsert({
        where: { slug: sub.slug },
        update: { name: sub.name, description: sub.description, parentId: parent.id, sortOrder: subOrder },
        create: { slug: sub.slug, name: sub.name, description: sub.description, parentId: parent.id, sortOrder: subOrder },
      });
      subOrder++;

      const products = sub.products.slice(0, LIMIT);
      for (let i = 0; i < products.length; i += BATCH) {
        const results = await Promise.all(products.slice(i, i + BATCH).map((p) => upsertProduct(p, category.id)));
        created += results.filter(Boolean).length;
      }
      console.log(`  ✓ ${dept.name} › ${sub.name}: ${products.length} products`);
    }
  }
  return created;
}

async function seedBackOffice() {
  await db.warehouse.upsert({
    where: { code: "blr-01" },
    update: {},
    create: {
      name: "Bengaluru FC",
      code: "blr-01",
      addressLine: "Plot 42, KIADB Industrial Area",
      city: "Bengaluru",
      state: "Karnataka",
      postalCode: "562149",
      capacityUnits: 250000,
      isActive: true,
    },
  });
  await db.warehouse.upsert({
    where: { code: "del-01" },
    update: {},
    create: {
      name: "Delhi NCR FC",
      code: "del-01",
      addressLine: "Sector 37, Bilaspur",
      city: "Gurugram",
      state: "Haryana",
      postalCode: "122413",
      capacityUnits: 400000,
      isActive: true,
    },
  });
  const faqs = [
    { question: "How long does delivery take?", answer: "Most orders arrive in 2–5 business days.", topic: "SHIPPING", sortOrder: 1 },
    { question: "How do I return an item?", answer: "Go to My orders, open the order and choose Return within 7 days of delivery.", topic: "RETURNS", sortOrder: 2 },
    { question: "Which payment methods do you accept?", answer: "UPI, credit and debit cards, net banking and cash on delivery.", topic: "PAYMENTS", sortOrder: 3 },
  ];
  if ((await db.faq.count()) === 0) {
    await db.faq.createMany({ data: faqs.map((f) => ({ ...f, isPublished: true })) });
  }
  await db.currency.upsert({
    where: { code: "INR" },
    update: {},
    create: { code: "INR", name: "Indian Rupee", symbol: "₹", rateToInr: 1, isEnabled: true },
  });
}

async function main() {
  console.log("Seeding users and coupons…");
  await seedUsers();
  await seedCoupons();
  console.log("Seeding catalog…");
  const created = await seedCatalog();
  console.log("Seeding back-office data…");
  await seedBackOffice();
  console.log(`Done. Created ${created} new products.`);
  console.log("Admin login:    admin@shopverse.dev / Admin@12345");
  console.log("Customer login: priya@example.com / Customer@123");
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
