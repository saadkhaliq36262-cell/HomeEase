import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import {
  listCategoriesFromDb,
  listProductsFromDb,
  seedCatalogToSupabase,
  upsertProductInDb,
} from "@/lib/db";

export async function GET() {
  const { response } = await requireAdmin();
  if (response) return response;

  const [products, categories] = await Promise.all([
    listProductsFromDb(true),
    listCategoriesFromDb(true),
  ]);
  return NextResponse.json({ ok: true, products, categories });
}

export async function POST(req) {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const body = await req.json();
    if (body?.action === "seed") {
      const res = await seedCatalogToSupabase();
      return NextResponse.json({ ok: true, ...res });
    }

    const sku = String(body?.sku || "").trim();
    const name = String(body?.name || "").trim();
    const category = String(body?.category || "").trim();
    const price = Number(body?.price);

    if (!sku || !name || !category || !Number.isFinite(price) || price <= 0) {
      return NextResponse.json(
        { ok: false, error: "SKU, name, category, and a valid price are required." },
        { status: 422 }
      );
    }

    const slug =
      String(body?.slug || "").trim() ||
      name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const images = Array.isArray(body?.images)
      ? body.images.map((u) => String(u).trim()).filter(Boolean)
      : body?.image
      ? [String(body.image).trim()]
      : [];

    const saved = await upsertProductInDb({
      id: body?.id || undefined,
      sku,
      slug,
      name,
      category,
      price: Math.round(price),
      oldPrice: body?.oldPrice ? Math.round(Number(body.oldPrice)) : null,
      wholesalePrice: body?.wholesalePrice ? Math.round(Number(body.wholesalePrice)) : null,
      text: String(body?.text || "").trim(),
      descriptionHtml: String(body?.descriptionHtml || "").trim(),
      inStock: body?.inStock !== false,
      stockQty: Number(body?.stockQty ?? 25),
      image: images[0] || "",
      images,
      isActive: body?.isActive !== false,
    });

    return NextResponse.json({ ok: true, product: saved });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
