import { NextResponse } from "next/server";
import { cancelOrder } from "@/lib/maxummart";
import { findOrderByReference, upsertOrder } from "@/lib/db";

export async function POST(_req, { params }) {
  try {
    const { reference } = await params;
    const existing = findOrderByReference(reference);
    if (!existing) {
      return NextResponse.json({ ok: false, error: "Order not found" }, { status: 404 });
    }

    const target = existing.maxum?.order_number || existing.reference;
    const remote = await cancelOrder(target);

    const updated = {
      ...existing,
      maxum: {
        ...existing.maxum,
        status: remote.status || "cancelled",
        last_error: null,
        updated_at: new Date().toISOString(),
      },
    };
    upsertOrder(updated);

    return NextResponse.json({ ok: true, order: updated });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || "Order cancellation failed" },
      { status: err.status || 500 }
    );
  }
}
