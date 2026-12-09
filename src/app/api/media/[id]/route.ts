import "server-only";

import type { RowDataPacket } from "mysql2/promise";
import { getDb } from "@/lib/db";


interface MediaRow extends RowDataPacket {
  data: Buffer;
  mimeType: string;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  if (!id || id.length > 191) {
    return new Response("Invalid media ID", {
      status: 400,
    });
  }

  try {
    const [rows] = await getDb().execute<MediaRow[]>(
      `SELECT data, mimeType
       FROM MediaFile
       WHERE id = ?
       LIMIT 1`,
      [id]
    );

    const media = rows[0];

    if (!media) {
      return new Response("Image not found", {
        status: 404,
      });
    }

    const allowedTypes = [
      "image/webp",
      "image/jpeg",
      "image/png",
      "image/gif",
      "image/avif",
    ];

    if (!allowedTypes.includes(media.mimeType)) {
      return new Response("Unsupported image type", {
        status: 415,
      });
    }

    return new Response(new Uint8Array(media.data), {
      status: 200,
      headers: {
        "Content-Type": media.mimeType,
        "Content-Length": String(media.data.length),
        "Cache-Control": "public, max-age=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Media retrieval failed:", error);

    return new Response("Unable to load image", {
      status: 500,
    });
  }
}