import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { findOrderByReference, upsertOrder } from "@/lib/db";
import { getOrder } from "@/lib/maxummart";

export async function POST(_req, { params }) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { reference } = await params;
  const existing = await findOrderByReference(reference);
  if (!existing || existing.userId !== user.id) {
    return NextResponse.json({ ok: false, error: "Order not found." }, { status: 404 });
  }

  try {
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
    await upsertOrder(updated);
    return NextResponse.json({ ok: true, order: updated });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message || "Sync failed." }, { status: err.status || 500 });
  }
}
