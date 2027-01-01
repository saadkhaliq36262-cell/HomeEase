import crypto from "crypto";
import { NextResponse } from "next/server";
import { findOrderByReference, logMaxMartCall, upsertOrder } from "@/lib/db";

export async function POST(req) {
  try {
    const rawBody = await req.text();
    const secret = (process.env.MAXUMMART_WEBHOOK_SECRET || "").trim();

    if (secret) {
      const sig = req.headers.get("x-maxum-signature") || "";
      const expected =
        "sha256=" + crypto.createHmac("sha256", secret).update(rawBody).digest("hex");
      const a = Buffer.from(sig);
      const b = Buffer.from(expected);
      if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
        return NextResponse.json({ ok: false, error: "Invalid signature" }, { status: 401 });
      }
    }

    const payload = JSON.parse(rawBody || "{}");
    const order = payload?.order;
    if (order?.reference) {
      const existing = await findOrderByReference(order.reference);
      if (existing) {
        await upsertOrder({
          ...existing,
          maxum: {
            ...existing.maxum,
            order_number: order.order_number || existing.maxum?.order_number,
            status: order.status || existing.maxum?.status,
            advance: order.advance || existing.maxum?.advance,
            courier: order.courier ?? existing.maxum?.courier,
            tracking_number: order.tracking_number ?? existing.maxum?.tracking_number,
            tracking_url: order.tracking_url ?? existing.maxum?.tracking_url,
            updated_at: new Date().toISOString(),
          },
        });
        await logMaxMartCall({
          order_reference: order.reference,
          action: "WEBHOOK order.updated",
          response_status: 200,
          response_body: order,
          success: true,
        });
      }
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 400 });
  }
}
