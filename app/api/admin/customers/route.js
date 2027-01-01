import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { listAllOrders, listCustomers } from "@/lib/db";

export async function GET() {
  const { response } = await requireAdmin();
  if (response) return response;

  const [customers, orders] = await Promise.all([listCustomers(), listAllOrders()]);
  const orderCounts = new Map();
  const totalSpent = new Map();

  for (const o of orders) {
    if (!o.userId) continue;
    orderCounts.set(o.userId, (orderCounts.get(o.userId) || 0) + 1);
    if (o.orderStatus !== "Cancelled") {
      totalSpent.set(o.userId, (totalSpent.get(o.userId) || 0) + (Number(o.cod_amount) || 0));
    }
  }

  return NextResponse.json({
    ok: true,
    customers: customers.map((c) => ({
      ...c,
      ordersCount: orderCounts.get(c.id) || 0,
      totalSpent: totalSpent.get(c.id) || 0,
    })),
  });
}
