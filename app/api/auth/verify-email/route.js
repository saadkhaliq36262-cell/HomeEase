import { NextResponse } from "next/server";
import { createToken, getSessionUser, hashToken, sanitizeUser } from "@/lib/auth";
import { findUserByVerificationTokenHash, upsertUser } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/email";
import { SITE } from "@/lib/data";

export async function GET(req) {
  const token = req.nextUrl.searchParams.get("token") || "";
  if (!token) {
    return NextResponse.json({ ok: false, error: "Verification token is missing." }, { status: 400 });
  }
  const user = await findUserByVerificationTokenHash(hashToken(token));
  if (!user) {
    return NextResponse.json({ ok: false, error: "Invalid or already used verification link." }, { status: 400 });
  }
  if (!user.verificationExpiresAt || Date.now() > user.verificationExpiresAt) {
    return NextResponse.json({ ok: false, error: "Verification link has expired. Please request a new one." }, { status: 400 });
  }

  const updated = await upsertUser({
    id: user.id,
    emailVerified: true,
    verificationTokenHash: null,
    verificationExpiresAt: null,
    updatedAt: new Date().toISOString(),
  });
  return NextResponse.json({ ok: true, user: sanitizeUser(updated) });
}

export async function POST(req) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  if (user.emailVerified) {
    return NextResponse.json({ ok: true, alreadyVerified: true });
  }

  const { raw, hash } = createToken();
  await upsertUser({
    id: user.id,
    verificationTokenHash: hash,
    verificationExpiresAt: Date.now() + 24 * 60 * 60 * 1000,
    updatedAt: new Date().toISOString(),
  });

  const baseUrl = req.nextUrl?.origin || SITE.url;
  const verifyUrl = `${baseUrl}/verify-email?token=${encodeURIComponent(raw)}`;
  const emailStatus = await sendVerificationEmail({ to: user.email, name: user.name, verifyUrl });
  return NextResponse.json({
    ok: true,
    emailSent: emailStatus.sent,
    emailMode: emailStatus.mode,
    reason: emailStatus.reason || null,
  });
}
