import { connection } from "next/server";

export async function GET() {
  await connection();

  try {
    await import("node:process");

    return Response.json({
      success: true,
      message: "Node process import successful",
    });
  } catch (error) {
    console.error("Runtime diagnostic failed:", error);

    return Response.json(
      {
        success: false,
        message: "Node process import failed",
      },
      { status: 500 },
    );
  }
}