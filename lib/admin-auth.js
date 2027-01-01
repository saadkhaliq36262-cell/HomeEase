import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { findAdminByEmail, findAdminById, upsertAdmin } from "./db";
import { hashPassword, verifyPassword } from "./auth";
import { SITE } from "./data";

export const ADMIN_SESSION_COOKIE = "homeease_admin_session";

function getSecret() {
  return (process.env.AUTH_SECRET || "homeease-dev-secret-change-in-production").trim();
}

export function getAdminEmail() {
  return (process.env.ADMIN_EMAIL || SITE.email).trim().toLowerCase();
}

export function isAdminAuthConfigured() {
  return Boolean((process.env.ADMIN_PASSWORD || "").trim());
}

export function signAdminSession(adminId) {
  const ttlMs = 7 * 24 * 60 * 60 * 1000;
  const payload = { aid: adminId, role: "admin", exp: Date.now() + ttlMs };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(encoded).digest("base64url");
  return { token: `${encoded}.${sig}`, maxAgeSeconds: Math.floor(ttlMs / 1000) };
}

export function verifyAdminSessionToken(token) {
  if (!token || !token.includes(".")) return null;
  const [encoded, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", getSecret()).update(encoded).digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!payload?.aid || payload?.role !== "admin" || !payload?.exp || Date.now() > payload.exp) {
      return null;
    }
    return payload.aid;
  } catch {
    return null;
  }
}

export async function getSessionAdmin() {
  try {
    const jar = await cookies();
    const token = jar.get(ADMIN_SESSION_COOKIE)?.value;
    const aid = verifyAdminSessionToken(token);
    if (!aid) return null;
    return await findAdminById(aid);
  } catch {
    return null;
  }
}

export async function requireAdmin() {
  const admin = await getSessionAdmin();
  if (!admin) {
    return {
      admin: null,
      response: NextResponse.json({ ok: false, error: "Admin authentication required." }, { status: 401 }),
    };
  }
  return { admin, response: null };
}

export async function authenticateAdmin(email, password) {
  const norm = String(email || "").trim().toLowerCase();
  const allowedEmail = getAdminEmail();
  if (norm !== allowedEmail) return null;

  let admin = await findAdminByEmail(norm);
  const envPass = (process.env.ADMIN_PASSWORD || "").trim();

  if (!admin) {
    if (!envPass) return null;
    if (password !== envPass) return null;
    admin = await upsertAdmin({
      id: `adm_${crypto.randomUUID().slice(0, 8)}`,
      email: norm,
      name: "Muhammad Saad",
      password_hash: hashPassword(envPass),
      role: "admin",
      created_at: new Date().toISOString(),
    });
    return admin;
  }

  const storedHash = admin.password_hash || admin.passwordHash;
  if (verifyPassword(password, storedHash)) {
    return admin;
  }
  if (envPass && password === envPass) {
    return await upsertAdmin({
      ...admin,
      password_hash: hashPassword(envPass),
    });
  }
  return null;
}

export function adminCookieOptions(maxAgeSeconds) {
  return {
    name: ADMIN_SESSION_COOKIE,
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production",
    maxAge: maxAgeSeconds,
  };
}
