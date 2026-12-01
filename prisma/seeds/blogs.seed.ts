import type { Prisma } from "../../src/generated/prisma/client";
import {
  blogCategories,
  blogPosts,
} from "../../src/data/blogs";

export async function seedBlogs(db: Prisma.TransactionClient) {
  for (const category of blogCategories) {
    await db.blogCategory.upsert({
      where: { id: category.id },
      update: {},
      create: category,
    });
  }

  for (const post of blogPosts) {
    const {
      author,
      content,
      publishedAt,
      updatedAt,
      ...data
    } = post;

    await db.blogPost.upsert({
      where: { id: post.id },
      update: {},
      create: {
        ...data,

        authorName: author.name,
        authorDesignation: author.designation,
        authorImage: author.image,

        content: content.map((block) => ({
          id: block.id,
          type: block.type,
          ...(block.text !== undefined
            ? { text: block.text }
            : {}),
          ...(block.items !== undefined
            ? { items: block.items }
            : {}),
          ...(block.image !== undefined
            ? { image: block.image }
            : {}),
          ...(block.imageAlt !== undefined
            ? { imageAlt: block.imageAlt }
            : {}),
        })),

        publishedAt: new Date(publishedAt),
        updatedAt: new Date(updatedAt),
      },
    });
  }

  console.log("Blogs and categories seeded.");
}