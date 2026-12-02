"use client";

import React, { useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { toast } from "sonner";
import api from "@/lib/api";
import { UI_CLASSES } from "@/lib/constants";
import { getErrorMessage } from "@/lib/errorUtils";
import { SettingsLabel, SettingsSection } from "@/components/ui/SettingsUI";
import { useAuthStore, type TwoFactorSetup } from "@/store/useAuthStore";

type Step =
  | { kind: "loading" }
  | { kind: "off" }
  | { kind: "setup"; setup: TwoFactorSetup; qr: string }
  | { kind: "codes"; codes: string[] }
  | { kind: "on" };

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => {
        void navigator.clipboard.writeText(text).then(() => {
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        });
      }}
      className={UI_CLASSES.buttonGhost}
    >
      {copied ? (
        <Check className="h-3.5 w-3.5" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
      {copied ? "Copied" : label}
    </button>
  );
}

/** Authenticator-app codes on top of the password (or Google) sign-in. */
export function TwoFactorSection() {
  const { user, setupTwoFactor, enableTwoFactor, disableTwoFactor } =
    useAuthStore();
  const [step, setStep] = useState<Step>(() =>
    user?.two_factor_enabled === undefined
      ? { kind: "loading" }
      : { kind: user.two_factor_enabled ? "on" : "off" },
  );
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // The saved profile can be older than this setting; ask the API.
  useEffect(() => {
    api
      .get("/v1/auth/status", { _skipToast: true })
      .then((res) =>
        setStep((s) =>
          s.kind === "loading" || s.kind === "on" || s.kind === "off"
            ? { kind: res.data.two_factor_enabled ? "on" : "off" }
            : s,
        ),
      )
      .catch(() =>
        setStep((s) => (s.kind === "loading" ? { kind: "off" } : s)),
      );
  }, []);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(getErrorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const start = () =>
    run(async () => {
      const setup = await setupTwoFactor();
      const qr = await QRCode.toDataURL(setup.otpauthUrl, {
        margin: 1,
        width: 176,
        errorCorrectionLevel: "M",
      });
      setCode("");
      setStep({ kind: "setup", setup, qr });
    });

  const confirm = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      const codes = await enableTwoFactor(code.trim());
      setCode("");
      setStep({ kind: "codes", codes });
    });
  };

  const turnOff = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async () => {
      await disableTwoFactor(code.trim());
      setCode("");
      setStep({ kind: "off" });
      toast.success("Two-factor login is off");
    });
  };

  const download = (codes: string[]) => {
    const text = `SynqDB recovery codes for ${user?.email ?? "your account"}\nEach code works once.\n\n${codes.join("\n")}\n`;
    const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "synqdb-recovery-codes.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const errorBox = error && (
    <div
      role="alert"
      className="flex items-center gap-2 px-3 py-2 rounded-lg bg-err/10 border border-err/20 text-xs text-err"
    >
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      {error}
    </div>
  );

  const codeInput = (placeholder: string, numeric = true) => (
    <input
      value={code}
      onChange={(e) => {
        setCode(e.target.value);
        setError(null);
      }}
      inputMode={numeric ? "numeric" : "text"}
      autoComplete="one-time-code"
      spellCheck={false}
      placeholder={placeholder}
      aria-label="Code"
      className={`${UI_CLASSES.input} font-mono`}
    />
  );

  return (
    <SettingsSection
      title="Two-factor login"
      description="Ask for a code from an authenticator app each time you sign in."
      icon={ShieldCheck}
    >
      {step.kind === "loading" && (
        <Loader2 className="h-4 w-4 animate-spin text-subtle" />
      )}

      {step.kind === "off" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground">
              Off. Anyone with your password can sign in.
            </p>
            <button
              onClick={start}
              disabled={busy}
              className={UI_CLASSES.buttonPrime}
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Turn on
            </button>
          </div>
          {errorBox}
        </div>
      )}

      {step.kind === "setup" && (
        <form onSubmit={confirm} className="space-y-5">
          <p className="text-sm text-muted-foreground">
            Scan this with an authenticator app (1Password, Google
            Authenticator, Authy and others), then enter the 6-digit code it
            shows.
          </p>
          <div className="flex flex-wrap items-start gap-5">
            {/* QR codes need dark modules on a light ground to scan. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={step.qr}
              alt="QR code for your authenticator app"
              width={176}
              height={176}
              className="rounded-lg bg-white p-1.5"
            />
            <div className="min-w-0 flex-1 space-y-2">
              <SettingsLabel>Can&apos;t scan it? Enter this key</SettingsLabel>
              <code className="block break-all rounded-lg border border-border bg-bg-200 px-3 py-2 font-mono text-xs text-foreground">
                {step.setup.secret.match(/.{1,4}/g)?.join(" ")}
              </code>
              <CopyButton text={step.setup.secret} label="Copy key" />
            </div>
          </div>
          <div className="max-w-[220px]">
            <SettingsLabel>Code from the app</SettingsLabel>
            {codeInput("000000")}
          </div>
          {errorBox}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setStep({ kind: "off" });
                setError(null);
              }}
              className={UI_CLASSES.buttonGhost}
            >
              Cancel
            </button>
            <button
              disabled={busy || !/^\d{6}$/.test(code.trim())}
              className={UI_CLASSES.buttonPrime}
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm and turn on
            </button>
          </div>
        </form>
      )}

      {step.kind === "codes" && (
        <div className="space-y-5">
          <p className="text-sm text-muted-foreground">
            Two-factor login is on. Save these recovery codes somewhere safe. If
            you lose your phone, each one signs you in once.{" "}
            <span className="text-foreground">
              They won&apos;t be shown again.
            </span>
          </p>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-1.5 rounded-lg border border-border bg-bg-200 px-4 py-3 font-mono text-sm text-foreground">
            {step.codes.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
          <div className="flex flex-wrap justify-end gap-2">
            <CopyButton text={step.codes.join("\n")} label="Copy" />
            <button
              type="button"
              onClick={() => download(step.codes)}
              className={UI_CLASSES.buttonGhost}
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
            <button
              type="button"
              onClick={() => setStep({ kind: "on" })}
              className={UI_CLASSES.buttonPrime}
            >
              I&apos;ve saved them
            </button>
          </div>
        </div>
      )}

      {step.kind === "on" && (
        <form onSubmit={turnOff} className="space-y-4">
          <p className="flex items-center gap-2 text-sm text-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary" />
            On. Signing in asks for a code from your authenticator app.
          </p>
          <div className="flex flex-wrap items-end gap-3 border-t border-border pt-4">
            <div className="w-[220px]">
              <SettingsLabel>Turn off with a code</SettingsLabel>
              {codeInput("Code or recovery code", false)}
            </div>
            <button
              disabled={busy || code.trim().length < 6}
              className="flex h-10 items-center gap-2 px-4 rounded-full border border-err/30 text-err text-sm font-medium hover:bg-err/10 hover:border-err/50 transition-all disabled:opacity-50"
            >
              {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Turn off
            </button>
          </div>
          {errorBox}
        </form>
      )}
    </SettingsSection>
  );
}
