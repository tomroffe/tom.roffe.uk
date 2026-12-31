"use client";

import { useEffect, useState } from "react";
import { CheckIcon, ClipboardIcon } from "@heroicons/react/24/outline";

type Status = "idle" | "copied" | "failed";
const TEXT: Record<Status, string> = {
  idle: "Copy",
  copied: "Copied",
  failed: "Failed",
};

export default function CopyButton({
  text,
  label,
}: {
  text: string;
  label: string;
}) {
  const [status, setStatus] = useState<Status>("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  };

  const Icon = status === "copied" ? CheckIcon : ClipboardIcon;
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={label}
      className="inline-flex w-28 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-700 dark:bg-sky-600 dark:hover:bg-sky-500"
    >
      <span aria-live="polite">{TEXT[status]}</span>
      <Icon className="size-4" />
    </button>
  );
}
