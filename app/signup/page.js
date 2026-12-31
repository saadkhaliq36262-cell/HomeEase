"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/store";

export default function SignUpPage() {
  const router = useRouter();
  const { setUser } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    const f = new FormData(e.currentTarget);
    const payload = {
      name: String(f.get("name") || "").trim(),
      email: String(f.get("email") || "").trim(),
      phone: String(f.get("phone") || "").trim(),
      password: String(f.get("password") || ""),
      confirmPassword: String(f.get("confirmPassword") || ""),
    };

    if (payload.password !== payload.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const r = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) {
        setError(d.error || "Could not create account.");
        return;
      }
      setUser(d.user);
      setSuccess(
        d.emailSent
          ? "Account created! Verification email sent. Redirecting to your account..."
          : "Account created! Redirecting to your account..."
      );
      setTimeout(() => router.push("/account"), 800);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-5 rounded-3xl bg-sand p-8">
      <h1 className="font-display text-3xl">Create your account</h1>
      <p className="text-sm opacity-80">
        Save delivery addresses, view order history, and track your shipments.
      </p>
      {error && <p className="rounded-xl bg-paper p-3 text-sm font-semibold text-ink">{error}</p>}
      {success && <p className="rounded-xl bg-sage p-3 text-sm font-semibold text-ink">{success}</p>}

      <form onSubmit={onSubmit} className="space-y-3">
        <input name="name" required className="field" placeholder="Full Name" aria-label="Full Name" />
        <input
          name="email"
          required
          type="email"
          className="field"
          placeholder="Email Address"
          aria-label="Email Address"
        />
        <input
          name="phone"
          required
          type="tel"
          pattern="(\+92|0)3[0-9]{2}[ \-]?[0-9]{7}"
          title="e.g. 03485629326 or +923485629326"
          className="field"
          placeholder="Phone Number (03XX XXXXXXX)"
          aria-label="Phone Number"
        />
        <input
          name="password"
          required
          minLength={8}
          type="password"
          className="field"
          placeholder="Password (min 8 characters)"
          aria-label="Password"
        />
        <input
          name="confirmPassword"
          required
          minLength={8}
          type="password"
          className="field"
          placeholder="Confirm Password"
          aria-label="Confirm Password"
        />
        <button type="submit" disabled={busy} className="btn w-full">
          {busy ? "Creating account..." : "Sign Up"}
        </button>
      </form>

      <p className="text-center text-sm">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-leaf underline">
          Login
        </Link>
      </p>
    </div>
  );
}
