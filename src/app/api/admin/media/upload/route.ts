
import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import sharp from "sharp";

import { getDb } from "@/lib/db";
import { getSessionAdmin } from "@/lib/session";
import { mediaConfig } from "@/config/media";

const config = mediaConfig.product;

export async function POST(request: NextRequest) {
  const admin = await getSessionAdmin();

  if (!admin) {
    return NextResponse.json(
      { message: "Unauthorized." },
      { status: 401 }
    );
  }

  const origin = request.headers.get("origin");
  const expectedOrigin =
    process.env.NODE_ENV === "production"
      ? process.env.AUTH_URL
      : request.nextUrl.origin;

  if (
    !origin ||
    !expectedOrigin ||
    origin !== new URL(expectedOrigin).origin
  ) {
    return NextResponse.json(
      { message: "Invalid request origin." },
      { status: 403 }
    );
  }

  const contentLength = Number(
    request.headers.get("content-length")
  );

  if (
    contentLength >
    config.maxUploadSize + 65536
  ) {
    return NextResponse.json(
      { message: "Image must be smaller than 5 MB." },
      { status: 413 }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { message: "Please select an image." },
        { status: 400 }
      );
    }

    if (
      !config.allowedTypes.some(
        (type) => type === file.type
      )
    ) {
      return NextResponse.json(
        { message: "Only JPG, PNG and WebP are supported." },
        { status: 400 }
      );
    }

    if (
      file.size === 0 ||
      file.size > config.maxUploadSize
    ) {
      return NextResponse.json(
        { message: "Maximum image size is 5 MB." },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(
      await file.arrayBuffer()
    );

    const processor = sharp(buffer, {
      limitInputPixels: 25000000,
      failOn: "error",
    });

    const metadata = await processor.metadata();

    if (
      !metadata.format ||
      !["jpeg", "png", "webp"].includes(metadata.format) ||
      (metadata.pages ?? 1) > 1
    ) {
      return NextResponse.json(
        { message: "Invalid or unsupported image." },
        { status: 400 }
      );
    }

    const optimized = await processor
      .rotate()
      .resize(config.width, config.height, {
        fit: "contain",
        background: {
          r: 255,
          g: 255,
          b: 255,
          alpha: 1,
        },
      })
      .webp({
        quality: config.quality,
        effort: 4,
      })
      .toBuffer();

    const id = randomUUID();
    const filename = `${id}.webp`;
    const url = `/api/media/${id}`;

    const db = await getDb().getConnection();

    try {
      await db.beginTransaction();

      await db.execute(
        `INSERT INTO MediaFile
          (id, data, mimeType, createdAt)
         VALUES (?, ?, 'image/webp', NOW(3))`,
        [id, optimized]
      );

      await db.execute(
        `INSERT INTO MediaAsset (
          id, filename, originalName, url,
          mimeType, size, width, height,
          folder, storageKey, createdAt, updatedAt
        ) VALUES (
          ?, ?, ?, ?, 'image/webp',
          ?, ?, ?, 'products', ?, NOW(3), NOW(3)
        )`,
        [
          id,
          filename,
          file.name.slice(0, 191),
          url,
          optimized.length,
          config.width,
          config.height,
          id,
        ]
      );

      await db.commit();
    } catch (error) {
      await db.rollback();
      throw error;
    } finally {
      db.release();
    }

    return NextResponse.json({
      success: true,
      url,
      filename,
      width: config.width,
      height: config.height,
      size: optimized.length,
    });
  } catch (error) {
    console.error("Media upload failed:", error);

    return NextResponse.json(
      { message: "Unable to process or upload image." },
      { status: 500 }
    );
  }
}
