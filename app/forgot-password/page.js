"use client";
import { useState } from "react";
import Link from "next/link";
import { SITE } from "@/lib/data";

export default function ForgotPasswordPage() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setBusy(true);
    try {
      const f = new FormData(e.currentTarget);
      const r = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: String(f.get("email") || "").trim() }),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) {
        setError(d.error || "Could not process request.");
        return;
      }
      setMessage(d.message);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-5 rounded-3xl bg-sand p-8">
      <h1 className="font-display text-3xl">Forgot password</h1>
      <p className="text-sm opacity-80">
        Enter your account email address to receive a password reset link.
      </p>
      {error && <p className="rounded-xl bg-paper p-3 text-sm font-semibold text-ink">{error}</p>}
      {message && <p className="rounded-xl bg-sage p-3 text-sm font-semibold text-ink">{message}</p>}

      <form onSubmit={onSubmit} className="space-y-3">
        <input
          name="email"
          required
          type="email"
          className="field"
          placeholder="Email Address"
          aria-label="Email Address"
        />
        <button type="submit" disabled={busy} className="btn w-full">
          {busy ? "Sending..." : "Send reset link"}
        </button>
      </form>

      <p className="text-center text-xs opacity-80">
        Need help? Email{" "}
        <a href={`mailto:${SITE.email}`} className="text-leaf underline">
          {SITE.email}
        </a>{" "}
        or WhatsApp{" "}
        <a href={`https://wa.me/${SITE.whatsapp}`} target="_blank" rel="noreferrer" className="text-leaf underline">
          {SITE.phone}
        </a>
      </p>
      <p className="text-center text-sm">
        <Link href="/login" className="text-leaf underline">
          Back to Login
        </Link>
      </p>
    </div>
  );
}
