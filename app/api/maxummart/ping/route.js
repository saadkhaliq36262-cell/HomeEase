import { NextResponse } from "next/server";
import { ping } from "@/lib/maxummart";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  const { response } = await requireAdmin();
  if (response) return response;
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
