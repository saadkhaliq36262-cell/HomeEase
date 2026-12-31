import crypto from "crypto";
import { NextResponse } from "next/server";
import { getSessionUser, sanitizeUser } from "@/lib/auth";
import { upsertUser } from "@/lib/db";

const PHONE_RE = /^(\+92|0)3[0-9]{2}[ \-]?[0-9]{7}$/;

export async function PATCH(req) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const patch = { id: user.id, updatedAt: new Date().toISOString() };

    if (body.name !== undefined) {
      const name = String(body.name || "").trim();
      if (!name) return NextResponse.json({ ok: false, error: "Name cannot be empty." }, { status: 422 });
      patch.name = name;
    }

    if (body.phone !== undefined) {
      const phone = String(body.phone || "").trim();
      if (!PHONE_RE.test(phone)) {
        return NextResponse.json({ ok: false, error: "Invalid Pakistani phone number." }, { status: 422 });
      }
      patch.phone = phone;
    }

    if (Array.isArray(body.wishlist)) {
      patch.wishlist = body.wishlist.map(Number).filter((n) => Number.isFinite(n));
    }

    if (body.addAddress) {
      const a = body.addAddress;
      const addr = {
        id: `addr_${crypto.randomUUID().slice(0, 8)}`,
        label: String(a.label || "Home").trim(),
        name: String(a.name || user.name).trim(),
        phone: String(a.phone || user.phone).trim(),
        city: String(a.city || "").trim(),
        address: String(a.address || "").trim(),
        isDefault: Boolean(a.isDefault) || !(user.addresses || []).length,
      };
      if (!addr.city || !addr.address) {
        return NextResponse.json({ ok: false, error: "City and address are required." }, { status: 422 });
      }
      const existing = (user.addresses || []).map((x) =>
        addr.isDefault ? { ...x, isDefault: false } : x
      );
      patch.addresses = [addr, ...existing];
    }

    if (body.removeAddressId) {
      const remaining = (user.addresses || []).filter((x) => x.id !== body.removeAddressId);
      if (remaining.length && !remaining.some((x) => x.isDefault)) {
        remaining[0].isDefault = true;
      }
      patch.addresses = remaining;
    }

    if (body.defaultAddressId) {
      patch.addresses = (user.addresses || []).map((x) => ({
        ...x,
        isDefault: x.id === body.defaultAddressId,
      }));
    }

    const updated = upsertUser(patch);
    return NextResponse.json({ ok: true, user: sanitizeUser(updated) });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message || "Update failed." }, { status: 500 });
  }
}
