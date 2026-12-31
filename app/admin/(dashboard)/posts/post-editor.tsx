"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button, Label, Textarea, TextInput } from "flowbite-react";
import { useForm } from "react-hook-form";
import { MAX_IMAGE_BYTES } from "@/lib/image-type";
import { postSchema, slugify, type PostInput } from "@/lib/post-schema";
import {
  deletePost,
  previewPost,
  savePost,
  setPublished,
  type ActionResult,
} from "./actions";

type Message = { kind: "info" | "error"; text: string };

export default function PostEditor({
  id,
  published,
  initial,
}: {
  id: string | null;
  published: boolean;
  initial: PostInput;
}) {
  const router = useRouter();
  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    reset,
    formState: { errors, isDirty, dirtyFields },
  } = useForm<PostInput>({
    resolver: zodResolver(postSchema),
    defaultValues: initial,
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [preview, setPreview] = useState<ReactNode>(null);
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isDirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty]);

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    setMessage(null);
    try {
      await task();
    } catch {
      setMessage({
        kind: "error",
        text: "The server could not be reached. Your text is still here.",
      });
    } finally {
      setBusy(false);
    }
  };

  const failed = (result: ActionResult): result is { ok: false; error: string } => {
    if (!result.ok) setMessage({ kind: "error", text: result.error });
    return !result.ok;
  };

  /** Saves, then optionally changes whether the post is public. */
  const save = (publish?: boolean) =>
    handleSubmit((values) =>
      run(async () => {
        const saved = await savePost(id, values);
        if (failed(saved)) return;
        reset(values);
        if (publish !== undefined) {
          const changed = await setPublished(saved.id, publish);
          if (failed(changed)) return;
        }
        setMessage({
          kind: "info",
          text:
            publish === true
              ? "Published."
              : publish === false
                ? "Unpublished. It is a draft again."
                : "Saved.",
        });
        if (id) router.refresh();
        else router.replace(`/admin/posts/${saved.id}`);
      }),
    )();

  const remove = () => {
    if (!id || !confirm("Delete this post? This cannot be undone.")) return;
    void run(async () => {
      if (failed(await deletePost(id))) return;
      router.replace("/admin/posts");
      router.refresh();
    });
  };

  const upload = (file: File) =>
    run(async () => {
      if (file.size > MAX_IMAGE_BYTES) {
        setMessage({ kind: "error", text: "Images can be up to 2 MB." });
        return;
      }
      const response = await fetch("/admin/images", {
        method: "POST",
        body: file,
        headers: { "Content-Type": "application/octet-stream" },
      });
      const result: { url?: string; error?: string } = await response
        .json()
        .catch(() => ({}));
      if (!result.url) {
        setMessage({ kind: "error", text: result.error ?? "Upload failed." });
        return;
      }
      const body = getValues("body");
      const at = bodyRef.current?.selectionStart ?? body.length;
      const image = `![Describe this image](${result.url})`;
      setValue("body", body.slice(0, at) + image + body.slice(at), {
        shouldDirty: true,
      });
      setMessage({
        kind: "info",
        text: "Image added. Replace “Describe this image” with a description.",
      });
    });

  const title = register("title", {
    onChange: (event) => {
      // Suggest an address until one is typed or the post exists.
      if (!id && !dirtyFields.slug) {
        setValue("slug", slugify(event.target.value));
      }
    },
  });
  const body = register("body");

  const error = (name: keyof PostInput) =>
    errors[name] && (
      <p className="mt-1 text-sm text-red-600 dark:text-red-400">
        {errors[name].message}
      </p>
    );

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
      className="flex flex-col gap-4"
    >
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
        {id ? "Edit post" : "New post"}
      </h1>
      <div>
        <Label htmlFor="title">Title</Label>
        <TextInput id="title" {...title} />
        {error("title")}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="slug">Address</Label>
          <TextInput id="slug" addon="/blog/" {...register("slug")} />
          {error("slug")}
        </div>
        <div>
          <Label htmlFor="tags">Tags, separated by commas</Label>
          <TextInput
            id="tags"
            placeholder="devops, projects"
            {...register("tags")}
          />
          {error("tags")}
        </div>
      </div>
      <div>
        <Label htmlFor="summary">Summary</Label>
        <Textarea id="summary" rows={2} {...register("summary")} />
        {error("summary")}
      </div>
      <div>
        <div className="mb-1 flex items-center justify-between gap-2">
          <Label htmlFor="body">Post, in Markdown</Label>
          <div className="flex gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              aria-label="Image file"
              className="hidden"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void upload(file);
              }}
            />
            {!preview && (
              <Button
                size="xs"
                color="light"
                disabled={busy}
                onClick={() => fileRef.current?.click()}
              >
                Add image
              </Button>
            )}
            <Button
              size="xs"
              color="light"
              disabled={busy}
              onClick={() =>
                preview
                  ? setPreview(null)
                  : run(async () =>
                      setPreview(
                        (await previewPost(getValues("body"))) ||
                          "Nothing to preview.",
                      ),
                    )
              }
            >
              {preview ? "Back to editing" : "Preview"}
            </Button>
          </div>
        </div>
        {preview && (
          <div className="min-h-96 rounded-lg border border-slate-300 p-5 dark:border-slate-600">
            {preview}
          </div>
        )}
        <Textarea
          id="body"
          rows={24}
          className={`font-mono text-sm ${preview ? "hidden" : ""}`}
          {...body}
          ref={(element) => {
            body.ref(element);
            bodyRef.current = element;
          }}
        />
        {error("body")}
      </div>

      <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-slate-200 bg-white/95 py-3 dark:border-slate-800 dark:bg-slate-900/95">
        <Button type="submit" disabled={busy}>
          {published ? "Save changes" : "Save draft"}
        </Button>
        <Button
          color="light"
          disabled={busy}
          onClick={() => void save(!published)}
        >
          {published ? "Unpublish" : "Publish"}
        </Button>
        {id && (
          <Button color="red" outline disabled={busy} onClick={remove}>
            Delete
          </Button>
        )}
        <p
          role="status"
          className={`text-sm ${
            message?.kind === "error"
              ? "text-red-600 dark:text-red-400"
              : "text-slate-600 dark:text-slate-300"
          }`}
        >
          {message?.text ?? (isDirty ? "Unsaved changes" : "")}
        </p>
      </div>
    </form>
  );
}
