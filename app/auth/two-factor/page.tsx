"use client";

import { useRouter } from "next/navigation";
import { AuthShell } from "@/components/auth/AuthShell";
import { TwoFactorForm } from "@/components/auth/TwoFactorForm";
import { useClusterStore } from "@/store/useClusterStore";

/**
 * Google sign-in lands here when the account has two-factor login on. The
 * API left a short-lived httpOnly cookie that stands in for the password step.
 */
export default function TwoFactorPage() {
  const router = useRouter();
  return (
    <AuthShell>
      <TwoFactorForm
        onDone={() => {
          // Same as the OAuth callback: start from the cluster picker.
          useClusterStore.getState().selectCluster(null);
          router.replace("/dashboard");
        }}
        onCancel={() => router.replace("/auth/login")}
      />
    </AuthShell>
  );
}
