"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ClipboardIcon, TrashIcon } from "@heroicons/react/24/outline";
import type { ImageUse } from "@/lib/post-store";
import { Badge, Button, EmptyState, PageHeader } from "../../ui/elements";
import { useFeedback } from "../../ui/feedback";
import { deleteImage } from "../posts/actions";
import { imageMarkdown, imageUrl, uploadImage } from "../posts/upload-image";

type Image = {
  id: string;
  name: string;
  size: number;
  createdAt: string;
  uses: ImageUse[];
};

const WHERE = {
  public: "",
  draft: " (draft)",
  history: " (history only)",
};

const formatSize = (bytes: number) =>
  bytes < 1_000_000
    ? `${Math.max(1, Math.round(bytes / 1000))} kB`
    : `${(bytes / 1_000_000).toFixed(1)} MB`;

export default function ImageGrid({ images }: { images: Image[] }) {
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const fileInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [unusedOnly, setUnusedOnly] = useState(false);
  const shown = unusedOnly ? images.filter((i) => !i.uses.length) : images;

  const upload = async (files: File[]) => {
    let done = 0;
    setUploading(files.length);
    for (const file of files) {
      try {
        await uploadImage(file);
        done++;
      } catch (error) {
        toast((error as Error).message, true);
      }
      setUploading((left) => left - 1);
    }
    if (done)
      toast(done === 1 ? "Image uploaded." : `${done} images uploaded.`);
    router.refresh();
  };

  const copy = async (image: Image) => {
    try {
      await navigator.clipboard.writeText(imageMarkdown(image));
      toast("Markdown copied. Paste it into a post.");
    } catch {
      toast("The browser did not allow copying.", true);
    }
  };

  const remove = async (image: Image) => {
    const used = image.uses.length > 0;
    const yes = await confirm({
      title: used ? "This image is in use" : "Delete this image?",
      body: used ? (
        <>
          <p>Deleting it leaves a gap in:</p>
          <ul className="my-2 list-disc pl-5">
            {image.uses.map((use) => (
              <li key={use.postId}>
                {use.title}
                {WHERE[use.where]}
              </li>
            ))}
          </ul>
          <p>This cannot be undone.</p>
        </>
      ) : (
        "No post uses it. This cannot be undone."
      ),
      action: used ? "Delete anyway" : "Delete image",
    });
    if (!yes) return;
    const result = await deleteImage(image.id, used).catch(() => null);
    toast(
      result?.ok
        ? "Image deleted."
        : (result?.error ?? "The server can't be reached."),
      !result?.ok,
    );
    router.refresh();
  };

  return (
    <div
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        const files = [...event.dataTransfer.files];
        if (files.length) void upload(files);
      }}
    >
      <PageHeader
        title="Images"
        description="PNG, JPEG, WebP or GIF, up to 2 MB each. Drop files anywhere on this page."
      >
        <Button
          aria-pressed={unusedOnly}
          look={unusedOnly ? "primary" : "plain"}
          onClick={() => setUnusedOnly(!unusedOnly)}
        >
          Unused only
        </Button>
        <Button
          look="primary"
          disabled={uploading > 0}
          onClick={() => fileInput.current?.click()}
        >
          {uploading ? `Uploading, ${uploading} left…` : "Upload images"}
        </Button>
        <input
          ref={fileInput}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/gif"
          aria-label="Image files"
          className="hidden"
          onChange={(event) => {
            const files = [...(event.target.files ?? [])];
            event.target.value = "";
            void upload(files);
          }}
        />
      </PageHeader>
      {!shown.length && (
        <EmptyState>
          {images.length ? "Every image is in use." : "No images yet."}
        </EmptyState>
      )}
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((image) => (
          <li
            key={image.id}
            className="flex flex-col rounded-xl border border-slate-200 p-3 dark:border-slate-700"
          >
            <a href={imageUrl(image.id)} target="_blank">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={imageUrl(image.id)}
                alt={image.name || "Unnamed image"}
                loading="lazy"
                className="h-40 w-full rounded-lg bg-slate-100 object-contain dark:bg-slate-800"
              />
            </a>
            <p className="mt-2 truncate font-medium text-slate-900 dark:text-white">
              {image.name || "Unnamed image"}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {formatSize(image.size)} · {image.createdAt}
            </p>
            <div className="mt-2 grow text-sm">
              {image.uses.length ? (
                <ul>
                  {image.uses.map((use) => (
                    <li key={use.postId} className="truncate">
                      <Link
                        href={`/admin/posts/${use.postId}`}
                        className="text-sky-700 hover:underline dark:text-sky-300"
                      >
                        {use.title}
                      </Link>
                      {WHERE[use.where]}
                    </li>
                  ))}
                </ul>
              ) : (
                <Badge>Unused</Badge>
              )}
            </div>
            <div className="mt-3 flex justify-between">
              <Button small onClick={() => void copy(image)}>
                <ClipboardIcon className="size-4" />
                Copy Markdown
              </Button>
              <Button
                small
                look="quiet"
                aria-label={`Delete ${image.name || "unnamed image"}`}
                title="Delete"
                onClick={() => void remove(image)}
              >
                <TrashIcon className="size-4" />
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
