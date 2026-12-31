import { NextResponse } from "next/server";
import { ping } from "@/lib/maxummart";

export async function GET() {
  try {
    const result = await ping();
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { ok: false, connected: false, error: err.message || "Ping failed" },
      { status: err.status || 500 }
    );
  }
}
