"use client";
import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";

function ResetForm() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const f = new FormData(e.currentTarget);
    const password = String(f.get("password") || "");
    const confirmPassword = String(f.get("confirmPassword") || "");
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const r = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirmPassword }),
      });
      const d = await r.json();
      if (!r.ok || !d.ok) {
        setError(d.error || "Could not reset password.");
        return;
      }
      setDone(d.message || "Password updated.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-md space-y-5 rounded-3xl bg-sand p-8">
      <h1 className="font-display text-3xl">Set a new password</h1>
      {!token && (
        <p className="rounded-xl bg-paper p-3 text-sm">
          Missing reset token. Please use the link sent to your email.
        </p>
      )}
      {error && <p className="rounded-xl bg-paper p-3 text-sm font-semibold">{error}</p>}
      {done ? (
        <div className="space-y-4">
          <p className="rounded-xl bg-sage p-3 text-sm font-semibold">{done}</p>
          <Link href="/login" className="btn w-full">
            Go to Login
          </Link>
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-3">
          <input
            name="password"
            required
            minLength={8}
            type="password"
            className="field"
            placeholder="New Password (min 8 characters)"
            aria-label="New Password"
          />
          <input
            name="confirmPassword"
            required
            minLength={8}
            type="password"
            className="field"
            placeholder="Confirm New Password"
            aria-label="Confirm New Password"
          />
          <button type="submit" disabled={busy || !token} className="btn w-full">
            {busy ? "Updating..." : "Update Password"}
          </button>
        </form>
      )}
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <ResetForm />
    </Suspense>
  );
}
