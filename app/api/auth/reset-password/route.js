import { NextResponse } from "next/server";
import { hashPassword, hashToken } from "@/lib/auth";
import { findUserByResetTokenHash, upsertUser } from "@/lib/db";

export async function POST(req) {
  try {
    const body = await req.json();
    const token = String(body?.token || "");
    const password = String(body?.password || "");
    const confirmPassword = String(body?.confirmPassword || "");

    if (!token) {
      return NextResponse.json({ ok: false, error: "Reset token is missing." }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ ok: false, error: "Password must be at least 8 characters." }, { status: 422 });
    }
    if (password !== confirmPassword) {
      return NextResponse.json({ ok: false, error: "Passwords do not match." }, { status: 422 });
    }

    const user = await findUserByResetTokenHash(hashToken(token));
    if (!user || !user.resetTokenExpiresAt || Date.now() > user.resetTokenExpiresAt) {
      return NextResponse.json({ ok: false, error: "Reset link is invalid or has expired." }, { status: 400 });
    }

    await upsertUser({
      id: user.id,
      passwordHash: hashPassword(password),
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true, message: "Password updated. You can now log in." });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message || "Reset failed." }, { status: 500 });
  }
}
