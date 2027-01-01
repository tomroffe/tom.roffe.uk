"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";
import { Badge, Button, inputClass, Labelled } from "../../ui/elements";
import { Modal, useFeedback } from "../../ui/feedback";
import { passkeyError } from "@/lib/passkey-error";
import {
  deletePasskey,
  linkDevice,
  renamePasskey,
  signOutDevice,
} from "./actions";

type Passkey = {
  id: string;
  name: string;
  added: string | null;
  lastUsed: string | null;
};
type Device = {
  id: string;
  name: string;
  ip: string | null;
  since: string;
  active: string;
  current: boolean;
};

/** Runs one change, reports how it went and reloads the page's data. */
function useChange() {
  const router = useRouter();
  const { toast } = useFeedback();
  const [busy, setBusy] = useState(false);
  const run = async (
    task: () => Promise<{ ok: boolean; error?: string }>,
    done: string,
  ) => {
    setBusy(true);
    const result = await task().catch(() => ({
      ok: false,
      error: "The server can't be reached.",
    }));
    setBusy(false);
    toast(
      result.ok ? done : (result.error ?? "That did not work."),
      !result.ok,
    );
    router.refresh();
    return result.ok;
  };
  return { busy, run };
}

function NameDialog({
  title,
  action,
  initial,
  busy,
  onSubmit,
  onClose,
}: {
  title: string;
  action: string;
  initial: string;
  busy: boolean;
  onSubmit: (name: string) => void;
  onClose: () => void;
}) {
  return (
    <Modal title={title} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit(String(new FormData(event.currentTarget).get("name")));
        }}
      >
        <Labelled label="Name" htmlFor="passkey-name">
          <input
            id="passkey-name"
            name="name"
            defaultValue={initial}
            placeholder="iPhone"
            maxLength={60}
            required
            className={inputClass()}
          />
        </Labelled>
        <div className="mt-6 flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" look="primary" disabled={busy}>
            {action}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function PasskeyList({ passkeys }: { passkeys: Passkey[] }) {
  const router = useRouter();
  const { confirm } = useFeedback();
  const { busy, run } = useChange();
  const [naming, setNaming] = useState<Passkey | "new" | null>(null);
  const [link, setLink] = useState<{ code: string; address: string } | null>(
    null,
  );
  const last = passkeys.length === 1;

  const remove = async (item: Passkey) => {
    const yes = await confirm({
      title: `Delete “${item.name}”?`,
      body: "You can no longer sign in with it. Remove it from the device or password manager too.",
      action: "Delete passkey",
    });
    if (yes) await run(() => deletePasskey(item.id), "Passkey deleted.");
  };
  const startLink = () =>
    run(async () => {
      const result = await linkDevice();
      if (result.ok) setLink(result);
      return result;
    }, "Code created.");
  const submit = async (name: string) => {
    const ok =
      naming === "new"
        ? await run(async () => {
            const result = await authClient.passkey.addPasskey({ name });
            return result?.error
              ? { ok: false, error: passkeyError(result.error) }
              : { ok: true };
          }, "Passkey added.")
        : await run(() => renamePasskey(naming!.id, name), "Renamed.");
    if (ok) setNaming(null);
  };

  return (
    <>
      <ul className="mb-4 divide-y divide-slate-200 dark:divide-slate-700">
        {passkeys.map((item) => (
          <li
            key={item.id}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
          >
            <div className="min-w-0 grow basis-56">
              <p className="truncate font-medium text-slate-900 dark:text-white">
                {item.name}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {item.added && `Added ${item.added} · `}
                {item.lastUsed
                  ? `Last used ${item.lastUsed}`
                  : "Not used to sign in yet"}
              </p>
            </div>
            <Button small onClick={() => setNaming(item)}>
              Rename
            </Button>
            <Button
              small
              disabled={busy || last}
              title={
                last
                  ? "Add another passkey before deleting this one"
                  : undefined
              }
              onClick={() => void remove(item)}
            >
              Delete
            </Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button look="primary" onClick={() => setNaming("new")}>
          Add passkey
        </Button>
        <Button disabled={busy} onClick={() => void startLink()}>
          Link another device
        </Button>
      </div>
      {link && (
        <Modal title="Link another device" onClose={() => setLink(null)}>
          <p className="text-sm">
            On the other device, open{" "}
            <strong className="break-all">{link.address}</strong> and enter this
            code:
          </p>
          <p className="my-6 text-center font-mono text-3xl font-bold tracking-wider text-slate-900 dark:text-white">
            {link.code}
          </p>
          <p className="text-sm">
            It works once, for 10 minutes. Anyone with it can sign in as you, so
            don&apos;t share it.
          </p>
          <div className="mt-6 flex justify-end">
            <Button
              look="primary"
              onClick={() => {
                setLink(null);
                router.refresh();
              }}
            >
              Done
            </Button>
          </div>
        </Modal>
      )}
      {naming && (
        <NameDialog
          title={naming === "new" ? "Add a passkey" : "Rename this passkey"}
          action={naming === "new" ? "Continue" : "Rename"}
          initial={naming === "new" ? "" : naming.name}
          busy={busy}
          onSubmit={(name) => void submit(name)}
          onClose={() => setNaming(null)}
        />
      )}
    </>
  );
}

export function DeviceList({ devices }: { devices: Device[] }) {
  const { confirm } = useFeedback();
  const { busy, run } = useChange();

  const signOutOthers = async () => {
    const yes = await confirm({
      title: "Sign out everywhere else?",
      body: "Every device except this one has to sign in again.",
      action: "Sign out others",
    });
    if (yes)
      await run(() => signOutDevice(null), "Signed out everywhere else.");
  };

  return (
    <>
      <ul className="divide-y divide-slate-200 dark:divide-slate-700">
        {devices.map((device) => (
          <li
            key={device.id}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
          >
            <div className="min-w-0 grow basis-56">
              <p className="font-medium text-slate-900 dark:text-white">
                {device.name}
              </p>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                {device.ip && `${device.ip} · `}Last active {device.active} ·
                Signed in {device.since}
              </p>
            </div>
            {device.current ? (
              <Badge tone="green">This device</Badge>
            ) : (
              <Button
                small
                disabled={busy}
                onClick={() =>
                  void run(() => signOutDevice(device.id), "Signed out.")
                }
              >
                Sign out
              </Button>
            )}
          </li>
        ))}
      </ul>
      {devices.length > 1 && (
        <div className="mt-4">
          <Button disabled={busy} onClick={() => void signOutOthers()}>
            Sign out all others
          </Button>
        </div>
      )}
    </>
  );
}
