import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { findOrdersByUserId } from "@/lib/db";

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const orders = await findOrdersByUserId(user.id);
  return NextResponse.json({ ok: true, orders });
}
