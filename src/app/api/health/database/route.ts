import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (process.env.NODE_ENV !== "development") {
    return new NextResponse(null, { status: 404 });
  }

  try {
    await prisma.$queryRaw`SELECT 1`;

    const [products, services, blogs, admins] =
      await Promise.all([
        prisma.product.count(),
        prisma.service.count(),
        prisma.blogPost.count(),
        prisma.adminUser.count(),
      ]);

    return NextResponse.json({
      success: true,
      database: "connected",
      counts: {
        products,
        services,
        blogs,
        admins,
      },
    });
  } catch {
    return NextResponse.json(
      {
        success: false,
        database: "connection_failed",
      },
      { status: 503 }
    );
  }
}