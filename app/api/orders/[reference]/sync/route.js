import { NextResponse } from "next/server";
import { getOrder } from "@/lib/maxummart";
import { findOrderByReference, upsertOrder } from "@/lib/db";

export async function POST(_req, { params }) {
  try {
    const { reference } = await params;
    const existing = findOrderByReference(reference);
    if (!existing) {
      return NextResponse.json({ ok: false, error: "Order not found" }, { status: 404 });
    }

    const lookup = existing.maxum?.order_number || existing.reference;
    const remote = await getOrder(lookup);

    const updated = {
      ...existing,
      maxum: {
        ...existing.maxum,
        submitted: true,
        mode: remote.mode || existing.maxum?.mode,
        order_number: remote.order_number || existing.maxum?.order_number,
        status: remote.status || existing.maxum?.status,
        advance: remote.advance || existing.maxum?.advance,
        courier: remote.courier ?? existing.maxum?.courier,
        tracking_number: remote.tracking_number ?? existing.maxum?.tracking_number,
        tracking_url: remote.tracking_url ?? existing.maxum?.tracking_url,
        last_error: null,
        updated_at: new Date().toISOString(),
      },
    };
    upsertOrder(updated);

    return NextResponse.json({ ok: true, order: updated });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || "Failed to sync order" },
      { status: err.status || 500 }
    );
  }
}
