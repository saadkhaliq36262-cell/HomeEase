import crypto from "crypto";
import { NextResponse } from "next/server";
import { findUserByEmail, upsertUser } from "@/lib/db";
import { createToken, hashPassword, sanitizeUser, sessionCookieOptions, signSession } from "@/lib/auth";
import { sendVerificationEmail } from "@/lib/email";
import { SITE } from "@/lib/data";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^(\+92|0)3[0-9]{2}[ \-]?[0-9]{7}$/;

export async function POST(req) {
  try {
    const body = await req.json();
    const name = String(body?.name || "").trim();
    const email = String(body?.email || "").trim().toLowerCase();
    const phone = String(body?.phone || "").trim();
    const password = String(body?.password || "");
    const confirmPassword = String(body?.confirmPassword || "");

    if (!name || !email || !phone || !password || !confirmPassword) {
      return NextResponse.json({ ok: false, error: "All fields are required." }, { status: 422 });
    }
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ ok: false, error: "Please enter a valid email address." }, { status: 422 });
    }
    if (!PHONE_RE.test(phone)) {
      return NextResponse.json(
        { ok: false, error: "Please enter a valid Pakistani mobile number (e.g. 03485629326)." },
        { status: 422 }
      );
    }
    if (password.length < 8) {
      return NextResponse.json(
        { ok: false, error: "Password must be at least 8 characters long." },
        { status: 422 }
      );
    }
    if (password !== confirmPassword) {
      return NextResponse.json({ ok: false, error: "Passwords do not match." }, { status: 422 });
    }
    if (await findUserByEmail(email)) {
      return NextResponse.json(
        { ok: false, error: "An account with this email address already exists." },
        { status: 409 }
      );
    }

    const { raw, hash } = createToken();
    const now = new Date().toISOString();
    const user = await upsertUser({
      id: `usr_${crypto.randomUUID()}`,
      name,
      email,
      phone,
      passwordHash: hashPassword(password),
      emailVerified: false,
      verificationTokenHash: hash,
      verificationExpiresAt: Date.now() + 24 * 60 * 60 * 1000,
      resetTokenHash: null,
      resetTokenExpiresAt: null,
      addresses: [],
      wishlist: [],
      createdAt: now,
      updatedAt: now,
    });

    const baseUrl = req.nextUrl?.origin || SITE.url;
    const verifyUrl = `${baseUrl}/verify-email?token=${encodeURIComponent(raw)}`;
    let emailStatus = { sent: false, mode: "unconfigured" };
    try {
      emailStatus = await sendVerificationEmail({ to: email, name, verifyUrl });
    } catch (e) {
      emailStatus = { sent: false, mode: "error", reason: e.message };
    }

    const { token, maxAgeSeconds } = signSession(user.id, true);
    const res = NextResponse.json(
      {
        ok: true,
        user: sanitizeUser(user),
        emailSent: emailStatus.sent,
        emailMode: emailStatus.mode,
      },
      { status: 201 }
    );
    res.cookies.set({ ...sessionCookieOptions(maxAgeSeconds), value: token });
    return res;
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message || "Registration failed." }, { status: 500 });
  }
}
