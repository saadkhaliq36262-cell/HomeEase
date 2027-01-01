import { NextResponse } from "next/server";
import { addNewsletterSubscriber } from "@/lib/db";
import { sendAdminNewsletterAlert } from "@/lib/email";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(req) {
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ ok: false, error: "Please enter a valid email address." }, { status: 422 });
    }

    const res = await addNewsletterSubscriber(email);
    if (res.duplicate) {
      return NextResponse.json({ ok: true, duplicate: true, message: "You are already subscribed to HomeEase updates." });
    }

    try {
      await sendAdminNewsletterAlert(email);
    } catch {}

    return NextResponse.json({ ok: true, message: "Thank you for subscribing to HomeEase!" }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message || "Could not save subscription." }, { status: 500 });
  }
}
