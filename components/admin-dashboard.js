"use client";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  LayoutDashboard,
  ShoppingBag,
  Package,
  FolderTree,
  Users,
  Mail,
  BarChart3,
  Truck,
  Settings,
  LogOut,
  RefreshCw,
} from "lucide-react";
import { money } from "@/lib/data";

const ORDER_STATUSES = [
  "Pending",
  "Confirmed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
  "Returned",
];

const NAV = [
  ["overview", "Dashboard Overview", LayoutDashboard],
  ["orders", "Orders Management", ShoppingBag],
  ["products", "Products Management", Package],
  ["categories", "Categories", FolderTree],
  ["customers", "Customers", Users],
  ["newsletter", "Newsletter", Mail],
  ["reports", "Sales Reports", BarChart3],
  ["maxmart", "MaxMart 3PL", Truck],
  ["settings", "Settings", Settings],
];

function AdminInner() {
  const params = useSearchParams();
  const resetToken = params.get("reset") || "";

  const [auth, setAuth] = useState({ checked: false, authenticated: false, configured: true, adminEmail: "" });
  const [authMode, setAuthMode] = useState(resetToken ? "reset" : "login");
  const [tab, setTab] = useState("overview");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");

  // Data states
  const [overview, setOverview] = useState(null);
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [subscribers, setSubscribers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [ping, setPing] = useState(null);
  const [balance, setBalance] = useState(null);
  const [sync, setSync] = useState(null);

  // Filters & forms
  const [orderFilter, setOrderFilter] = useState("ALL");
  const [prodQuery, setProdQuery] = useState("");
  const [editProd, setEditProd] = useState(null);
  const [newCat, setNewCat] = useState({ name: "", slug: "", icon: "📦", text: "", image: "" });

  const checkAuth = useCallback(async () => {
    const r = await fetch("/api/admin/auth", { cache: "no-store" }).then((x) => x.json()).catch(() => null);
    if (r) setAuth({ checked: true, ...r });
    else setAuth({ checked: true, authenticated: false, configured: false, adminEmail: "" });
  }, []);

  const loadDashboard = useCallback(async () => {
    const [ov, ord, prod, cust, news, lg, pg, bl, sy] = await Promise.all([
      fetch("/api/admin/overview").then((r) => r.json()).catch(() => null),
      fetch("/api/orders").then((r) => r.json()).catch(() => null),
      fetch("/api/admin/products").then((r) => r.json()).catch(() => null),
      fetch("/api/admin/customers").then((r) => r.json()).catch(() => null),
      fetch("/api/admin/newsletter").then((r) => r.json()).catch(() => null),
      fetch("/api/admin/logs").then((r) => r.json()).catch(() => null),
      fetch("/api/maxummart/ping").then((r) => r.json()).catch(() => null),
      fetch("/api/maxummart/balance").then((r) => r.json()).catch(() => null),
      fetch("/api/maxummart/sync").then((r) => r.json()).catch(() => null),
    ]);
    if (ov?.ok) setOverview(ov);
    if (ord?.ok) setOrders(ord.orders || []);
    if (prod?.ok) {
      setProducts(prod.products || []);
      setCategories(prod.categories || []);
    }
    if (cust?.ok) setCustomers(cust.customers || []);
    if (news?.ok) setSubscribers(news.subscribers || []);
    if (lg?.ok) setLogs(lg.logs || []);
    if (pg) setPing(pg);
    if (bl?.balance) setBalance(bl.balance);
    if (sy?.sync) setSync(sy.sync);
  }, []);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (auth.authenticated) loadDashboard();
  }, [auth.authenticated, loadDashboard]);

  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setBusy("auth");
    try {
      const f = new FormData(e.currentTarget);
      const payload =
        authMode === "forgot"
          ? { action: "forgot_password", email: String(f.get("email") || "").trim() }
          : authMode === "reset"
          ? { action: "reset_password", token: resetToken, password: String(f.get("password") || "") }
          : {
              action: "login",
              email: String(f.get("email") || "").trim(),
              password: String(f.get("password") || ""),
            };

      const r = await fetch("/api/admin/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) {
        setError(d.error || "Authentication failed.");
        return;
      }
      if (authMode === "forgot" || authMode === "reset") {
        setNotice(d.message || "Done.");
        if (authMode === "reset") setAuthMode("login");
      } else {
        await checkAuth();
      }
    } finally {
      setBusy("");
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/auth", { method: "DELETE" });
    setAuth((a) => ({ ...a, authenticated: false, admin: null }));
  };

  const updateOrderStatus = async (reference, orderStatus, paymentStatus) => {
    setBusy(`status-${reference}`);
    setNotice("");
    setError("");
    try {
      const r = await fetch(`/api/admin/orders/${encodeURIComponent(reference)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderStatus, paymentStatus }),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) {
        setError(d.error || "Could not update status.");
        return;
      }
      setOrders((prev) => prev.map((o) => (o.reference === reference ? d.order : o)));
      if (selectedOrder?.reference === reference) setSelectedOrder(d.order);
      setNotice(
        `Order ${reference} updated to ${orderStatus}${d.emailSent ? " (customer notified by email)" : ""}.`
      );
      loadDashboard();
    } finally {
      setBusy("");
    }
  };

  const retryMaxMart = async (reference) => {
    setBusy(`retry-${reference}`);
    setNotice("");
    setError("");
    try {
      const r = await fetch(`/api/admin/orders/${encodeURIComponent(reference)}`, { method: "POST" });
      const d = await r.json();
      if (d.order) {
        setOrders((prev) => prev.map((o) => (o.reference === reference ? d.order : o)));
        if (selectedOrder?.reference === reference) setSelectedOrder(d.order);
      }
      if (!r.ok || !d.ok) setError(d.error || "MaxMart retry failed.");
      else setNotice(`Order ${reference} submitted to MaxMart (${d.order?.maxum?.order_number || "ok"}).`);
    } finally {
      setBusy("");
    }
  };

  const syncMaxMartOrder = async (reference) => {
    setBusy(`sync-${reference}`);
    try {
      const r = await fetch(`/api/orders/${encodeURIComponent(reference)}/sync`, { method: "POST" });
      const d = await r.json();
      if (d.ok && d.order) {
        setOrders((prev) => prev.map((o) => (o.reference === reference ? d.order : o)));
        if (selectedOrder?.reference === reference) setSelectedOrder(d.order);
        setNotice(`Synced ${reference} from MaxMart.`);
      } else {
        setError(d.error || "Sync failed.");
      }
    } finally {
      setBusy("");
    }
  };

  const cancelMaxMartOrder = async (reference) => {
    setBusy(`cancel-${reference}`);
    try {
      const r = await fetch(`/api/orders/${encodeURIComponent(reference)}/cancel`, { method: "POST" });
      const d = await r.json();
      if (d.ok && d.order) {
        setOrders((prev) => prev.map((o) => (o.reference === reference ? d.order : o)));
        if (selectedOrder?.reference === reference) setSelectedOrder(d.order);
        setNotice(`Order ${reference} cancelled.`);
      } else {
        setError(d.error || "Cancellation failed.");
      }
    } finally {
      setBusy("");
    }
  };

  const saveProduct = async (e) => {
    e.preventDefault();
    setBusy("save-prod");
    setError("");
    setNotice("");
    try {
      const r = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editProd),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) {
        setError(d.error || "Could not save product.");
        return;
      }
      setEditProd(null);
      setNotice("Product saved.");
      loadDashboard();
    } finally {
      setBusy("");
    }
  };

  const seedProducts = async () => {
    setBusy("seed");
    setNotice("");
    setError("");
    try {
      const r = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "seed" }),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) setError(d.error || d.reason || "Seed failed.");
      else setNotice(`Seeded ${d.products} products & ${d.categories} categories into Supabase.`);
      loadDashboard();
    } finally {
      setBusy("");
    }
  };

  const saveCategory = async (e) => {
    e.preventDefault();
    setBusy("save-cat");
    try {
      const r = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newCat),
      });
      const d = await r.json();
      if (d.ok) {
        setNewCat({ name: "", slug: "", icon: "📦", text: "", image: "" });
        setNotice("Category saved.");
        loadDashboard();
      } else {
        setError(d.error || "Failed to save category.");
      }
    } finally {
      setBusy("");
    }
  };

  const removeSubscriber = async (id) => {
    await fetch(`/api/admin/newsletter?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    setSubscribers((prev) => prev.filter((s) => s.id !== id));
  };

  const filteredOrders = useMemo(() => {
    if (orderFilter === "ALL") return orders;
    return orders.filter((o) => (o.orderStatus || "Pending") === orderFilter);
  }, [orders, orderFilter]);

  const filteredProducts = useMemo(() => {
    const q = prodQuery.trim().toLowerCase();
    const list = q
      ? products.filter(
          (p) =>
            p.sku.toLowerCase().includes(q) ||
            p.name.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q)
        )
      : products;
    return list.slice(0, 60);
  }, [products, prodQuery]);

  if (!auth.checked) return <p>Checking admin session...</p>;

  if (!auth.authenticated) {
    return (
      <div className="mx-auto max-w-md space-y-5 rounded-3xl bg-sand p-8">
        <div>
          <h1 className="font-display text-3xl">HomeEase Admin</h1>
          <p className="mt-1 text-xs opacity-75">Restricted administrator portal</p>
        </div>

        {!auth.configured && (
          <div className="rounded-xl bg-paper p-3 text-xs">
            <b>Setup Required:</b> Add <code>ADMIN_PASSWORD</code> and <code>AUTH_SECRET</code> to
            your Vercel Environment Variables (or <code>.env.local</code>) to enable admin login.
          </div>
        )}
        {error && <p className="rounded-xl bg-paper p-3 text-sm font-semibold">{error}</p>}
        {notice && <p className="rounded-xl bg-sage p-3 text-sm font-semibold">{notice}</p>}

        <form onSubmit={handleAuthSubmit} className="space-y-3">
          {authMode !== "reset" && (
            <input
              name="email"
              type="email"
              required
              defaultValue={auth.adminEmail || "saadkhaliq36262@gmail.com"}
              className="field"
              placeholder="Admin Email"
            />
          )}
          {authMode !== "forgot" && (
            <input
              name="password"
              type="password"
              required
              minLength={authMode === "reset" ? 8 : 1}
              className="field"
              placeholder={authMode === "reset" ? "New Admin Password (min 8 chars)" : "Password"}
            />
          )}
          <button type="submit" disabled={busy === "auth"} className="btn w-full">
            {busy === "auth"
              ? "Please wait..."
              : authMode === "forgot"
              ? "Send Password Reset"
              : authMode === "reset"
              ? "Set New Password"
              : "Sign In to Admin"}
          </button>
        </form>

        <div className="flex justify-between text-xs">
          {authMode === "login" ? (
            <button type="button" onClick={() => setAuthMode("forgot")} className="text-leaf underline">
              Forgot password?
            </button>
          ) : (
            <button type="button" onClick={() => setAuthMode("login")} className="text-leaf underline">
              Back to Admin Login
            </button>
          )}
        </div>
      </div>
    );
  }

  const stats = overview?.stats || {};
  const reports = overview?.reports || {};
  const env = overview?.environment || {};
  const syncedMap = sync?.productsBySku || {};

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      {/* Sidebar */}
      <aside className="h-fit space-y-2 rounded-2xl bg-sand p-4 lg:col-span-1">
        <div className="border-b border-paper/70 px-2 pb-3">
          <p className="font-display text-lg">HomeEase Admin</p>
          <p className="truncate text-xs opacity-75">{auth.admin?.email}</p>
        </div>
        <nav className="flex flex-col gap-1 text-sm">
          {NAV.map(([key, label, Icon]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key);
                setNotice("");
                setError("");
              }}
              className={`flex items-center gap-2 rounded-xl px-3 py-2 text-left transition ${
                tab === key ? "bg-leaf font-semibold text-white" : "hover:bg-paper/70"
              }`}
            >
              <Icon size={16} />
              <span>{label}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={handleLogout}
            className="mt-2 flex items-center gap-2 rounded-xl px-3 py-2 text-left font-semibold hover:bg-paper/70"
          >
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <div className="space-y-6 lg:col-span-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="font-display text-3xl">
            {NAV.find(([k]) => k === tab)?.[1] || "Admin"}
          </h1>
          <button type="button" onClick={loadDashboard} className="btn alt !px-4 !py-1.5 text-xs">
            <RefreshCw size={14} /> Refresh Data
          </button>
        </div>

        {notice && <div className="rounded-xl bg-sage px-4 py-3 text-sm font-semibold">{notice}</div>}
        {error && <div className="rounded-xl bg-sand px-4 py-3 text-sm font-semibold">{error}</div>}

        {/* OVERVIEW */}
        {tab === "overview" && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {[
                ["Total Orders", stats.totalOrders ?? 0],
                ["Today's Orders", stats.todayOrders ?? 0],
                ["Pending Orders", stats.pendingOrders ?? 0],
                ["Processing", stats.processingOrders ?? 0],
                ["Shipped", stats.shippedOrders ?? 0],
                ["Delivered", stats.deliveredOrders ?? 0],
                ["Cancelled", stats.cancelledOrders ?? 0],
                ["Total Revenue", money(stats.totalRevenue ?? 0)],
                ["Total Customers", stats.totalCustomers ?? 0],
                ["Total Products", stats.totalProducts ?? 0],
              ].map(([label, val]) => (
                <div key={label} className="rounded-2xl bg-sand p-4">
                  <p className="text-xs uppercase opacity-70">{label}</p>
                  <p className="mt-1 font-display text-2xl">{val}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              {[
                ["Daily Sales (Today)", reports.daily],
                ["Weekly Sales (7d)", reports.weekly],
                ["Monthly Sales (30d)", reports.monthly],
              ].map(([title, data]) => (
                <div key={title} className="rounded-2xl bg-sage/60 p-5">
                  <p className="text-xs font-semibold uppercase opacity-75">{title}</p>
                  <p className="mt-1 font-display text-2xl">{money(data?.revenue ?? 0)}</p>
                  <p className="text-xs opacity-80">{data?.orders ?? 0} orders</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ORDERS */}
        {tab === "orders" && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              {["ALL", ...ORDER_STATUSES].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setOrderFilter(s)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    orderFilter === s ? "bg-leaf text-white" : "bg-sand text-ink"
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>

            {!filteredOrders.length ? (
              <p className="rounded-2xl bg-sand p-6 text-sm">No orders found in this filter.</p>
            ) : (
              <div className="overflow-x-auto rounded-2xl border border-sand">
                <table className="w-full text-left text-sm">
                  <thead className="bg-sand/60">
                    <tr>
                      <th className="p-3">Order ID</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Total</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">MaxMart</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((o) => (
                      <tr key={o.reference} className="border-t border-sand">
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(o)}
                            className="font-semibold text-leaf underline"
                          >
                            {o.reference}
                          </button>
                          <div className="text-xs opacity-70">
                            {new Date(o.createdAt).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="p-3">
                          <div>{o.customer?.name}</div>
                          <div className="text-xs opacity-70">
                            {o.customer?.phone} · {o.customer?.city}
                          </div>
                        </td>
                        <td className="p-3 font-semibold">{money(o.cod_amount)}</td>
                        <td className="p-3">
                          <select
                            value={o.orderStatus || "Pending"}
                            disabled={busy === `status-${o.reference}`}
                            onChange={(e) => updateOrderStatus(o.reference, e.target.value)}
                            className="rounded-lg border border-sand bg-white px-2 py-1 text-xs"
                          >
                            {ORDER_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3 text-xs">
                          <div>{o.maxum?.order_number || o.maxum?.submissionStatus || "pending"}</div>
                          <div className="opacity-70">{o.maxum?.status}</div>
                        </td>
                        <td className="p-3">
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedOrder(o)}
                              className="btn alt !px-2.5 !py-1 text-xs"
                            >
                              Details
                            </button>
                            {!o.maxum?.submitted && (
                              <button
                                type="button"
                                onClick={() => retryMaxMart(o.reference)}
                                disabled={busy === `retry-${o.reference}`}
                                className="btn !px-2.5 !py-1 text-xs"
                              >
                                Retry 3PL
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => syncMaxMartOrder(o.reference)}
                              disabled={busy === `sync-${o.reference}`}
                              className="btn alt !px-2.5 !py-1 text-xs"
                            >
                              Sync
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {selectedOrder && (
              <div className="space-y-4 rounded-2xl border border-leaf/30 bg-sand/60 p-6 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand pb-3">
                  <div>
                    <h2 className="font-display text-2xl">Order {selectedOrder.reference}</h2>
                    <p className="text-xs opacity-75">
                      Placed: {new Date(selectedOrder.createdAt).toLocaleString()} · Payment:{" "}
                      {selectedOrder.paymentMethod || "COD"} ({selectedOrder.paymentStatus || "pending"})
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="btn alt !px-3 !py-1 text-xs"
                  >
                    Close
                  </button>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="rounded-xl bg-paper p-4 space-y-1">
                    <p className="font-semibold">Customer Details</p>
                    <p>{selectedOrder.customer?.name}</p>
                    <p>{selectedOrder.customer?.phone}</p>
                    {selectedOrder.customer?.email && <p>{selectedOrder.customer.email}</p>}
                    <p className="text-xs opacity-80">
                      {selectedOrder.customer?.address}, {selectedOrder.customer?.city}
                    </p>
                  </div>
                  <div className="rounded-xl bg-paper p-4 space-y-1">
                    <p className="font-semibold">MaxMart 3PL Status</p>
                    <p>MaxMart Order ID: {selectedOrder.maxum?.order_number || "Not assigned"}</p>
                    <p>Submission: {selectedOrder.maxum?.submissionStatus || "pending"}</p>
                    <p>Fulfillment: {selectedOrder.maxum?.status || "—"}</p>
                    <p>
                      Advance (Rs 200):{" "}
                      {selectedOrder.maxum?.advance?.paid ? "Paid" : "Awaiting advance"}
                    </p>
                    {selectedOrder.maxum?.tracking_number && (
                      <p>
                        Tracking: {selectedOrder.maxum.courier} —{" "}
                        {selectedOrder.maxum.tracking_number}
                      </p>
                    )}
                    {selectedOrder.maxum?.last_error && (
                      <p className="text-xs font-semibold text-ink">
                        Error: {selectedOrder.maxum.last_error}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => cancelMaxMartOrder(selectedOrder.reference)}
                        className="btn alt !px-3 !py-1 text-xs"
                      >
                        Cancel Order
                      </button>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-paper p-4">
                  <p className="mb-2 font-semibold">Ordered Products</p>
                  <div className="space-y-2">
                    {selectedOrder.items.map((item) => (
                      <div key={item.sku} className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          {item.image && (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="h-10 w-10 rounded-lg object-cover"
                            />
                          )}
                          <div>
                            <p className="font-semibold">{item.name}</p>
                            <p className="text-xs opacity-70">
                              SKU: {item.sku} · Qty: {item.quantity} × {money(item.unitPrice)}
                            </p>
                          </div>
                        </div>
                        <span className="font-semibold">{money(item.lineTotal)}</span>
                      </div>
                    ))}
                  </div>
                  <div className="mt-3 border-t border-sand pt-2 text-right font-semibold">
                    Total: {money(selectedOrder.cod_amount)}
                  </div>
                </div>

                {selectedOrder.history?.length > 0 && (
                  <div className="rounded-xl bg-paper p-4">
                    <p className="mb-2 font-semibold">Status History</p>
                    <ul className="space-y-1 text-xs">
                      {selectedOrder.history.map((h, i) => (
                        <li key={h.id || i}>
                          <b>{h.status}</b> ({h.source}) — {h.note} ·{" "}
                          {new Date(h.createdAt).toLocaleString()}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* PRODUCTS */}
        {tab === "products" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <input
                value={prodQuery}
                onChange={(e) => setProdQuery(e.target.value)}
                placeholder="Search SKU or product name..."
                className="field max-w-xs"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setEditProd({
                      sku: "",
                      name: "",
                      category: categories[0]?.slug || "kitchen-home",
                      price: 1000,
                      stockQty: 25,
                      inStock: true,
                      isActive: true,
                      image: "",
                      text: "",
                    })
                  }
                  className="btn !px-4 !py-2 text-xs"
                >
                  + Add Product
                </button>
                <button
                  type="button"
                  onClick={seedProducts}
                  disabled={busy === "seed"}
                  className="btn alt !px-4 !py-2 text-xs"
                >
                  {busy === "seed" ? "Syncing..." : "Seed 299 Products to DB"}
                </button>
              </div>
            </div>

            {editProd && (
              <form onSubmit={saveProduct} className="space-y-3 rounded-2xl bg-sand p-5 text-sm">
                <h3 className="font-display text-xl">
                  {editProd.id ? `Edit ${editProd.sku}` : "Add New Product"}
                </h3>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input
                    required
                    value={editProd.sku}
                    onChange={(e) => setEditProd({ ...editProd, sku: e.target.value })}
                    placeholder="SKU"
                    className="field"
                  />
                  <input
                    required
                    value={editProd.name}
                    onChange={(e) => setEditProd({ ...editProd, name: e.target.value })}
                    placeholder="Product Name"
                    className="field sm:col-span-2"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <select
                    value={editProd.category}
                    onChange={(e) => setEditProd({ ...editProd, category: e.target.value })}
                    className="field"
                  >
                    {categories.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    required
                    value={editProd.price}
                    onChange={(e) => setEditProd({ ...editProd, price: e.target.value })}
                    placeholder="Selling Price (PKR)"
                    className="field"
                  />
                  <input
                    type="number"
                    value={editProd.stockQty ?? 25}
                    onChange={(e) => setEditProd({ ...editProd, stockQty: e.target.value })}
                    placeholder="Stock Qty"
                    className="field"
                  />
                </div>
                <input
                  value={editProd.image || ""}
                  onChange={(e) => setEditProd({ ...editProd, image: e.target.value, images: [e.target.value] })}
                  placeholder="Primary Image URL (https://...)"
                  className="field"
                />
                <input
                  value={editProd.text || ""}
                  onChange={(e) => setEditProd({ ...editProd, text: e.target.value })}
                  placeholder="Short summary"
                  className="field"
                />
                <div className="flex flex-wrap gap-4">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={Boolean(editProd.inStock)}
                      onChange={(e) => setEditProd({ ...editProd, inStock: e.target.checked })}
                    />
                    In Stock
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={editProd.isActive !== false}
                      onChange={(e) => setEditProd({ ...editProd, isActive: e.target.checked })}
                    />
                    Active on Storefront
                  </label>
                </div>
                <div className="flex gap-2">
                  <button type="submit" disabled={busy === "save-prod"} className="btn">
                    Save Product
                  </button>
                  <button type="button" onClick={() => setEditProd(null)} className="btn alt">
                    Cancel
                  </button>
                </div>
              </form>
            )}

            <div className="overflow-x-auto rounded-2xl border border-sand">
              <table className="w-full text-left text-sm">
                <thead className="bg-sand/60">
                  <tr>
                    <th className="p-3">SKU</th>
                    <th className="p-3">Product</th>
                    <th className="p-3">Selling Price</th>
                    <th className="p-3">Wholesale</th>
                    <th className="p-3">Stock</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((p) => {
                    const s = syncedMap[p.sku];
                    return (
                      <tr key={p.sku} className="border-t border-sand">
                        <td className="p-3 font-mono text-xs">{p.sku}</td>
                        <td className="p-3">
                          <div className="flex items-center gap-2">
                            {p.image && (
                              <img src={p.image} alt="" className="h-8 w-8 rounded object-cover" />
                            )}
                            <span>{p.name}</span>
                          </div>
                        </td>
                        <td className="p-3 font-semibold">{money(p.price)}</td>
                        <td className="p-3">
                          {s ? money(s.wholesale_price) : p.wholesalePrice ? money(p.wholesalePrice) : "—"}
                        </td>
                        <td className="p-3">
                          {p.inStock ? (
                            <span className="text-leaf">In stock ({p.stockQty ?? 25})</span>
                          ) : (
                            <span className="opacity-60">Out of stock</span>
                          )}
                        </td>
                        <td className="p-3">
                          <button
                            type="button"
                            onClick={() => setEditProd(p)}
                            className="btn alt !px-3 !py-1 text-xs"
                          >
                            Edit
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* CATEGORIES */}
        {tab === "categories" && (
          <div className="space-y-6">
            <form onSubmit={saveCategory} className="grid gap-3 rounded-2xl bg-sand p-5 text-sm sm:grid-cols-4">
              <input
                required
                value={newCat.name}
                onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                placeholder="Category Name"
                className="field"
              />
              <input
                value={newCat.icon}
                onChange={(e) => setNewCat({ ...newCat, icon: e.target.value })}
                placeholder="Icon"
                className="field"
              />
              <input
                value={newCat.image}
                onChange={(e) => setNewCat({ ...newCat, image: e.target.value })}
                placeholder="Image URL"
                className="field"
              />
              <button type="submit" disabled={busy === "save-cat"} className="btn">
                Save Category
              </button>
            </form>
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {categories.map((c) => (
                <div key={c.slug} className="rounded-2xl bg-sand p-4 text-sm">
                  <p className="font-semibold">
                    {c.icon} {c.name}
                  </p>
                  <p className="text-xs opacity-75">{c.slug}</p>
                  <p className="mt-1 text-xs">{c.text}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* CUSTOMERS */}
        {tab === "customers" && (
          <div className="overflow-x-auto rounded-2xl border border-sand">
            <table className="w-full text-left text-sm">
              <thead className="bg-sand/60">
                <tr>
                  <th className="p-3">Name</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Phone</th>
                  <th className="p-3">Orders</th>
                  <th className="p-3">Total Spent</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id} className="border-t border-sand">
                    <td className="p-3 font-semibold">{c.name}</td>
                    <td className="p-3">{c.email}</td>
                    <td className="p-3">{c.phone}</td>
                    <td className="p-3">{c.ordersCount}</td>
                    <td className="p-3">{money(c.totalSpent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* NEWSLETTER */}
        {tab === "newsletter" && (
          <div className="overflow-x-auto rounded-2xl border border-sand">
            <table className="w-full text-left text-sm">
              <thead className="bg-sand/60">
                <tr>
                  <th className="p-3">Email</th>
                  <th className="p-3">Subscribed</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {subscribers.map((s) => (
                  <tr key={s.id} className="border-t border-sand">
                    <td className="p-3">{s.email}</td>
                    <td className="p-3 text-xs">{new Date(s.created_at).toLocaleString()}</td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => removeSubscriber(s.id)}
                        className="btn alt !px-3 !py-1 text-xs"
                      >
                        Remove
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* REPORTS */}
        {tab === "reports" && (
          <div className="grid gap-4 md:grid-cols-3">
            {[
              ["Daily Sales Report", reports.daily],
              ["Weekly Sales Report", reports.weekly],
              ["Monthly Sales Report", reports.monthly],
            ].map(([title, data]) => (
              <div key={title} className="rounded-2xl bg-sand p-6 space-y-2">
                <h2 className="font-display text-xl">{title}</h2>
                <p className="text-3xl font-display text-leaf">{money(data?.revenue ?? 0)}</p>
                <p className="text-sm">{data?.orders ?? 0} orders recorded</p>
              </div>
            ))}
          </div>
        )}

        {/* MAXMART 3PL */}
        {tab === "maxmart" && (
          <div className="space-y-6">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl bg-sand p-5">
                <p className="text-xs uppercase opacity-70">API Connection</p>
                <p className="mt-1 font-display text-2xl">
                  {ping?.connected ? "Live Connected" : "Not Connected"}
                </p>
                <p className="mt-1 text-xs opacity-80">{ping?.message || ping?.error}</p>
              </div>
              <div className="rounded-2xl bg-sand p-5">
                <p className="text-xs uppercase opacity-70">Supplier Balance</p>
                <p className="mt-1 font-display text-2xl">
                  {balance ? money(Number(balance.payable_now || 0)) : "—"}
                </p>
                <p className="mt-1 text-xs opacity-80">{balance?.note || "Payable now"}</p>
              </div>
              <div className="rounded-2xl bg-sand p-5">
                <p className="text-xs uppercase opacity-70">Catalogue Sync</p>
                <p className="mt-1 font-display text-2xl">
                  {sync?.lastSyncedAt ? `${sync.matchedCount} SKUs` : "Not Synced"}
                </p>
                <button
                  type="button"
                  onClick={async () => {
                    const r = await fetch("/api/maxummart/sync", { method: "POST" }).then((x) => x.json());
                    if (r.ok) {
                      setSync(r.sync);
                      setNotice(`Synced ${r.sync.matchedCount} SKUs.`);
                    }
                  }}
                  className="btn mt-3 !px-3 !py-1.5 text-xs"
                >
                  Sync Catalogue
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="font-display text-xl">MaxMart API Logs ({logs.length})</h2>
              <div className="overflow-x-auto rounded-2xl border border-sand">
                <table className="w-full text-left text-xs">
                  <thead className="bg-sand/60">
                    <tr>
                      <th className="p-2.5">Time</th>
                      <th className="p-2.5">Order Ref</th>
                      <th className="p-2.5">Action</th>
                      <th className="p-2.5">Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {logs.map((l) => (
                      <tr key={l.id} className="border-t border-sand">
                        <td className="p-2.5">{new Date(l.created_at).toLocaleString()}</td>
                        <td className="p-2.5">{l.order_reference || "—"}</td>
                        <td className="p-2.5">{l.action}</td>
                        <td className="p-2.5">
                          {l.success ? "OK" : `Failed: ${l.error_message}`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SETTINGS */}
        {tab === "settings" && (
          <div className="space-y-4 rounded-2xl bg-sand p-6 text-sm">
            <h2 className="font-display text-xl">System &amp; Environment Status</h2>
            <p>
              <b>Database:</b> {env.database?.provider} —{" "}
              {env.database?.connected ? "CONNECTED" : env.database?.message}
            </p>
            <p>
              <b>Email Service (Resend):</b>{" "}
              {env.emailConfigured ? "CONFIGURED" : "NOT CONFIGURED (set RESEND_API_KEY)"}
            </p>
            <p>
              <b>MaxMart 3PL API:</b>{" "}
              {env.maxmartLive ? "LIVE KEY CONFIGURED" : "NOT CONFIGURED (set MAXUMMART_API_KEY)"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  return (
    <Suspense fallback={<p>Loading Admin Dashboard...</p>}>
      <AdminInner />
    </Suspense>
  );
}
