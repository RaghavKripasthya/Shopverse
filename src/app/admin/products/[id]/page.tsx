import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { ProductForm, type ProductFormValues } from "@/components/admin/ProductForm";

export const dynamic = "force-dynamic";

export default async function AdminProductEditPage({ params }: { params: { id: string } }) {
  const categories = await db.category.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });

  if (params.id === "new") {
    return (
      <div>
        <h1 className="mb-4 text-2xl font-bold">New product</h1>
        <ProductForm categories={categories} />
      </div>
    );
  }

  const product = await db.product.findUnique({
    where: { id: params.id },
    include: { images: { orderBy: { position: "asc" } }, specs: true },
  });
  if (!product) notFound();

  const initial: ProductFormValues = {
    name: product.name,
    brand: product.brand,
    sku: product.sku,
    description: product.description,
    price: product.priceCents / 100,
    mrp: product.mrpCents / 100,
    stock: product.stock,
    categoryId: product.categoryId,
    tags: product.tags.join(", "),
    isActive: product.isActive,
    isFeatured: product.isFeatured,
    images: product.images.map((i) => i.url).join("\n"),
    specs: product.specs.map((s) => `${s.key}: ${s.value}`).join("\n"),
  };

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Edit product</h1>
      <ProductForm categories={categories} productId={product.id} initial={initial} />
    </div>
  );
}
