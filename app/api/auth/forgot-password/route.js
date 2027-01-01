import { NextResponse } from "next/server";
import { createToken } from "@/lib/auth";
import { findUserByEmail, upsertUser } from "@/lib/db";
import { sendPasswordResetEmail } from "@/lib/email";
import { SITE } from "@/lib/data";

export async function POST(req) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    if (!email) {
      return NextResponse.json({ ok: false, error: "Please enter your email address." }, { status: 422 });
    }

    const user = await findUserByEmail(email);
    let emailStatus = { sent: false, mode: "unconfigured" };

    if (user) {
      const { raw, hash } = createToken();
      await upsertUser({
        id: user.id,
        resetTokenHash: hash,
        resetTokenExpiresAt: Date.now() + 60 * 60 * 1000,
        updatedAt: new Date().toISOString(),
      });
      const baseUrl = req.nextUrl?.origin || SITE.url;
      const resetUrl = `${baseUrl}/reset-password?token=${encodeURIComponent(raw)}`;
      emailStatus = await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl });
    }

    return NextResponse.json({
      ok: true,
      emailConfigured: emailStatus.mode !== "unconfigured",
      emailSent: emailStatus.sent,
      message:
        emailStatus.mode === "unconfigured"
          ? "Email provider is not configured yet (RESEND_API_KEY missing). Add RESEND_API_KEY to send live password reset emails."
          : "If an account exists for that email, a password reset link has been sent.",
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message || "Request failed." }, { status: 500 });
  }
}
