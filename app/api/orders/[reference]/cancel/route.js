import { NextResponse } from "next/server";
import { cancelOrder } from "@/lib/maxummart";
import { addOrderStatusHistory, findOrderByReference, logMaxMartCall, upsertOrder } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";

export async function POST(_req, { params }) {
  const { admin, response } = await requireAdmin();
  if (response) return response;

  try {
    const { reference } = await params;
    const existing = await findOrderByReference(reference);
    if (!existing) {
      return NextResponse.json({ ok: false, error: "Order not found" }, { status: 404 });
    }

    const target = existing.maxum?.order_number || existing.reference;
    const remote = await cancelOrder(target);

    await upsertOrder({
      ...existing,
      orderStatus: "Cancelled",
      maxum: {
        ...existing.maxum,
        status: remote.status || "cancelled",
        last_error: null,
        updated_at: new Date().toISOString(),
      },
    });

    const updated = await addOrderStatusHistory(reference, {
      status: "Cancelled",
      source: "admin",
      note: "Cancelled via Maxum Mart API",
      changedBy: admin.email,
    });

    await logMaxMartCall({
      order_reference: reference,
      action: `POST /orders/${target}/cancel`,
      response_status: 200,
      response_body: remote,
      success: true,
    });

    return NextResponse.json({ ok: true, order: updated });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || "Order cancellation failed" },
      { status: err.status || 500 }
    );
  }
}
