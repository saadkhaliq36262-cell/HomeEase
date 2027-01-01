import { NextResponse } from "next/server";
import { getOrder } from "@/lib/maxummart";
import { findOrderByReference, logMaxMartCall, upsertOrder } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";

export async function POST(_req, { params }) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const { reference } = await params;
    const existing = await findOrderByReference(reference);
    if (!existing) {
      return NextResponse.json({ ok: false, error: "Order not found" }, { status: 404 });
    }

    const lookup = existing.maxum?.order_number || existing.reference;
    const remote = await getOrder(lookup);

    const updated = await upsertOrder({
      ...existing,
      maxum: {
        ...existing.maxum,
        submitted: true,
        submissionStatus: "submitted",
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
    });

    await logMaxMartCall({
      order_reference: reference,
      action: `GET /orders/${lookup}`,
      response_status: 200,
      response_body: remote,
      success: true,
    });

    return NextResponse.json({ ok: true, order: updated });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || "Failed to sync order" },
      { status: err.status || 500 }
    );
  }
}
