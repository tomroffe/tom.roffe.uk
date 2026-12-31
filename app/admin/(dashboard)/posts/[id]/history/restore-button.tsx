"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/app/admin/ui/elements";
import { useFeedback } from "@/app/admin/ui/feedback";
import { restorePostVersion } from "../../actions";

export default function RestoreButton({
  id,
  versionId,
}: {
  id: string;
  versionId: string;
}) {
  const router = useRouter();
  const { toast } = useFeedback();
  const [busy, setBusy] = useState(false);

  const restore = async () => {
    setBusy(true);
    const result = await restorePostVersion(id, versionId).catch(() => null);
    setBusy(false);
    if (!result?.ok) {
      return toast(result?.error ?? "The server can't be reached.", true);
    }
    toast("Restored into the draft. Publish it when you are ready.");
    router.push(`/admin/posts/${id}`);
  };
  return (
    <Button look="primary" disabled={busy} onClick={() => void restore()}>
      Restore this version
    </Button>
  );
}
