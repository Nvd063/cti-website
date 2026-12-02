import { connection } from "next/server";
import { db } from "@/lib/db";

export async function GET() {
  await connection();

  try {
    await db.query("SELECT 1");

    return Response.json({
      success: true,
      message: "MySQL connection successful",
    });
  } catch (error) {
    console.error("MySQL connection failed:", error);

    return Response.json(
      {
        success: false,
        message: "Database connection failed",
      },
      { status: 500 },
    );
  }
}