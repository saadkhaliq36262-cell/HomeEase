"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStore } from "@/components/store";

export default function LoginPage() {
  const router = useRouter();
  const { setUser } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      const f = new FormData(e.currentTarget);
      const r = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: String(f.get("email") || "").trim(),
          password: String(f.get("password") || ""),
          rememberMe: f.get("rememberMe") === "on",
        }),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) {
        setError(d.error || "Invalid email or password.");
        return;
      }
      setUser(d.user);
      router.push("/account");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-5 rounded-3xl bg-sand p-8">
      <h1 className="font-display text-3xl">Welcome back</h1>
      <p className="text-sm opacity-80">Sign in to manage your HomeEase orders and addresses.</p>
      {error && <p className="rounded-xl bg-paper p-3 text-sm font-semibold text-ink">{error}</p>}

      <form onSubmit={onSubmit} className="space-y-3">
        <input
          name="email"
          required
          type="email"
          className="field"
          placeholder="Email Address"
          aria-label="Email Address"
        />
        <input
          name="password"
          required
          type="password"
          className="field"
          placeholder="Password"
          aria-label="Password"
        />
        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2">
            <input type="checkbox" name="rememberMe" defaultChecked /> Remember me
          </label>
          <Link href="/forgot-password" className="text-leaf underline">
            Forgot password?
          </Link>
        </div>
        <button type="submit" disabled={busy} className="btn w-full">
          {busy ? "Signing in..." : "Login"}
        </button>
      </form>

      <p className="text-center text-sm">
        New to HomeEase?{" "}
        <Link href="/signup" className="font-semibold text-leaf underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
