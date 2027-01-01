import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { listMaxMartLogs } from "@/lib/db";

export async function GET() {
  const { response } = await requireAdmin();
  if (response) return response;
  const logs = await listMaxMartLogs(50);
  return NextResponse.json({ ok: true, logs });
}
