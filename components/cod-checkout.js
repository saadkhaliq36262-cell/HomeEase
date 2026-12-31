"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useStore } from "./store";
import { products, money, SITE } from "@/lib/data";

export default function CodCheckout() {
  const { cart, ready, clear, user } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [address, setAddress] = useState("");
  const refKey = useRef(`HE-${Date.now()}`);

  useEffect(() => {
    if (!user) return;
    const def = (user.addresses || []).find((a) => a.isDefault) || (user.addresses || [])[0];
    setName((v) => v || def?.name || user.name || "");
    setPhone((v) => v || def?.phone || user.phone || "");
    setEmail((v) => v || user.email || "");
    if (def) {
      setCity((v) => v || def.city || "");
      setAddress((v) => v || def.address || "");
    }
  }, [user]);

  const lines = useMemo(() => {
    return Object.entries(cart)
      .map(([id, quantity]) => {
        const p = products.find((x) => x.id === Number(id));
        return p ? { product: p, quantity } : null;
      })
      .filter(Boolean);
  }, [cart]);

  const subtotal = lines.reduce((s, l) => s + l.product.price * l.quantity, 0);
  const delivery = subtotal >= SITE.freeOver || subtotal === 0 ? 0 : SITE.delivery;
  const total = subtotal + delivery;

  if (!ready) return <p>Loading cart...</p>;

  if (result) {
    const { order, warning } = result;
    const adv = order.maxum?.advance || { required: 200, paid: false };
    return (
      <div className="space-y-4 rounded-2xl bg-sage p-8">
        <h2 className="font-display text-2xl">Order Confirmed</h2>
        <p>
          Thank you, <b>{order.customer.name}</b>. Your HomeEase reference is{" "}
          <b>{order.reference}</b> for <b>{money(order.cod_amount)}</b> (Cash on Delivery).
        </p>
        <div className="grid gap-2 rounded-xl bg-paper p-4 text-sm">
          <p>
            <b>Maxum Mart 3PL Reference:</b>{" "}
            {order.maxum?.order_number || "Pending submission"}
            {order.maxum?.mode === "mock" && (
              <span className="ml-2 rounded-full bg-sand px-2 py-0.5 text-xs">
                Mock / Dev Mode
              </span>
            )}
          </p>
          <p>
            <b>Fulfilment Status:</b> {order.maxum?.status || "pending"}
          </p>
          <p>
            <b>Confirmation Advance:</b> Rs {adv.required ?? 200} (
            {adv.paid ? "Paid" : "Awaiting advance"})
          </p>
        </div>
        {warning && (
          <p className="rounded-xl bg-sand p-3 text-sm text-ink">Note: {warning}</p>
        )}
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/shop" className="btn">
            Continue shopping
          </Link>
          <Link href="/account?tab=orders" className="btn alt">
            Track in My Account
          </Link>
        </div>
      </div>
    );
  }

  if (!lines.length) {
    return (
      <div className="rounded-2xl bg-sand p-8">
        <p className="mb-4">Your cart is empty.</p>
        <Link href="/shop" className="btn">
          Browse products
        </Link>
      </div>
    );
  }

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const f = new FormData(e.currentTarget);
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reference: refKey.current,
          note: String(f.get("note") || "").trim(),
          customer: {
            name: name.trim(),
            phone: phone.trim(),
            email: email.trim(),
            city: city.trim(),
            address: address.trim(),
          },
          items: lines.map((l) => ({
            id: l.product.id,
            sku: l.product.sku,
            quantity: l.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not place order. Please check your details.");
        return;
      }
      clear();
      setResult(data);
    } catch {
      setError("Network error while submitting your order. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid gap-8 md:grid-cols-5">
      <form onSubmit={onSubmit} className="space-y-4 md:col-span-3">
        {!user && (
          <p className="rounded-xl bg-sand px-4 py-2.5 text-xs">
            Have an account?{" "}
            <Link href="/login" className="font-semibold text-leaf underline">
              Login
            </Link>{" "}
            to save this order to your order history &amp; tracking.
          </p>
        )}
        {user?.addresses?.length > 0 && (
          <div className="space-y-1">
            <p className="text-xs font-semibold">Saved Addresses:</p>
            <div className="flex flex-wrap gap-2">
              {user.addresses.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => {
                    setName(a.name || user.name);
                    setPhone(a.phone || user.phone);
                    setCity(a.city);
                    setAddress(a.address);
                  }}
                  className="rounded-full bg-sand px-3 py-1 text-xs font-semibold hover:bg-sage"
                >
                  {a.label} ({a.city})
                </button>
              ))}
            </div>
          </div>
        )}
        {error && (
          <div className="rounded-xl bg-sand p-3 text-sm font-semibold text-ink">{error}</div>
        )}
        <input
          name="name"
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="field"
          placeholder="Full name"
          aria-label="Full name"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <input
            name="phone"
            required
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            pattern="(\+92|0)3[0-9]{2}[ \-]?[0-9]{7}"
            title="e.g. 03485629326 or +923485629326"
            className="field"
            placeholder="Phone (03XX XXXXXXX)"
            aria-label="Phone"
          />
          <input
            name="city"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="field"
            placeholder="City (e.g. Lahore, Karachi)"
            aria-label="City"
          />
        </div>
        <input
          name="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="field"
          placeholder="Email (optional)"
          aria-label="Email"
        />
        <textarea
          name="address"
          required
          rows={3}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="field"
          placeholder="Complete delivery address"
          aria-label="Address"
        />
        <input
          name="note"
          className="field"
          placeholder="Delivery note (optional)"
          aria-label="Delivery note"
        />
        <div className="rounded-2xl bg-sand p-4 text-sm">
          <label className="flex items-center gap-2 font-semibold">
            <input type="radio" defaultChecked readOnly /> Cash on Delivery (Pakistan)
          </label>
          <p className="mt-1 text-xs opacity-80">
            Orders are fulfilled via Maxum Mart 3PL across Pakistan.
          </p>
        </div>
        <button type="submit" disabled={busy} className="btn w-full">
          {busy ? "Placing order..." : `Place COD order (${money(total)})`}
        </button>
      </form>

      <aside className="h-fit space-y-3 rounded-2xl bg-sand p-6 md:col-span-2">
        <h2 className="font-display text-xl">Order summary</h2>
        <ul className="space-y-2 text-sm">
          {lines.map(({ product, quantity }) => (
            <li key={product.id} className="flex justify-between gap-2">
              <span>
                {product.name} × {quantity}
              </span>
              <span className="shrink-0 font-semibold">
                {money(product.price * quantity)}
              </span>
            </li>
          ))}
        </ul>
        <hr className="border-paper/60" />
        <div className="flex justify-between text-sm">
          <span>Subtotal</span>
          <span>{money(subtotal)}</span>
        </div>
        <div className="flex justify-between text-sm">
          <span>Delivery</span>
          <span>{delivery === 0 ? "Free" : money(delivery)}</span>
        </div>
        <div className="flex justify-between border-t border-paper/60 pt-2 font-semibold">
          <span>COD Total</span>
          <span>{money(total)}</span>
        </div>
      </aside>
    </div>
  );
}
