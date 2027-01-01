import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { listCategoriesFromDb, upsertCategoryInDb } from "@/lib/db";

export async function GET() {
  const { response } = await requireAdmin();
  if (response) return response;
  const categories = await listCategoriesFromDb(true);
  return NextResponse.json({ ok: true, categories });
}

export async function POST(req) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const body = await req.json();
    const name = String(body?.name || "").trim();
    const slug =
      String(body?.slug || "").trim() ||
      name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    if (!name || !slug) {
      return NextResponse.json({ ok: false, error: "Category name is required." }, { status: 422 });
    }
    const saved = await upsertCategoryInDb({
      slug,
      name,
      icon: String(body?.icon || "📦").trim(),
      text: String(body?.text || "").trim(),
      image: String(body?.image || "").trim(),
      isActive: body?.isActive !== false,
      sortOrder: body?.sortOrder ?? 99,
    });
    return NextResponse.json({ ok: true, category: saved });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
