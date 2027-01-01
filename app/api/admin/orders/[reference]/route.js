import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { addOrderStatusHistory, findOrderByReference, logMaxMartCall, upsertOrder } from "@/lib/db";
import { createOrder } from "@/lib/maxummart";
import { sendCustomerOrderEmail } from "@/lib/email";

const ALLOWED_STATUSES = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
  "Returned",
];

export async function PATCH(req, { params }) {
  const { admin, response } = await requireAdmin();
  if (response) return response;

  try {
    const { reference } = await params;
    const body = await req.json();
    const status = String(body?.orderStatus || "").trim();
    const paymentStatus = body?.paymentStatus ? String(body.paymentStatus).trim() : undefined;
    const note = String(body?.note || "").trim();

    if (!ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json({ ok: false, error: "Invalid order status." }, { status: 422 });
    }

    const updated = await addOrderStatusHistory(reference, {
      status,
      source: "admin",
      note: note || `Status updated to ${status}`,
      changedBy: admin.email,
      paymentStatus,
    });
    if (!updated) {
      return NextResponse.json({ ok: false, error: "Order not found." }, { status: 404 });
    }

    let emailSent = false;
    try {
      const em = await sendCustomerOrderEmail(updated, status);
      emailSent = Boolean(em?.sent);
    } catch {}

    return NextResponse.json({ ok: true, order: updated, emailSent });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}

// Retry MaxMart submission safely using the same HomeEase reference (idempotent)
export async function POST(_req, { params }) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const { reference } = await params;
    const existing = await findOrderByReference(reference);
    if (!existing) {
      return NextResponse.json({ ok: false, error: "Order not found." }, { status: 404 });
    }
    if (existing.maxum?.submitted && existing.maxum?.order_number) {
      return NextResponse.json({ ok: true, duplicate: true, order: existing });
    }

    const payload = {
      reference: existing.reference,
      cod_amount: existing.cod_amount,
      note: existing.note || undefined,
      customer: {
        name: existing.customer.name,
        phone: existing.customer.phone,
        address: existing.customer.address,
        city: existing.customer.city,
      },
      items: existing.items.map((i) => ({ sku: i.sku, quantity: i.quantity })),
    };

    try {
      const maxumRes = await createOrder(payload);
      const updated = await upsertOrder({
        ...existing,
        maxum: {
          ...existing.maxum,
          submitted: true,
          mode: maxumRes.mode || "live",
          order_number: maxumRes.order_number || null,
          submissionStatus: "submitted",
          status: maxumRes.status || "awaiting_advance",
          advance: maxumRes.advance || { required: 200, paid: false },
          courier: maxumRes.courier || null,
          tracking_number: maxumRes.tracking_number || null,
          tracking_url: maxumRes.tracking_url || null,
          last_error: null,
          updated_at: new Date().toISOString(),
        },
      });
      await logMaxMartCall({
        order_reference: reference,
        action: "POST /orders (retry)",
        request_payload: payload,
        response_status: 201,
        response_body: maxumRes,
        success: true,
      });
      return NextResponse.json({ ok: true, order: updated });
    } catch (apiErr) {
      const updated = await upsertOrder({
        ...existing,
        maxum: {
          ...existing.maxum,
          submitted: false,
          submissionStatus: "failed",
          status: "submission_failed",
          last_error: apiErr.message || "Retry failed",
          updated_at: new Date().toISOString(),
        },
      });
      await logMaxMartCall({
        order_reference: reference,
        action: "POST /orders (retry)",
        request_payload: payload,
        response_status: apiErr.status || 500,
        response_body: apiErr.data || null,
        success: false,
        error_message: apiErr.message,
      });
      return NextResponse.json({ ok: false, error: apiErr.message, order: updated }, { status: 422 });
    }
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
