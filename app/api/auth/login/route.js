import { NextResponse } from "next/server";
import { findUserByEmail } from "@/lib/db";
import { sanitizeUser, sessionCookieOptions, signSession, verifyPassword } from "@/lib/auth";

export async function POST(req) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");
    const rememberMe = Boolean(body?.rememberMe);

    if (!email || !password) {
      return NextResponse.json({ ok: false, error: "Email and password are required." }, { status: 422 });
    }

    const user = await findUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ ok: false, error: "Invalid email or password." }, { status: 401 });
    }

    const { token, maxAgeSeconds } = signSession(user.id, rememberMe);
    const res = NextResponse.json({ ok: true, user: sanitizeUser(user) });
    res.cookies.set({ ...sessionCookieOptions(maxAgeSeconds), value: token });
    return res;
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message || "Login failed." }, { status: 500 });
  }
}
