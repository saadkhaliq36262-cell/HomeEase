import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import {
  getDatabaseStatus,
  listAllOrders,
  listCategoriesFromDb,
  listCustomers,
  listProductsFromDb,
} from "@/lib/db";
import { isEmailConfigured } from "@/lib/email";
import { isLiveMode } from "@/lib/maxummart";

export async function GET() {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const [dbStatus, orders, customers, products, categories] = await Promise.all([
      getDatabaseStatus(),
      listAllOrders(),
      listCustomers(),
      listProductsFromDb(true),
      listCategoriesFromDb(true),
    ]);

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const startOfWeek = startOfToday - 6 * 24 * 60 * 60 * 1000;
    const startOfMonth = startOfToday - 29 * 24 * 60 * 60 * 1000;

    let todayOrders = 0;
    let pendingOrders = 0;
    let processingOrders = 0;
    let shippedOrders = 0;
    let deliveredOrders = 0;
    let cancelledOrders = 0;
    let totalRevenue = 0;

    let dailySales = 0;
    let weeklySales = 0;
    let monthlySales = 0;
    let dailyCount = 0;
    let weeklyCount = 0;
    let monthlyCount = 0;

    for (const o of orders) {
      const ts = new Date(o.createdAt).getTime();
      const status = o.orderStatus || "Pending";
      const amt = Number(o.cod_amount) || 0;
      const isCancelled = status === "Cancelled" || status === "Returned";

      if (!isCancelled) totalRevenue += amt;
      if (ts >= startOfToday) {
        todayOrders++;
        if (!isCancelled) dailySales += amt;
        dailyCount++;
      }
      if (ts >= startOfWeek) {
        if (!isCancelled) weeklySales += amt;
        weeklyCount++;
      }
      if (ts >= startOfMonth) {
        if (!isCancelled) monthlySales += amt;
        monthlyCount++;
      }

      if (status === "Pending" || status === "Confirmed") pendingOrders++;
      else if (status === "Processing") processingOrders++;
      else if (status === "Shipped") shippedOrders++;
      else if (status === "Delivered") deliveredOrders++;
      else if (status === "Cancelled") cancelledOrders++;
    }

    return NextResponse.json({
      ok: true,
      stats: {
        totalOrders: orders.length,
        todayOrders,
        pendingOrders,
        processingOrders,
        shippedOrders,
        deliveredOrders,
        cancelledOrders,
        totalRevenue,
        totalCustomers: customers.length,
        totalProducts: products.length,
        totalCategories: categories.length,
      },
      reports: {
        daily: { orders: dailyCount, revenue: dailySales },
        weekly: { orders: weeklyCount, revenue: weeklySales },
        monthly: { orders: monthlyCount, revenue: monthlySales },
      },
      environment: {
        database: dbStatus,
        emailConfigured: isEmailConfigured(),
        maxmartLive: isLiveMode(),
      },
    });
  } catch (err) {
    return NextResponse.json({ ok: false, error: err.message }, { status: 500 });
  }
}
