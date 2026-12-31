"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/components/store";

function VerifyInner() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const { refreshUser } = useStore();
  const [status, setStatus] = useState("verifying");
  const [message, setMessage] = useState("Verifying your email address...");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Verification token is missing.");
      return;
    }
    fetch(`/api/auth/verify-email?token=${encodeURIComponent(token)}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.ok) {
          setStatus("ok");
          setMessage("Your email address has been verified!");
          refreshUser();
        } else {
          setStatus("error");
          setMessage(d.error || "Verification failed.");
        }
      })
      .catch(() => {
        setStatus("error");
        setMessage("Network error while verifying email.");
      });
  }, [token, refreshUser]);

  return (
    <div className="mx-auto max-w-md space-y-4 rounded-3xl bg-sand p-8 text-center">
      <h1 className="font-display text-3xl">Email Verification</h1>
      <p
        className={`rounded-xl p-4 text-sm font-semibold ${
          status === "ok" ? "bg-sage" : "bg-paper"
        }`}
      >
        {message}
      </p>
      <div className="flex justify-center gap-3">
        <Link href="/account" className="btn">
          Go to My Account
        </Link>
        <Link href="/shop" className="btn alt">
          Continue Shopping
        </Link>
      </div>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<p>Verifying...</p>}>
      <VerifyInner />
    </Suspense>
  );
}
