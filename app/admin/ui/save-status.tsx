"use client";

import { Button, Notice } from "./elements";
import type { Autosave, SaveStatus } from "./use-autosave";

const TEXT: Record<SaveStatus, string> = {
  saved: "Saved",
  unsaved: "Unsaved changes",
  saving: "Saving…",
  offline: "Not saved, retrying",
  rejected: "Not saved",
  "signed-out": "Not saved",
  blocked: "Not saved",
  conflict: "Not saved",
};

export function SaveStatusText({ status }: { status: SaveStatus }) {
  const bad = !["saved", "unsaved", "saving"].includes(status);
  return (
    <span
      role="status"
      className={`text-sm ${
        bad
          ? "font-medium text-red-700 dark:text-red-400"
          : "text-slate-500 dark:text-slate-400"
      }`}
    >
      {TEXT[status]}
    </span>
  );
}

/** Explains a failed save, and what to do about it. */
export function SaveProblems({
  autosave,
}: {
  // Only the parts that do not depend on what is being edited.
  autosave: Pick<
    Autosave<unknown>,
    "status" | "error" | "resolveConflict" | "recovered" | "recover"
  >;
}) {
  const { status, error, resolveConflict, recovered, recover } = autosave;
  return (
    <>
      {recovered !== null && (
        <Notice>
          <p>This browser has changes that never reached the server.</p>
          <div className="mt-2 flex gap-2">
            <Button small look="primary" onClick={() => recover(true)}>
              Use them
            </Button>
            <Button small onClick={() => recover(false)}>
              Discard them
            </Button>
          </div>
        </Notice>
      )}
      {error && (
        <Notice>
          <p>{error}</p>
          {status === "conflict" && (
            <div className="mt-2 flex flex-wrap gap-2">
              <Button
                small
                look="primary"
                onClick={() => resolveConflict("theirs")}
              >
                Load the other version
              </Button>
              <Button small onClick={() => resolveConflict("mine")}>
                Replace it with mine
              </Button>
            </div>
          )}
        </Notice>
      )}
    </>
  );
}
