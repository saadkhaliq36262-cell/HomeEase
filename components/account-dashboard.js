"use client";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useStore } from "./store";
import { Grid } from "./ui";
import { products, money, SITE } from "@/lib/data";

const STATUS_LABELS = {
  awaiting_advance: "Awaiting Advance",
  received: "Received",
  confirmed: "Confirmed",
  packed: "Packed",
  shipped: "Shipped",
  delivered: "Delivered",
  returned: "Returned",
  cancelled: "Cancelled",
  pending_submission: "Pending Submission",
  submission_failed: "Submission Failed",
};

const TRACK_STEPS = ["awaiting_advance", "received", "confirmed", "packed", "shipped", "delivered"];

function formatStatus(s) {
  return STATUS_LABELS[s] || s || "Pending";
}

function AccountInner() {
  const router = useRouter();
  const params = useSearchParams();
  const initialTab = params.get("tab") || "overview";
  const { user, authReady, setUser, logout, wish } = useStore();

  const [tab, setTab] = useState(initialTab);
  const [orders, setOrders] = useState([]);
  const [selectedRef, setSelectedRef] = useState(null);
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    const t = params.get("tab");
    if (t) setTab(t);
  }, [params]);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    try {
      const r = await fetch("/api/account/orders", { cache: "no-store" });
      const d = await r.json();
      if (d.ok) setOrders(d.orders || []);
    } catch {}
  }, [user]);

  useEffect(() => {
    if (user) loadOrders();
  }, [user, loadOrders]);

  const syncOrder = useCallback(async (reference) => {
    setBusy(`sync-${reference}`);
    try {
      const r = await fetch(`/api/account/orders/${encodeURIComponent(reference)}/sync`, {
        method: "POST",
      });
      const d = await r.json();
      if (d.ok) {
        setOrders((prev) => prev.map((o) => (o.reference === reference ? d.order : o)));
      }
    } finally {
      setBusy("");
    }
  }, []);

  // Scheduled polling every 60s on Tracking / Orders tabs for active orders
  useEffect(() => {
    if (!user || (tab !== "tracking" && tab !== "orders")) return;
    const active = orders.filter(
      (o) => !["delivered", "returned", "cancelled"].includes(o.maxum?.status)
    );
    if (!active.length) return;
    const timer = setInterval(() => {
      active.slice(0, 5).forEach((o) => syncOrder(o.reference));
    }, 60000);
    return () => clearInterval(timer);
  }, [user, tab, orders, syncOrder]);

  const wishProducts = useMemo(() => products.filter((p) => wish.includes(p.id)), [wish]);

  if (!authReady) return <p>Loading your account...</p>;

  if (!user) {
    return (
      <div className="mx-auto max-w-lg space-y-4 rounded-3xl bg-sand p-8 text-center">
        <h1 className="font-display text-3xl">My Account</h1>
        <p className="text-sm opacity-85">
          Sign in or create a HomeEase account to view your orders, track deliveries, and manage
          saved addresses.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link href="/login" className="btn">
            Login
          </Link>
          <Link href="/signup" className="btn alt">
            Sign Up
          </Link>
        </div>
      </div>
    );
  }

  const updateProfile = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    setBusy("profile");
    try {
      const f = new FormData(e.currentTarget);
      const r = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(f.get("name") || "").trim(),
          phone: String(f.get("phone") || "").trim(),
        }),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) {
        setErr(d.error || "Could not update profile.");
        return;
      }
      setUser(d.user);
      setMsg("Personal information updated.");
    } finally {
      setBusy("");
    }
  };

  const addAddress = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    setBusy("addr");
    const form = e.currentTarget;
    try {
      const f = new FormData(form);
      const r = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          addAddress: {
            label: String(f.get("label") || "Home").trim(),
            name: String(f.get("name") || user.name).trim(),
            phone: String(f.get("phone") || user.phone).trim(),
            city: String(f.get("city") || "").trim(),
            address: String(f.get("address") || "").trim(),
            isDefault: f.get("isDefault") === "on",
          },
        }),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) {
        setErr(d.error || "Could not save address.");
        return;
      }
      setUser(d.user);
      form.reset();
      setMsg("Address saved.");
    } finally {
      setBusy("");
    }
  };

  const addressAction = async (payload) => {
    setMsg("");
    setErr("");
    const r = await fetch("/api/account/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const d = await r.json();
    if (d.ok) setUser(d.user);
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    setBusy("pwd");
    const form = e.currentTarget;
    try {
      const f = new FormData(form);
      const r = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: String(f.get("currentPassword") || ""),
          newPassword: String(f.get("newPassword") || ""),
          confirmPassword: String(f.get("confirmPassword") || ""),
        }),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) {
        setErr(d.error || "Could not update password.");
        return;
      }
      form.reset();
      setMsg(d.message || "Password updated.");
    } finally {
      setBusy("");
    }
  };

  const resendVerification = async () => {
    setMsg("");
    setErr("");
    setBusy("verify");
    try {
      const r = await fetch("/api/auth/verify-email", { method: "POST" });
      const d = await r.json();
      if (d.emailSent) setMsg("Verification email sent to " + user.email);
      else setErr(d.reason || "Email provider not configured yet (RESEND_API_KEY missing).");
    } finally {
      setBusy("");
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push("/");
  };

  const navItems = [
    ["overview", "Account Overview"],
    ["profile", "Personal Information"],
    ["orders", `My Orders (${orders.length})`],
    ["tracking", "Order Tracking"],
    ["wishlist", `My Wishlist (${wishProducts.length})`],
    ["addresses", `Saved Addresses (${user.addresses?.length || 0})`],
    ["password", "Change Password"],
  ];

  const selectedOrder = orders.find((o) => o.reference === selectedRef) || orders[0] || null;

  return (
    <div className="grid gap-8 lg:grid-cols-4">
      <aside className="h-fit space-y-2 rounded-2xl bg-sand p-4 lg:col-span-1">
        <div className="border-b border-paper/60 px-2 pb-3">
          <p className="font-display text-xl">{user.name}</p>
          <p className="text-xs opacity-75">{user.email}</p>
        </div>
        <nav className="flex flex-col gap-1 text-sm">
          {navItems.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setTab(key);
                setMsg("");
                setErr("");
              }}
              className={`rounded-xl px-3 py-2 text-left transition ${
                tab === key ? "bg-leaf font-semibold text-white" : "hover:bg-paper/70"
              }`}
            >
              {label}
            </button>
          ))}
          <button
            type="button"
            onClick={handleLogout}
            className="mt-2 rounded-xl px-3 py-2 text-left font-semibold text-ink hover:bg-paper/70"
          >
            Logout
          </button>
        </nav>
      </aside>

      <div className="space-y-6 lg:col-span-3">
        {msg && <div className="rounded-xl bg-sage px-4 py-3 text-sm font-semibold">{msg}</div>}
        {err && <div className="rounded-xl bg-sand px-4 py-3 text-sm font-semibold">{err}</div>}

        {tab === "overview" && (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl bg-sand p-5">
                <p className="text-xs uppercase opacity-70">Total Orders</p>
                <p className="mt-1 font-display text-3xl">{orders.length}</p>
              </div>
              <div className="rounded-2xl bg-sand p-5">
                <p className="text-xs uppercase opacity-70">Saved Addresses</p>
                <p className="mt-1 font-display text-3xl">{user.addresses?.length || 0}</p>
              </div>
              <div className="rounded-2xl bg-sand p-5">
                <p className="text-xs uppercase opacity-70">Email Status</p>
                <p className="mt-1 font-display text-2xl">
                  {user.emailVerified ? "Verified" : "Unverified"}
                </p>
                {!user.emailVerified && (
                  <button
                    type="button"
                    onClick={resendVerification}
                    disabled={busy === "verify"}
                    className="mt-2 text-xs font-semibold text-leaf underline"
                  >
                    {busy === "verify" ? "Sending..." : "Send verification email"}
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-2xl bg-sand p-6 text-sm space-y-2">
              <h2 className="font-display text-xl">Customer Support</h2>
              <p>
                Need help with an order? Contact HomeEase support directly:
              </p>
              <div className="flex flex-wrap gap-4 pt-1">
                <a href={`mailto:${SITE.email}`} className="font-semibold text-leaf underline">
                  {SITE.email}
                </a>
                <a href={`tel:${SITE.phone}`} className="font-semibold text-leaf underline">
                  Call: {SITE.phone}
                </a>
                <a
                  href={`https://wa.me/${SITE.whatsapp}`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-semibold text-leaf underline"
                >
                  WhatsApp: {SITE.phone}
                </a>
              </div>
            </div>
          </div>
        )}

        {tab === "profile" && (
          <form onSubmit={updateProfile} className="max-w-md space-y-4 rounded-2xl bg-sand p-6">
            <h2 className="font-display text-2xl">Personal Information</h2>
            <div>
              <label className="mb-1 block text-xs font-semibold">Full Name</label>
              <input name="name" required defaultValue={user.name} className="field" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Email Address</label>
              <input value={user.email} disabled className="field opacity-70" />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Phone Number</label>
              <input
                name="phone"
                required
                defaultValue={user.phone}
                pattern="(\+92|0)3[0-9]{2}[ \-]?[0-9]{7}"
                className="field"
              />
            </div>
            <button type="submit" disabled={busy === "profile"} className="btn">
              {busy === "profile" ? "Saving..." : "Save Changes"}
            </button>
          </form>
        )}

        {tab === "orders" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-2xl">My Orders</h2>
              <button type="button" onClick={loadOrders} className="btn alt !px-4 !py-1.5 text-xs">
                Refresh
              </button>
            </div>
            {!orders.length ? (
              <div className="rounded-2xl bg-sand p-6 text-sm">
                <p className="mb-3">You have not placed any orders yet.</p>
                <Link href="/shop" className="btn">
                  Start Shopping
                </Link>
              </div>
            ) : (
              orders.map((o) => {
                const adv = o.maxum?.advance || { required: 200, paid: false };
                return (
                  <div key={o.reference} className="space-y-3 rounded-2xl border border-sand bg-paper p-5 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand pb-3">
                      <div>
                        <p className="font-semibold">HomeEase Order: {o.reference}</p>
                        <p className="text-xs opacity-75">
                          Placed on {new Date(o.createdAt).toLocaleString()} · Payment: Cash on Delivery
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-leaf px-3 py-1 text-xs font-semibold text-white">
                          {o.orderStatus || "Pending"}
                        </span>
                        <span className="rounded-full bg-sage px-3 py-1 text-xs font-semibold">
                          3PL: {formatStatus(o.maxum?.status)}
                        </span>
                        <button
                          type="button"
                          onClick={() => syncOrder(o.reference)}
                          disabled={busy === `sync-${o.reference}`}
                          className="btn alt !px-3 !py-1 text-xs"
                        >
                          {busy === `sync-${o.reference}` ? "Syncing..." : "Sync Status"}
                        </button>
                      </div>
                    </div>

                    <ul className="space-y-1">
                      {o.items.map((item) => (
                        <li key={item.sku} className="flex justify-between">
                          <span>
                            {item.name} ({item.sku}) × {item.quantity}
                          </span>
                          <span className="font-semibold">{money(item.lineTotal)}</span>
                        </li>
                      ))}
                    </ul>

                    <div className="grid gap-2 rounded-xl bg-sand/70 p-3 text-xs sm:grid-cols-2">
                      <p>
                        <b>Total Amount (COD):</b> {money(o.cod_amount)}
                      </p>
                      <p>
                        <b>Supplier Reference:</b> {o.maxum?.order_number || "Pending"}
                      </p>
                      <p>
                        <b>Confirmation Advance (Rs. 200):</b>{" "}
                        {adv.paid ? "Paid" : "Awaiting advance"}
                      </p>
                      <p>
                        <b>Tracking:</b>{" "}
                        {o.maxum?.tracking_number ? (
                          o.maxum.tracking_url ? (
                            <a
                              href={o.maxum.tracking_url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-leaf underline"
                            >
                              {o.maxum.courier || "Courier"} — {o.maxum.tracking_number}
                            </a>
                          ) : (
                            `${o.maxum.courier || "Courier"} — ${o.maxum.tracking_number}`
                          )
                        ) : (
                          "Not assigned yet"
                        )}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === "tracking" && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl">Order Tracking</h2>
            {!orders.length ? (
              <p className="rounded-2xl bg-sand p-6 text-sm">No orders to track yet.</p>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {orders.map((o) => (
                    <button
                      key={o.reference}
                      type="button"
                      onClick={() => setSelectedRef(o.reference)}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold ${
                        selectedOrder?.reference === o.reference
                          ? "bg-leaf text-white"
                          : "bg-sand text-ink"
                      }`}
                    >
                      {o.reference}
                    </button>
                  ))}
                </div>

                {selectedOrder && (
                  <div className="space-y-4 rounded-2xl bg-sand p-6 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="font-display text-xl">{selectedOrder.reference}</p>
                        <p className="text-xs opacity-75">
                          Supplier Ref: {selectedOrder.maxum?.order_number || "Pending"}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => syncOrder(selectedOrder.reference)}
                        disabled={busy === `sync-${selectedOrder.reference}`}
                        className="btn !px-4 !py-1.5 text-xs"
                      >
                        {busy === `sync-${selectedOrder.reference}`
                          ? "Checking..."
                          : "Refresh Tracking"}
                      </button>
                    </div>

                    {["cancelled", "returned"].includes(selectedOrder.maxum?.status) ? (
                      <div className="rounded-xl bg-paper p-4 font-semibold">
                        Current Status: {formatStatus(selectedOrder.maxum?.status)}
                      </div>
                    ) : (
                      <div className="grid gap-2 sm:grid-cols-6">
                        {TRACK_STEPS.map((st, idx) => {
                          const curIdx = TRACK_STEPS.indexOf(selectedOrder.maxum?.status);
                          const active = curIdx >= idx;
                          return (
                            <div
                              key={st}
                              className={`rounded-xl p-2.5 text-center text-xs font-semibold ${
                                active ? "bg-leaf text-white" : "bg-paper text-ink/60"
                              }`}
                            >
                              {formatStatus(st)}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="rounded-xl bg-paper p-4 space-y-1 text-xs">
                      <p>
                        <b>Courier:</b> {selectedOrder.maxum?.courier || "Awaiting courier assignment"}
                      </p>
                      <p>
                        <b>Tracking Number:</b>{" "}
                        {selectedOrder.maxum?.tracking_number || "Not issued yet"}
                      </p>
                      {selectedOrder.maxum?.tracking_url && (
                        <p>
                          <a
                            href={selectedOrder.maxum.tracking_url}
                            target="_blank"
                            rel="noreferrer"
                            className="font-semibold text-leaf underline"
                          >
                            Open Live Courier Tracking →
                          </a>
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {tab === "wishlist" && (
          <div className="space-y-4">
            <h2 className="font-display text-2xl">My Wishlist</h2>
            {wishProducts.length ? (
              <Grid items={wishProducts} />
            ) : (
              <div className="rounded-2xl bg-sand p-6 text-sm">
                Your wishlist is empty.{" "}
                <Link href="/shop" className="text-leaf underline">
                  Browse products
                </Link>
              </div>
            )}
          </div>
        )}

        {tab === "addresses" && (
          <div className="space-y-6">
            <h2 className="font-display text-2xl">Saved Addresses</h2>
            <div className="grid gap-4 md:grid-cols-2">
              {(user.addresses || []).map((a) => (
                <div key={a.id} className="space-y-2 rounded-2xl bg-sand p-4 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">
                      {a.label} {a.isDefault && "(Default)"}
                    </span>
                    <div className="flex gap-2 text-xs">
                      {!a.isDefault && (
                        <button
                          type="button"
                          onClick={() => addressAction({ defaultAddressId: a.id })}
                          className="text-leaf underline"
                        >
                          Set default
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => addressAction({ removeAddressId: a.id })}
                        className="underline opacity-75"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                  <p>{a.name} · {a.phone}</p>
                  <p className="text-xs opacity-85">{a.address}, {a.city}</p>
                </div>
              ))}
            </div>

            <form onSubmit={addAddress} className="max-w-lg space-y-3 rounded-2xl bg-sand p-6">
              <h3 className="font-display text-xl">Add New Address</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <input name="label" className="field" placeholder="Label (Home, Office)" defaultValue="Home" />
                <input name="city" required className="field" placeholder="City" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input name="name" required className="field" defaultValue={user.name} placeholder="Recipient Name" />
                <input name="phone" required className="field" defaultValue={user.phone} placeholder="Phone" />
              </div>
              <textarea name="address" required rows={2} className="field" placeholder="Complete street address" />
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="isDefault" defaultChecked /> Make default address
              </label>
              <button type="submit" disabled={busy === "addr"} className="btn">
                {busy === "addr" ? "Saving..." : "Save Address"}
              </button>
            </form>
          </div>
        )}

        {tab === "password" && (
          <form onSubmit={changePassword} className="max-w-md space-y-3 rounded-2xl bg-sand p-6">
            <h2 className="font-display text-2xl">Change Password</h2>
            <input
              name="currentPassword"
              required
              type="password"
              className="field"
              placeholder="Current Password"
            />
            <input
              name="newPassword"
              required
              minLength={8}
              type="password"
              className="field"
              placeholder="New Password (min 8 characters)"
            />
            <input
              name="confirmPassword"
              required
              minLength={8}
              type="password"
              className="field"
              placeholder="Confirm New Password"
            />
            <button type="submit" disabled={busy === "pwd"} className="btn">
              {busy === "pwd" ? "Updating..." : "Update Password"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default function AccountDashboard() {
  return (
    <Suspense fallback={<p>Loading account...</p>}>
      <AccountInner />
    </Suspense>
  );
}
