"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Label, TextInput } from "flowbite-react";
import { authClient } from "@/lib/auth-client";
import { passkeyError } from "@/lib/passkey-error";
import { finishLink, startLink } from "./actions";

export default function LinkForm({ accepted }: { accepted: boolean }) {
  const router = useRouter();
  // A code works once, so after it is accepted a retry must not send it again.
  const [unlocked, setUnlocked] = useState(accepted);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const link = async (form: FormData): Promise<string | null> => {
    if (!unlocked) {
      const started = await startLink(String(form.get("code") ?? ""));
      if (started.error) return started.error;
      setUnlocked(true);
    }
    const result = await authClient.passkey.addPasskey({
      name: String(form.get("name")),
      createSession: true,
    });
    if (!result?.error) return null;
    // The server no longer accepts this link: ask for a new code.
    if (result.error.status === 403) setUnlocked(false);
    return passkeyError(result.error);
  };

  const submit = async (form: FormData) => {
    setBusy(true);
    setError("");
    const problem = await link(form).catch(
      () => "The server can't be reached.",
    );
    if (problem) {
      setError(problem);
      setBusy(false);
      return;
    }
    // The passkey exists by now, so a failed tidy-up does not matter.
    await finishLink().catch(() => {});
    router.replace("/admin");
    router.refresh();
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void submit(new FormData(event.currentTarget));
      }}
      className="flex flex-col gap-4"
    >
      {unlocked ? (
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Code accepted. Now create the passkey.
        </p>
      ) : (
        <div>
          <Label htmlFor="code">Code</Label>
          <TextInput
            id="code"
            name="code"
            placeholder="XXXXX-XXXXX"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={20}
            required
          />
        </div>
      )}
      <div>
        <Label htmlFor="name">Passkey name</Label>
        <TextInput
          id="name"
          name="name"
          placeholder="Pixel"
          maxLength={60}
          required
        />
      </div>
      <Button type="submit" disabled={busy}>
        {busy ? "Creating…" : "Create passkey"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </form>
  );
}
