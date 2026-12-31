import { NextResponse } from "next/server";
import { getSessionUser, hashPassword, verifyPassword } from "@/lib/auth";
import { upsertUser } from "@/lib/db";

export async function POST(req) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const currentPassword = String(body?.currentPassword || "");
    const newPassword = String(body?.newPassword || "");
    const confirmPassword = String(body?.confirmPassword || "");

    if (!verifyPassword(currentPassword, user.passwordHash)) {
      return NextResponse.json({ ok: false, error: "Current password is incorrect." }, { status: 400 });
    }
    if (newPassword.length < 8) {
      return NextResponse.json({ ok: false, error: "New password must be at least 8 characters." }, { status: 422 });
    }
    if (newPassword !== confirmPassword) {
      return NextResponse.json({ ok: false, error: "New passwords do not match." }, { status: 422 });
    }

    upsertUser({
      id: user.id,
      passwordHash: hashPassword(newPassword),
      updatedAt: new Date().toISOString(),
    });
    return NextResponse.json({ ok: true, message: "Password updated successfully." });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message || "Password update failed." }, { status: 500 });
  }
}
