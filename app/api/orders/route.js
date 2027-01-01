import { NextResponse } from "next/server";
import { SITE } from "@/lib/data";
import { createOrder } from "@/lib/maxummart";
import {
  findOrderByReference,
  listAllOrders,
  listProductsFromDb,
  logMaxMartCall,
  upsertOrder,
} from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { requireAdmin } from "@/lib/admin-auth";
import { sendAdminNewOrderEmail, sendCustomerOrderEmail } from "@/lib/email";

const PHONE_RE = /^(\+92|0)3[0-9]{2}[ \-]?[0-9]{7}$/;

export async function GET() {
  const { response } = await requireAdmin();
  if (response) return response;
  const orders = await listAllOrders();
  return NextResponse.json({ ok: true, orders });
}

export async function POST(req) {
  try {
    const body = await req.json();
    const reference = String(body?.reference || `HE-${Date.now()}`).trim();

    const existing = await findOrderByReference(reference);
    if (existing) {
      return NextResponse.json({ ok: true, duplicate: true, order: existing }, { status: 200 });
    }

    const customer = body?.customer || {};
    const name = String(customer.name || "").trim();
    const phone = String(customer.phone || "").trim();
    const email = String(customer.email || "").trim();
    const address = String(customer.address || "").trim();
    const city = String(customer.city || "").trim();
    const note = String(body?.note || "").trim();

    if (!name || !phone || !address || !city) {
      return NextResponse.json(
        { ok: false, error: "Name, phone, address, and city are required." },
        { status: 422 }
      );
    }
    if (!PHONE_RE.test(phone)) {
      return NextResponse.json(
        { ok: false, error: "Please enter a valid Pakistani mobile number (e.g. 03485629326)." },
        { status: 422 }
      );
    }

    const rawItems = Array.isArray(body?.items) ? body.items : [];
    if (!rawItems.length) {
      return NextResponse.json({ ok: false, error: "Cart is empty." }, { status: 422 });
    }

    const activeProducts = await listProductsFromDb(false);
    const productById = new Map(activeProducts.map((p) => [p.id, p]));
    const productBySku = new Map(activeProducts.map((p) => [p.sku, p]));

    const resolvedItems = [];
    let subtotal = 0;

    for (const row of rawItems) {
      const qty = Math.min(20, Math.max(1, Number(row?.quantity) || 0));
      const p =
        (row?.id != null ? productById.get(Number(row.id)) : null) ||
        (row?.sku ? productBySku.get(String(row.sku)) : null);

      if (!p || qty < 1) {
        return NextResponse.json(
          { ok: false, error: `Invalid product or quantity (${row?.sku || row?.id}).` },
          { status: 422 }
        );
      }
      if (!p.inStock) {
        return NextResponse.json(
          { ok: false, error: `${p.name} is currently out of stock.` },
          { status: 422 }
        );
      }

      const lineTotal = p.price * qty;
      subtotal += lineTotal;
      resolvedItems.push({
        id: p.id,
        sku: p.sku,
        name: p.name,
        image: p.image || "",
        quantity: qty,
        unitPrice: p.price,
        lineTotal,
      });
    }

    const delivery = subtotal >= SITE.freeOver ? 0 : SITE.delivery;
    const cod_amount = subtotal + delivery;
    const sessionUser = await getSessionUser();

    let orderRecord = {
      reference,
      userId: sessionUser?.id || null,
      createdAt: new Date().toISOString(),
      customer: { name, phone, email, address, city },
      note,
      items: resolvedItems,
      subtotal,
      delivery,
      cod_amount,
      paymentMethod: "COD",
      paymentStatus: "pending",
      orderStatus: "Pending",
      maxum: {
        submitted: false,
        mode: null,
        order_number: null,
        submissionStatus: "pending",
        status: "pending_submission",
        advance: { required: 200, paid: false },
        courier: null,
        tracking_number: null,
        tracking_url: null,
        last_error: null,
        updated_at: new Date().toISOString(),
      },
    };

    orderRecord = await upsertOrder(orderRecord);

    const maxumPayload = {
      reference,
      cod_amount,
      note: note || undefined,
      customer: { name, phone, address, city },
      items: resolvedItems.map((i) => ({ sku: i.sku, quantity: i.quantity })),
    };

    let warning = null;
    try {
      const maxumRes = await createOrder(maxumPayload);
      orderRecord.maxum = {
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
      };
      orderRecord = await upsertOrder(orderRecord);
      await logMaxMartCall({
        order_reference: reference,
        action: "POST /orders",
        request_payload: maxumPayload,
        response_status: 201,
        response_body: maxumRes,
        success: true,
      });
    } catch (apiErr) {
      warning = apiErr.message || "Saved in HomeEase database, but MaxMart submission failed.";
      orderRecord.maxum = {
        ...orderRecord.maxum,
        submitted: false,
        submissionStatus: "failed",
        status: "submission_failed",
        last_error: warning,
        updated_at: new Date().toISOString(),
      };
      orderRecord = await upsertOrder(orderRecord);
      await logMaxMartCall({
        order_reference: reference,
        action: "POST /orders",
        request_payload: maxumPayload,
        response_status: apiErr.status || 500,
        response_body: apiErr.data || null,
        success: false,
        error_message: warning,
      });
    }

    // Send notifications (non-blocking)
    try {
      await sendAdminNewOrderEmail(orderRecord);
      await sendCustomerOrderEmail(orderRecord, "Pending");
    } catch {}

    return NextResponse.json(
      { ok: true, ...(warning ? { warning } : {}), order: orderRecord },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || "Order creation failed" },
      { status: err.status || 500 }
    );
  }
}
