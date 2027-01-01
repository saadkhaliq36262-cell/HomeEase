import { NextResponse } from "next/server";
import {
  ADMIN_SESSION_COOKIE,
  adminCookieOptions,
  authenticateAdmin,
  getAdminEmail,
  getSessionAdmin,
  isAdminAuthConfigured,
  signAdminSession,
} from "@/lib/admin-auth";
import { createToken, hashPassword, hashToken } from "@/lib/auth";
import { findAdminByEmail, findAdminByResetTokenHash, upsertAdmin } from "@/lib/db";
import { sendPasswordResetEmail } from "@/lib/email";
import { SITE } from "@/lib/data";

export async function GET() {
  const admin = await getSessionAdmin();
  return NextResponse.json({
    ok: true,
    authenticated: Boolean(admin),
    configured: isAdminAuthConfigured(),
    adminEmail: getAdminEmail(),
    admin: admin ? { id: admin.id, email: admin.email, name: admin.name, role: admin.role } : null,
  });
}

export async function POST(req) {
  try {
    const body = await req.json();
    const action = body?.action || "login";

    if (action === "forgot_password") {
      const email = String(body?.email || "").trim().toLowerCase();
      if (email !== getAdminEmail()) {
        return NextResponse.json({ ok: false, error: "Unrecognized admin email." }, { status: 403 });
      }
      const admin = await findAdminByEmail(email);
      if (!admin) {
        return NextResponse.json(
          { ok: false, error: "Admin account not initialized yet. Sign in once using ADMIN_PASSWORD." },
          { status: 400 }
        );
      }
      const { raw, hash } = createToken();
      await upsertAdmin({
        ...admin,
        reset_token_hash: hash,
        reset_token_expires_at: Date.now() + 60 * 60 * 1000,
      });
      const baseUrl = req.nextUrl?.origin || SITE.url;
      const resetUrl = `${baseUrl}/admin?reset=${encodeURIComponent(raw)}`;
      const emailRes = await sendPasswordResetEmail({ to: email, name: admin.name || "Admin", resetUrl });
      return NextResponse.json({
        ok: true,
        emailSent: emailRes.sent,
        message: emailRes.sent
          ? `Password reset link sent to ${email}.`
          : "Email provider is not configured (RESEND_API_KEY missing).",
      });
    }

    if (action === "reset_password") {
      const token = String(body?.token || "");
      const password = String(body?.password || "");
      if (password.length < 8) {
        return NextResponse.json({ ok: false, error: "Password must be at least 8 characters." }, { status: 422 });
      }
      const admin = await findAdminByResetTokenHash(hashToken(token));
      if (!admin || !admin.reset_token_expires_at || Date.now() > admin.reset_token_expires_at) {
        return NextResponse.json({ ok: false, error: "Invalid or expired reset link." }, { status: 400 });
      }
      await upsertAdmin({
        ...admin,
        password_hash: hashPassword(password),
        reset_token_hash: null,
        reset_token_expires_at: null,
      });
      return NextResponse.json({ ok: true, message: "Admin password updated. Please log in." });
    }

    if (!isAdminAuthConfigured()) {
      return NextResponse.json(
        { ok: false, error: "ADMIN_PASSWORD environment variable is not configured." },
        { status: 503 }
      );
    }

    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");
    const admin = await authenticateAdmin(email, password);
    if (!admin) {
      return NextResponse.json({ ok: false, error: "Invalid admin email or password." }, { status: 401 });
    }

    const { token, maxAgeSeconds } = signAdminSession(admin.id);
    const res = NextResponse.json({
      ok: true,
      admin: { id: admin.id, email: admin.email, name: admin.name, role: admin.role },
    });
    res.cookies.set({ ...adminCookieOptions(maxAgeSeconds), value: token });
    return res;
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message || "Auth error" }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set({
    name: ADMIN_SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return res;
}
