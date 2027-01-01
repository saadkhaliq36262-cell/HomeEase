import { NextResponse } from "next/server";
import { getBalance } from "@/lib/maxummart";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  const { response } = await requireAdmin();
  if (response) return response;
  try {
    const balance = await getBalance();
    return NextResponse.json({ ok: true, balance });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || "Failed to fetch balance" },
      { status: err.status || 500 }
    );
  }
}
