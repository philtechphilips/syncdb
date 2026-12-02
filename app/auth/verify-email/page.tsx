"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, Loader2, Mail } from "lucide-react";
import { AuthHeading, AuthShell } from "@/components/auth/AuthShell";
import { useAuthStore } from "@/store/useAuthStore";
import { getErrorMessage } from "@/lib/errorUtils";

type State =
  | { kind: "checking" }
  | { kind: "done" }
  | { kind: "failed"; message: string };

/** Where the confirmation email links to: /auth/verify-email?token=… */
export default function VerifyEmailPage() {
  const { verifyEmail, resendVerification, isAuthenticated } = useAuthStore();
  const [state, setState] = useState<State>({ kind: "checking" });
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const token = new URLSearchParams(window.location.search).get("token");
    // Keep the token out of history and out of any Referer header.
    window.history.replaceState(null, "", "/auth/verify-email");
    (token
      ? verifyEmail(token)
      : Promise.reject(new Error("This confirmation link is incomplete."))
    )
      .then(() => setState({ kind: "done" }))
      .catch((e) => setState({ kind: "failed", message: getErrorMessage(e) }));
  }, [verifyEmail]);

  const [email, setEmail] = useState("");
  const [resent, setResent] = useState<"idle" | "sending" | "sent">("idle");
  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    setResent("sending");
    try {
      await resendVerification(email);
    } finally {
      setResent("sent");
    }
  };

  return (
    <AuthShell>
      {state.kind === "checking" && (
        <div>
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 mb-6">
            <Loader2 className="h-7 w-7 text-accent-fg animate-spin" />
          </div>
          <AuthHeading title="Confirming your email">One moment…</AuthHeading>
        </div>
      )}

      {state.kind === "done" && (
        <div>
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-primary/10 mb-6">
            <CheckCircle2 className="h-7 w-7 text-accent-fg" />
          </div>
          <AuthHeading title="Email confirmed">
            Thanks. Your address is confirmed.
          </AuthHeading>
          <Link
            href={isAuthenticated ? "/dashboard" : "/auth/login"}
            className="h-11 px-6 rounded-full bg-primary text-white font-medium text-[15px] hover:bg-primary-hover transition-colors inline-flex items-center"
          >
            {isAuthenticated ? "Go to dashboard" : "Sign in"}
          </Link>
        </div>
      )}

      {state.kind === "failed" && (
        <div>
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-full bg-err/10 mb-6">
            <AlertCircle className="h-7 w-7 text-err" />
          </div>
          <AuthHeading title="Link didn't work">
            {state.message} Enter your email and we&apos;ll send a new link.
          </AuthHeading>

          {resent === "sent" ? (
            <p className="text-[15px] text-muted-foreground">
              If that address has an account waiting for confirmation, a new
              link is on its way.
            </p>
          ) : (
            <form onSubmit={handleResend} className="space-y-4">
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-subtle" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  aria-label="Email address"
                  className="w-full bg-background border border-line-strong rounded-xl h-11 pl-11 pr-4 text-foreground placeholder:text-subtle/70 outline-none focus:border-primary/60 transition-all text-sm"
                />
              </div>
              <button
                disabled={resent === "sending"}
                className="w-full h-11 rounded-full bg-primary text-white font-medium text-[15px] hover:bg-primary-hover transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {resent === "sending" ? (
                  <Loader2 className="h-5 w-5 animate-spin" />
                ) : (
                  "Send a new link"
                )}
              </button>
            </form>
          )}

          <p className="mt-8 text-[14px] text-muted-foreground">
            Already confirmed?{" "}
            <Link href="/auth/login" className="text-accent-fg hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      )}
    </AuthShell>
  );
}
