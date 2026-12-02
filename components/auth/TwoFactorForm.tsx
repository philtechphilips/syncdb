"use client";

import React, { useState } from "react";
import { AlertCircle, Loader2 } from "lucide-react";
import { AuthHeading } from "@/components/auth/AuthShell";
import { useAuthStore } from "@/store/useAuthStore";

/**
 * The second sign-in step: a code from the authenticator app, or one of the
 * recovery codes. Without `mfaToken` the API reads its short-lived cookie
 * (the Google sign-in path).
 */
export function TwoFactorForm({
  mfaToken,
  onDone,
  onCancel,
}: {
  mfaToken?: string;
  onDone: () => void;
  onCancel: () => void;
}) {
  const { verifyTwoFactor, isLoading, error, clearError } = useAuthStore();
  const [code, setCode] = useState("");
  const [recovery, setRecovery] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await verifyTwoFactor(code.trim(), mfaToken);
      onDone();
    } catch {
      setCode("");
    }
  };

  const switchMode = () => {
    setRecovery((r) => !r);
    setCode("");
    clearError();
  };

  const ready = recovery ? code.trim().length >= 8 : /^\d{6}$/.test(code);

  return (
    <div>
      <AuthHeading title="Two-factor login">
        {recovery
          ? "Enter one of the recovery codes you saved when you turned on two-factor login. Each one works once."
          : "Enter the 6-digit code from your authenticator app."}
      </AuthHeading>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div
            role="alert"
            className="p-4 rounded-xl bg-err/10 border border-err/20 flex items-start gap-3 text-err text-xs font-medium"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label
            htmlFor="mfa-code"
            className="text-[13px] text-muted-foreground"
          >
            {recovery ? "Recovery code" : "Authentication code"}
          </label>
          <input
            id="mfa-code"
            key={recovery ? "recovery" : "totp"}
            autoFocus
            required
            value={code}
            onChange={(e) =>
              setCode(
                recovery
                  ? e.target.value
                  : e.target.value.replace(/\D/g, "").slice(0, 6),
              )
            }
            inputMode={recovery ? "text" : "numeric"}
            autoComplete="one-time-code"
            spellCheck={false}
            placeholder={recovery ? "xxxx-xxxx" : "000000"}
            className={`w-full bg-background border border-line-strong rounded-xl h-11 px-4 text-foreground placeholder:text-subtle/70 outline-none focus:border-primary/60 transition-all font-mono ${
              recovery ? "text-sm" : "text-lg tracking-[0.4em]"
            }`}
          />
        </div>

        <button
          disabled={isLoading || !ready}
          className="w-full h-11 rounded-full bg-primary text-white font-medium text-[15px] hover:bg-primary-hover transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : "Verify"}
        </button>
      </form>

      <div className="mt-8 flex items-center justify-between text-[14px]">
        <button
          type="button"
          onClick={switchMode}
          className="text-accent-fg hover:underline"
        >
          {recovery ? "Use authenticator code" : "Use a recovery code"}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="text-muted-foreground transition-colors hover:text-foreground"
        >
          Back to sign in
        </button>
      </div>
    </div>
  );
}
