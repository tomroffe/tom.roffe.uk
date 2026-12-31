"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { MAX_PDF_BYTES, type CvStyle } from "@/lib/cv-pdf";
import { Button } from "../../../ui/elements";
import { useFeedback } from "../../../ui/feedback";

export default function UploadPdf({ style }: { style: CvStyle }) {
  const router = useRouter();
  const { toast } = useFeedback();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const upload = async (file: File) => {
    if (file.size > MAX_PDF_BYTES)
      return toast("PDFs can be up to 5 MB.", true);
    setBusy(true);
    const response = await fetch(`/admin/api/cv-pdf?style=${style}`, {
      method: "POST",
      body: file,
      headers: { "Content-Type": "application/octet-stream" },
    }).catch(() => null);
    const result: { error?: string } | null = await response
      ?.json()
      .catch(() => null);
    setBusy(false);
    if (response?.ok) toast("PDF uploaded.");
    else toast(result?.error ?? "The upload failed.", true);
    router.refresh();
  };

  return (
    <>
      <Button disabled={busy} onClick={() => input.current?.click()}>
        {busy ? "Uploading…" : "Upload"}
      </Button>
      <input
        ref={input}
        type="file"
        accept="application/pdf"
        aria-label={`${style} PDF`}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void upload(file);
        }}
      />
    </>
  );
}
