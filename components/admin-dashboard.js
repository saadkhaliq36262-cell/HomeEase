"use client";
import { useEffect, useMemo, useState } from "react";
import { products, money } from "@/lib/data";

export default function AdminDashboard() {
  const [ping, setPing] = useState(null);
  const [balance, setBalance] = useState(null);
  const [sync, setSync] = useState(null);
  const [orders, setOrders] = useState([]);
  const [query, setQuery] = useState("");
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");

  const loadAll = async () => {
    const [pRes, bRes, sRes, oRes] = await Promise.all([
      fetch("/api/maxummart/ping").then((r) => r.json()).catch(() => null),
      fetch("/api/maxummart/balance").then((r) => r.json()).catch(() => null),
      fetch("/api/maxummart/sync").then((r) => r.json()).catch(() => null),
      fetch("/api/orders").then((r) => r.json()).catch(() => null),
    ]);
    if (pRes) setPing(pRes);
    if (bRes?.balance) setBalance(bRes.balance);
    if (sRes?.sync) setSync(sRes.sync);
    if (oRes?.orders) setOrders(oRes.orders);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const testPing = async () => {
    setBusy("ping");
    setNotice("");
    try {
      const r = await fetch("/api/maxummart/ping").then((x) => x.json());
      setPing(r);
      setNotice(r.message || (r.connected ? "Connected" : "Mock mode"));
    } finally {
      setBusy("");
    }
  };

  const syncCatalogue = async () => {
    setBusy("sync");
    setNotice("");
    try {
      const r = await fetch("/api/maxummart/sync", { method: "POST" }).then((x) => x.json());
      if (r.ok) {
        setSync(r.sync);
        setNotice(
          `Synced ${r.sync.matchedCount} SKUs (${r.sync.mode} mode). HomeEase selling prices were preserved.`
        );
      } else {
        setNotice(r.error || "Sync failed");
      }
    } finally {
      setBusy("");
    }
  };

  const refreshOrder = async (reference) => {
    setBusy(`sync-${reference}`);
    try {
      const r = await fetch(`/api/orders/${encodeURIComponent(reference)}/sync`, {
        method: "POST",
      }).then((x) => x.json());
      if (r.ok) {
        setOrders((prev) => prev.map((o) => (o.reference === reference ? r.order : o)));
      }
    } finally {
      setBusy("");
    }
  };

  const cancelOrder = async (reference) => {
    setBusy(`cancel-${reference}`);
    setNotice("");
    try {
      const r = await fetch(`/api/orders/${encodeURIComponent(reference)}/cancel`, {
        method: "POST",
      }).then((x) => x.json());
      if (r.ok) {
        setOrders((prev) => prev.map((o) => (o.reference === reference ? r.order : o)));
        setNotice(`Order ${reference} cancelled.`);
      } else {
        setNotice(r.error || "Could not cancel order.");
      }
    } finally {
      setBusy("");
    }
  };

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? products.filter(
          (p) =>
            p.sku.toLowerCase().includes(q) ||
            p.name.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q)
        )
      : products;
    return list.slice(0, 50);
  }, [query]);

  const syncedMap = sync?.productsBySku || {};

  return (
    <div className="space-y-8">
      {notice && (
        <div className="rounded-xl bg-sage px-4 py-3 text-sm font-semibold text-ink">
          {notice}
        </div>
      )}

      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl bg-sand p-5">
          <p className="text-xs uppercase tracking-wide opacity-70">Connection Status</p>
          <p className="mt-1 font-display text-2xl">
            {ping?.connected ? "Live Connected" : ping?.mode === "mock" ? "Mock / Dev Mode" : "Checking..."}
          </p>
          <p className="mt-1 text-xs opacity-80">{ping?.message || ""}</p>
          <button
            type="button"
            onClick={testPing}
            disabled={busy === "ping"}
            className="btn mt-4 !px-4 !py-2 text-sm"
          >
            {busy === "ping" ? "Testing..." : "Test Connection (GET /ping)"}
          </button>
        </div>

        <div className="rounded-2xl bg-sand p-5">
          <p className="text-xs uppercase tracking-wide opacity-70">Supplier Balance</p>
          <p className="mt-1 font-display text-2xl">
            {balance ? money(Number(balance.payable_now || 0)) : "—"}
          </p>
          <p className="mt-1 text-xs opacity-80">
            {balance?.note || `Mode: ${balance?.mode || "—"} | Payable now`}
          </p>
        </div>

        <div className="rounded-2xl bg-sand p-5">
          <p className="text-xs uppercase tracking-wide opacity-70">Catalogue Sync</p>
          <p className="mt-1 font-display text-2xl">
            {sync?.lastSyncedAt ? `${sync.matchedCount} SKUs Matched` : "Not Synced Yet"}
          </p>
          <p className="mt-1 text-xs opacity-80">
            {sync?.lastSyncedAt
              ? `Last synced: ${new Date(sync.lastSyncedAt).toLocaleString()}`
              : "Matches supplier wholesale prices & stock by exact SKU."}
          </p>
          <button
            type="button"
            onClick={syncCatalogue}
            disabled={busy === "sync"}
            className="btn mt-4 !px-4 !py-2 text-sm"
          >
            {busy === "sync" ? "Syncing..." : "Sync Catalogue"}
          </button>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="h2 !mt-0">Orders &amp; 3PL Fulfilment ({orders.length})</h2>
          <button type="button" onClick={loadAll} className="btn alt !px-4 !py-2 text-sm">
            Refresh All
          </button>
        </div>
        {!orders.length ? (
          <p className="rounded-2xl bg-sand p-5 text-sm">
            No COD orders placed yet. Orders submitted at checkout appear here with their Maxum
            Mart reference, Rs. 200 advance status, delivery status, and courier tracking.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-sand">
            <table className="w-full text-left text-sm">
              <thead className="bg-sand/60">
                <tr>
                  <th className="p-3">HomeEase Ref</th>
                  <th className="p-3">Maxum Mart Ref</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">COD</th>
                  <th className="p-3">Rs. 200 Advance</th>
                  <th className="p-3">Delivery Status</th>
                  <th className="p-3">Courier Tracking</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => {
                  const adv = o.maxum?.advance || { required: 200, paid: false };
                  const canCancel = ["received", "confirmed", "awaiting_advance"].includes(
                    o.maxum?.status
                  );
                  return (
                    <tr key={o.reference} className="border-t border-sand">
                      <td className="p-3 font-semibold">{o.reference}</td>
                      <td className="p-3">
                        {o.maxum?.order_number || "—"}
                        {o.maxum?.mode === "mock" && (
                          <span className="ml-1 rounded bg-sand px-1.5 py-0.5 text-xs">mock</span>
                        )}
                      </td>
                      <td className="p-3">
                        <div>{o.customer?.name}</div>
                        <div className="text-xs opacity-70">
                          {o.customer?.city} · {o.customer?.phone}
                        </div>
                      </td>
                      <td className="p-3">{money(o.cod_amount)}</td>
                      <td className="p-3">
                        {adv.paid ? "Paid" : `Required (Rs ${adv.required ?? 200})`}
                      </td>
                      <td className="p-3">{o.maxum?.status || "pending"}</td>
                      <td className="p-3">
                        {o.maxum?.tracking_number ? (
                          <div>
                            <div>{o.maxum.courier || "Courier"}</div>
                            {o.maxum.tracking_url ? (
                              <a
                                href={o.maxum.tracking_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-leaf underline"
                              >
                                {o.maxum.tracking_number}
                              </a>
                            ) : (
                              <span>{o.maxum.tracking_number}</span>
                            )}
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="p-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => refreshOrder(o.reference)}
                            disabled={busy === `sync-${o.reference}`}
                            className="btn alt !px-3 !py-1 text-xs"
                          >
                            Sync
                          </button>
                          {canCancel && (
                            <button
                              type="button"
                              onClick={() => cancelOrder(o.reference)}
                              disabled={busy === `cancel-${o.reference}`}
                              className="btn alt !px-3 !py-1 text-xs"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="h2 !mt-0">
            Product Sync &amp; Wholesale Prices ({products.length} total, showing {filteredProducts.length})
          </h2>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search SKU or product name..."
            className="field max-w-xs"
          />
        </div>
        <div className="overflow-x-auto rounded-2xl border border-sand">
          <table className="w-full text-left text-sm">
            <thead className="bg-sand/60">
              <tr>
                <th className="p-3">SKU</th>
                <th className="p-3">Product</th>
                <th className="p-3">HomeEase Selling Price</th>
                <th className="p-3">Supplier Wholesale</th>
                <th className="p-3">Stock</th>
              </tr>
            </thead>
            <tbody>
              {filteredProducts.map((p) => {
                const s = syncedMap[p.sku];
                const inStock = s ? s.in_stock : p.inStock;
                return (
                  <tr key={p.id} className="border-t border-sand">
                    <td className="p-3 font-mono text-xs">{p.sku}</td>
                    <td className="p-3">{p.name}</td>
                    <td className="p-3 font-semibold">{money(p.price)}</td>
                    <td className="p-3">
                      {s ? money(s.wholesale_price) : <span className="opacity-60">Not synced</span>}
                    </td>
                    <td className="p-3">
                      {inStock ? (
                        <span className="text-leaf">
                          In stock{s?.stock != null ? ` (${s.stock})` : ""}
                        </span>
                      ) : (
                        <span className="opacity-60">Out of stock</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
