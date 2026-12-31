"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Label, TextInput } from "flowbite-react";
import { authClient } from "@/lib/auth-client";
import { finishSetup, startSetup } from "./actions";

export default function SetupForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (form: FormData) => {
    setBusy(true);
    setError("");
    const started = await startSetup(String(form.get("token") ?? ""));
    if (started.error) {
      setError(started.error);
      setBusy(false);
      return;
    }
    const result = await authClient.passkey.addPasskey({
      name: String(form.get("name") || "First passkey"),
      createSession: true,
    });
    if (result?.error) {
      setError(result.error.message || "The passkey could not be created.");
      setBusy(false);
      return;
    }
    await finishSetup();
    router.replace("/admin/posts");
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
      <div>
        <Label htmlFor="token">Setup token</Label>
        <TextInput
          id="token"
          name="token"
          type="password"
          autoComplete="off"
          required
        />
      </div>
      <div>
        <Label htmlFor="name">Passkey name</Label>
        <TextInput id="name" name="name" placeholder="MacBook" maxLength={60} />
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
