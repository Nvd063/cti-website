import type { Prisma } from "../../src/generated/prisma/client";
import {
  products,
  productCategories,
} from "../../src/data/products";

export async function seedProducts(db: Prisma.TransactionClient) {
  for (const category of productCategories) {
    await db.productCategory.upsert({
      where: { id: category.id },
      update: {},
      create: category,
    });
  }

  for (const product of products) {
    const {
      gallery,
      features,
      specifications,
      ...data
    } = product;

    await db.product.upsert({
      where: { id: product.id },
      update: {},
      create: {
        ...data,
        gallery: gallery ?? [],
        features: features ?? [],
        specifications:
          specifications?.map(({ label, value }) => ({
            label,
            value,
          })) ?? [],
      },
    });
  }

  console.log("Products and categories seeded.");
}