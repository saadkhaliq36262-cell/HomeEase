import { NextResponse } from "next/server";
import { listProducts } from "@/lib/maxummart";
import { products } from "@/lib/data";
import { getSyncState, logMaxMartCall, updateSyncState } from "@/lib/db";
import { requireAdmin } from "@/lib/admin-auth";

export async function GET() {
  const { response } = await requireAdmin();
  if (response) return response;
  const sync = await getSyncState();
  return NextResponse.json({ ok: true, sync });
}

export async function POST() {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const homeeaseBySku = new Map(products.map((p) => [p.sku, p]));
    const productsBySku = {};
    let page = 1;
    let mode = "mock";
    let matchedCount = 0;
    let unmatchedCount = 0;
    let totalFetched = 0;

    while (page <= 20) {
      const res = await listProducts({ page, per_page: 100 });
      mode = res.mode || mode;
      const batch = Array.isArray(res.products) ? res.products : [];
      if (!batch.length) break;

      totalFetched += batch.length;
      for (const item of batch) {
        const sku = String(item.sku || "").trim();
        if (!sku) continue;
        if (homeeaseBySku.has(sku)) {
          matchedCount++;
          productsBySku[sku] = {
            sku,
            wholesale_price: Number(item.price) || 0,
            suggested_retail_price: Number(item.suggested_retail_price) || null,
            in_stock: Boolean(item.in_stock),
            stock: typeof item.stock === "number" ? item.stock : null,
            weight_grams: item.weight_grams || null,
            updated_at: new Date().toISOString(),
          };
        } else {
          unmatchedCount++;
        }
      }

      if (batch.length < 100) break;
      page++;
    }

    const sync = await updateSyncState({
      lastSyncedAt: new Date().toISOString(),
      mode,
      totalFetched,
      matchedCount,
      unmatchedCount,
      productsBySku,
    });

    await logMaxMartCall({
      action: "GET /products (sync)",
      response_status: 200,
      response_body: { mode, totalFetched, matchedCount, unmatchedCount },
      success: true,
    });

    return NextResponse.json({ ok: true, sync });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err.message || "Catalogue sync failed" },
      { status: err.status || 500 }
    );
  }
}
