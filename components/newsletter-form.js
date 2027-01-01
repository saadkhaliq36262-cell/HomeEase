"use client";
import { useState } from "react";

export default function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState(null);

  const onSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);
    setBusy(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim() }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setStatus({ ok: false, text: data.error || "Subscription failed." });
        return;
      }
      setEmail("");
      setStatus({ ok: true, text: data.message || "Subscribed!" });
    } catch {
      setStatus({ ok: false, text: "Network error. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <form onSubmit={onSubmit} className="flex max-w-md gap-2">
        <input
          type="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="field text-ink"
          placeholder="Your email"
          aria-label="Email"
        />
        <button type="submit" disabled={busy} className="btn">
          {busy ? "Saving..." : "Subscribe"}
        </button>
      </form>
      {status && (
        <p className={`text-sm ${status.ok ? "text-sage" : "text-sand"}`}>
          {status.text}
        </p>
      )}
    </div>
  );
}
