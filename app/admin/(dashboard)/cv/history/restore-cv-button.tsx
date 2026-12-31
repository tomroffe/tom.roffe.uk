"use client";

import { Button } from "@/app/admin/ui/elements";
import { useCv } from "../cv-editor";

export default function RestoreCvButton({ version }: { version: number }) {
  const { restore, busy } = useCv();
  return (
    <Button
      look="primary"
      disabled={busy}
      onClick={() => void restore(version)}
    >
      Restore this version
    </Button>
  );
}
