"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import axios from "axios";
import { Mail, Lock, Eye, EyeOff, Loader2, AlertCircle } from "lucide-react";
import { AuthHeading, AuthShell } from "@/components/auth/AuthShell";
import { TwoFactorForm } from "@/components/auth/TwoFactorForm";
import { useAuthStore } from "@/store/useAuthStore";

export default function LoginPage() {
  const router = useRouter();
  const {
    login,
    resendVerification,
    isLoading,
    error,
    clearError,
    isAuthenticated,
  } = useAuthStore();

  // `?redirect=` (only same-site paths) and `?error=` from the OAuth flow.
  const [redirectTo] = useState(() => {
    if (typeof window === "undefined") return "/dashboard";
    const target = new URLSearchParams(window.location.search).get("redirect");
    return target && target.startsWith("/") && !target.startsWith("//")
      ? target
      : "/dashboard";
  });
  React.useEffect(() => {
    const oauthError = new URLSearchParams(window.location.search).get("error");
    if (oauthError) useAuthStore.setState({ error: oauthError });
  }, []);

  React.useEffect(() => {
    if (isAuthenticated) {
      router.push(redirectTo);
    }
  }, [isAuthenticated, router, redirectTo]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  // Set when the password was right but an authenticator code is needed.
  const [mfaToken, setMfaToken] = useState<string | null>(null);
  // Set when the account's email address isn't confirmed yet.
  const [unverified, setUnverified] = useState(false);
  const [resent, setResent] = useState<"idle" | "sending" | "sent">("idle");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUnverified(false);
    setResent("idle");
    try {
      const result = await login({ email, password });
      if (result.mfaToken) {
        setMfaToken(result.mfaToken);
        return;
      }
      router.push(redirectTo);
    } catch (err) {
      // The store keeps the message; this only adds the resend option.
      if (
        axios.isAxiosError(err) &&
        err.response?.data?.code === "EMAIL_NOT_VERIFIED"
      ) {
        setUnverified(true);
      }
    }
  };

  const handleResend = async () => {
    setResent("sending");
    try {
      await resendVerification(email);
    } finally {
      setResent("sent");
    }
  };

  if (mfaToken) {
    return (
      <AuthShell>
        <TwoFactorForm
          mfaToken={mfaToken}
          onDone={() => router.push(redirectTo)}
          onCancel={() => {
            setMfaToken(null);
            setPassword("");
            clearError();
          }}
        />
      </AuthShell>
    );
  }

  // Google sign-in is switched off for now; uncomment this and the button below to bring it back.
  // const handleGoogleLogin = () => {
  //   window.location.href = `${process.env.NEXT_PUBLIC_API_URL}/v1/auth/oauth/google`;
  // };

  return (
    <AuthShell>
      <div>
        <AuthHeading title="Welcome back">
          Sign in to manage your data clusters.
        </AuthHeading>

        <div>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Google sign-in, switched off for now.
            <button
              type="button"
              onClick={handleGoogleLogin}
              className="w-full h-11 px-4 rounded-full bg-sand-2 text-[15px] font-medium text-foreground flex items-center justify-center gap-2.5 hover:bg-ink/[0.08] transition-colors"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 12-4.53z"
                />
              </svg>
              Sign in with Google
            </button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border"></div>
              </div>
              <div className="relative flex justify-center text-xs font-medium text-subtle">
                <span className="bg-background px-4">Or continue with</span>
              </div>
            </div>
            */}

            {error && (
              <div className="p-4 rounded-xl bg-err/10 border border-err/20 flex items-start gap-3 text-err text-xs font-medium animate-in fade-in slide-in-from-top-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <div className="flex-1 flex justify-between items-center gap-3">
                  <div>
                    <span>{error}</span>
                    {unverified && (
                      <button
                        type="button"
                        onClick={handleResend}
                        disabled={resent !== "idle"}
                        className="mt-2 block text-accent-fg hover:underline disabled:no-underline disabled:opacity-80"
                      >
                        {resent === "sent"
                          ? "Sent. Check your inbox."
                          : resent === "sending"
                            ? "Sending…"
                            : "Resend the confirmation email"}
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      clearError();
                      setUnverified(false);
                    }}
                    className="hover:text-err"
                    aria-label="Dismiss"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[13px] text-muted-foreground">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-subtle" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full bg-background border border-line-strong rounded-xl h-11 pl-11 pr-4 text-foreground placeholder:text-subtle/70 outline-none focus:border-primary/60 transition-all text-sm"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[13px] text-muted-foreground">
                  Password
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-subtle" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-background border border-line-strong rounded-xl h-11 pl-11 pr-12 text-foreground placeholder:text-subtle/70 outline-none focus:border-primary/60 transition-all text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-subtle hover:text-muted-foreground transition-colors"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                <div className="flex justify-end">
                  <Link
                    href="/auth/forgot-password"
                    className="text-[11px] font-medium text-accent-fg hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
              </div>
            </div>

            <button
              disabled={isLoading}
              className="w-full h-11 rounded-full bg-primary text-white font-medium text-[15px] hover:bg-primary-hover shadow-[0_1px_2px_rgb(67_56_202/0.3)] transition-colors flex items-center justify-center gap-2 group disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <>Sign In</>
              )}
            </button>
          </form>
        </div>

        <div className="mt-8">
          <p className="text-[14px] text-muted-foreground">
            Don&apos;t have an account?{" "}
            <Link
              href="/auth/signup"
              className="text-accent-fg hover:underline"
            >
              Create one free
            </Link>
          </p>
        </div>
      </div>
    </AuthShell>
  );
}
