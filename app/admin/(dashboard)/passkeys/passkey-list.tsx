"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Label, TextInput } from "flowbite-react";
import { authClient } from "@/lib/auth-client";

type Item = { id: string; name: string; added: string };

export default function PasskeyList({ passkeys }: { passkeys: Item[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const run = async (
    action: () => Promise<
      { error?: { message?: string } | null } | null | undefined
    >,
  ) => {
    setBusy(true);
    setError("");
    const result = await action();
    if (result?.error) {
      setError(result.error.message || "That did not work. Please try again.");
    }
    setBusy(false);
    router.refresh();
  };

  return (
    <>
      <ul className="mb-8 divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-700 dark:border-slate-700">
        {passkeys.map((item) => (
          <li key={item.id} className="flex items-center gap-4 p-4">
            <div className="min-w-0 grow">
              <p className="truncate font-medium text-slate-900 dark:text-white">
                {item.name}
              </p>
              <p className="text-sm text-slate-500">Added {item.added}</p>
            </div>
            <Button
              size="sm"
              color="light"
              disabled={busy || passkeys.length === 1}
              title={
                passkeys.length === 1
                  ? "Add another passkey before deleting this one"
                  : undefined
              }
              onClick={() => {
                if (!confirm(`Delete the passkey "${item.name}"?`)) return;
                void run(() =>
                  authClient.passkey.deletePasskey({ id: item.id }),
                );
              }}
            >
              Delete
            </Button>
          </li>
        ))}
      </ul>

      <form
        className="flex flex-col gap-3 sm:flex-row sm:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          const form = event.currentTarget;
          const name = String(new FormData(form).get("name"));
          void run(() => authClient.passkey.addPasskey({ name }));
          form.reset();
        }}
      >
        <div className="grow">
          <Label htmlFor="name">New passkey name</Label>
          <TextInput
            id="name"
            name="name"
            placeholder="iPhone"
            maxLength={60}
            required
          />
        </div>
        <Button type="submit" disabled={busy}>
          Add passkey
        </Button>
      </form>
      {error && (
        <p role="alert" className="mt-4 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </>
  );
}
