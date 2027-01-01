import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { listNewsletterSubscribers, removeNewsletterSubscriber } from "@/lib/db";

export async function GET() {
  const { response } = await requireAdmin();
  if (response) return response;
  const subscribers = await listNewsletterSubscribers();
  return NextResponse.json({ ok: true, subscribers });
}

export async function DELETE(req) {
  const { response } = await requireAdmin();
  if (response) return response;
  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ ok: false, error: "Subscriber ID required." }, { status: 400 });
  await removeNewsletterSubscriber(id);
  return NextResponse.json({ ok: true });
}
