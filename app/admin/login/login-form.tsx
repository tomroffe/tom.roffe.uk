"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "flowbite-react";
import { authClient } from "@/lib/auth-client";

export default function LoginForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const signIn = async () => {
    setBusy(true);
    setError("");
    const result = await authClient.signIn.passkey();
    if (result?.error) {
      setError(result.error.message || "Sign-in failed. Please try again.");
      setBusy(false);
      return;
    }
    router.replace("/admin/posts");
    router.refresh();
  };

  return (
    <>
      <Button type="button" onClick={signIn} disabled={busy} className="w-full">
        {busy ? "Waiting for your passkey…" : "Sign in with a passkey"}
      </Button>
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </>
  );
}
