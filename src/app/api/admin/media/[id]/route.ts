
import { NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2";

import { getDb } from "@/lib/db";

interface MediaRow extends RowDataPacket {
  data: Buffer;
  mimeType: string;
}

export async function GET(
  _request: Request,
  { params }: {
    params: Promise<{ id: string }>;
  }
) {
  const { id } = await params;

  if (
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)
  ) {
    return new NextResponse("Not found", {
      status: 404,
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
      return new NextResponse("Not found", {
        status: 404,
      });
    }

    return new NextResponse(
      new Uint8Array(media.data),
      {
        headers: {
          "Content-Type": "image/webp",
          "Content-Length": String(media.data.length),
          "Cache-Control":
            "public, max-age=31536000, immutable",
          "X-Content-Type-Options": "nosniff",
        },
      }
    );
  } catch {
    return new NextResponse(
      "Unable to load image",
      { status: 500 }
    );
  }
}
