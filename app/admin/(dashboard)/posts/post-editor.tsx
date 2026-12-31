"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import { Dropdown, DropdownDivider, DropdownItem } from "flowbite-react";
import CopyButton from "@/app/components/copy-button";
import {
  countWords,
  parseTags,
  postSchema,
  readingMinutes,
  sameContent,
  slugify,
  type PostInput,
} from "@/lib/post-schema";
import { formatDateTime, toLondonInput } from "@/lib/time";
import ChipInput from "../../ui/chip-input";
import {
  Badge,
  Button,
  buttonClass,
  inputClass,
  Labelled,
  LinkButton,
} from "../../ui/elements";
import { Modal, useFeedback } from "../../ui/feedback";
import { SaveProblems, SaveStatusText } from "../../ui/save-status";
import { useAutosave } from "../../ui/use-autosave";
import {
  deletePost,
  discardChanges,
  duplicatePost,
  publishPost,
  setPreviewLink,
  unpublishPost,
} from "./actions";
import type { PostState } from "./post-row";
import { StateBadge } from "./post-table";

// Only the admin area loads the editor, and only in the browser.
const MarkdownEditor = dynamic(() => import("./markdown-editor"), {
  ssr: false,
  loading: () => (
    <p className="rounded-xl border border-slate-200 p-10 text-center text-sm dark:border-slate-700">
      Loading the editor…
    </p>
  ),
});

type Errors = Partial<Record<keyof PostInput, string>>;

export default function PostEditor({
  id,
  initial,
  rev,
  state,
  live,
  publishedAt,
  previewToken,
}: {
  id: string;
  initial: PostInput;
  rev: number;
  state: PostState;
  /** The public (or scheduled) version, if there is one. */
  live: PostInput | null;
  publishedAt: string | null;
  previewToken: string | null;
}) {
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const autosave = useAutosave<PostInput>({
    endpoint: `/admin/api/post?id=${id}`,
    initial,
    rev,
    storageKey: `admin:post:${id}`,
  });
  const { value, update, save } = autosave;
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);
  const [dialog, setDialog] = useState<"publish" | "link" | null>(null);
  const [full, setFull] = useState(false);

  const changed = live !== null && !sameContent(value, live);

  const edit = (change: Partial<PostInput>) => {
    update((current) => ({ ...current, ...change }));
    setErrors((current) => {
      const next = { ...current };
      for (const key of Object.keys(change))
        delete next[key as keyof PostInput];
      return next;
    });
  };

  const editTitle = (title: string) => {
    // Suggest an address until the post is public or one is typed.
    const suggested = !live && value.slug === slugify(value.title);
    edit(suggested ? { title, slug: slugify(title) } : { title });
  };

  const run = async (task: () => Promise<void>) => {
    setBusy(true);
    try {
      await task();
    } catch {
      toast("The server can't be reached. Your text is still here.", true);
    } finally {
      setBusy(false);
    }
  };

  const saveVersion = async () => {
    if (await save(true)) toast("Saved, and added to the history.");
  };

  const publish = (at: string | null) =>
    run(async () => {
      const problems: Errors = {};
      const parsed = postSchema.safeParse(value);
      for (const issue of parsed.error?.issues ?? []) {
        problems[issue.path[0] as keyof PostInput] ??= issue.message;
      }
      setErrors(problems);
      if (!parsed.success) {
        setDialog(null);
        toast("Some details are missing. See the marked fields.", true);
        return;
      }
      if (!(await save())) return setDialog(null);
      const result = await publishPost(id, autosave.currentRev(), at);
      if (!result.ok) {
        setErrors(result.fields ?? {});
        if (result.fields) setDialog(null);
        toast(result.error, true);
        return;
      }
      autosave.adopt(result.rev);
      setDialog(null);
      toast(
        at
          ? "Scheduled."
          : live && state === "published"
            ? "Changes published."
            : "Published.",
      );
      router.refresh();
    });

  const unpublish = async () => {
    const scheduled = state === "scheduled";
    if (
      !scheduled &&
      !(await confirm({
        title: "Unpublish this post?",
        body: "It disappears from the site and becomes a draft. You can publish it again later.",
        action: "Unpublish",
      }))
    )
      return;
    await run(async () => {
      if (!(await save())) return;
      const result = await unpublishPost(id);
      if (!result.ok) return toast(result.error, true);
      autosave.adopt(result.rev);
      toast(scheduled ? "No longer scheduled." : "Unpublished.");
      router.refresh();
    });
  };

  const discard = async () => {
    const yes = await confirm({
      title: "Discard your changes?",
      body: "The editor goes back to the published version. What you have now stays in the history.",
      action: "Discard changes",
    });
    if (!yes) return;
    await run(async () => {
      if (!(await save())) return;
      const result = await discardChanges(id);
      if (!result.ok) return toast(result.error, true);
      autosave.adopt(result.rev, result.value);
      setErrors({});
      router.refresh();
    });
  };

  const duplicate = () =>
    run(async () => {
      if (!(await save())) return;
      const result = await duplicatePost(id);
      if (!result.ok) return toast(result.error, true);
      router.push(`/admin/posts/${result.id}`);
    });

  const remove = async () => {
    const yes = await confirm({
      title: "Delete this post?",
      body: "The post and its history are deleted. This cannot be undone.",
      action: "Delete post",
    });
    if (!yes) return;
    await run(async () => {
      // So that leaving the page does not try to save a deleted post.
      await save();
      const result = await deletePost(id);
      if (!result.ok) return toast(result.error, true);
      toast("Post deleted.");
      router.replace("/admin/posts");
      router.refresh();
    });
  };

  const words = countWords(value.body);

  return (
    <div
      className={
        full
          ? "fixed inset-0 z-30 overflow-y-auto bg-white px-4 pb-4 lg:px-8 dark:bg-slate-900"
          : ""
      }
    >
      <div
        className={`z-10 -mx-1 mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-200 bg-white px-1 py-3 dark:border-slate-800 dark:bg-slate-900 ${
          full ? "sticky top-0" : "sm:sticky sm:top-16"
        }`}
      >
        <h1 className="sr-only">Edit post</h1>
        <StateBadge state={state} />
        {changed && <Badge tone="amber">Unpublished changes</Badge>}
        <SaveStatusText status={autosave.status} />
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <Button onClick={() => void saveVersion()} title="Save (⌘S)">
            Save
          </Button>
          <LinkButton href={`/admin/posts/${id}/history`}>History</LinkButton>
          <Dropdown
            label="More"
            dismissOnClick
            renderTrigger={() => (
              <button type="button" disabled={busy} className={buttonClass()}>
                More
              </button>
            )}
          >
            {state === "published" && live && (
              <DropdownItem as="a" href={`/blog/${live.slug}`} target="_blank">
                View on the site
              </DropdownItem>
            )}
            <DropdownItem onClick={() => setDialog("link")}>
              Private preview link
            </DropdownItem>
            <DropdownItem onClick={() => setFull(!full)}>
              {full ? "Leave full width" : "Full width"}
            </DropdownItem>
            <DropdownItem onClick={() => void duplicate()}>
              Duplicate
            </DropdownItem>
            <DropdownDivider />
            {changed && (
              <DropdownItem onClick={() => void discard()}>
                Discard changes
              </DropdownItem>
            )}
            {state !== "draft" && (
              <DropdownItem onClick={() => void unpublish()}>
                {state === "scheduled" ? "Cancel schedule" : "Unpublish"}
              </DropdownItem>
            )}
            <DropdownItem onClick={() => void remove()}>
              Delete post
            </DropdownItem>
          </Dropdown>
          {state === "published" ? (
            <Button
              look="primary"
              disabled={busy || !changed}
              onClick={() => void publish(null)}
            >
              Publish changes
            </Button>
          ) : (
            <Button
              look="primary"
              disabled={busy}
              onClick={() => setDialog("publish")}
            >
              {state === "scheduled" ? "Update schedule…" : "Publish…"}
            </Button>
          )}
        </div>
      </div>

      <SaveProblems autosave={autosave} />

      <div className="flex flex-col gap-4">
        <div>
          <input
            id="title"
            aria-label="Title"
            placeholder="Post title"
            value={value.title}
            onChange={(event) => editTitle(event.target.value)}
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? "title-error" : undefined}
            className="w-full border-0 border-b-2 border-transparent bg-transparent px-0 py-1 text-2xl font-bold text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:ring-0 focus:outline-none sm:text-3xl dark:text-white"
          />
          {errors.title && (
            <p
              id="title-error"
              className="text-sm text-red-700 dark:text-red-400"
            >
              {errors.title}
            </p>
          )}
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Labelled
            label="Address"
            htmlFor="slug"
            error={errors.slug}
            hint={
              live && value.slug !== live.slug
                ? "Links to the old address will stop working."
                : undefined
            }
          >
            <div className="flex items-center gap-1.5">
              <span className="text-sm text-slate-500 dark:text-slate-400">
                /blog/
              </span>
              <input
                id="slug"
                value={value.slug}
                onChange={(event) => edit({ slug: event.target.value })}
                aria-invalid={Boolean(errors.slug)}
                className={inputClass(Boolean(errors.slug))}
              />
            </div>
          </Labelled>
          <Labelled label="Tags" htmlFor="tags" error={errors.tags}>
            <ChipInput
              id="tags"
              items={parseTags(value.tags)}
              parse={parseTags}
              onChange={(tags) => edit({ tags: tags.join(", ") })}
            />
          </Labelled>
        </div>
        <Labelled
          label="Summary"
          htmlFor="summary"
          error={errors.summary}
          hint={`Shown in lists, search results and the feed. ${value.summary.length} of 300 characters.`}
        >
          <textarea
            id="summary"
            rows={2}
            maxLength={300}
            value={value.summary}
            onChange={(event) => edit({ summary: event.target.value })}
            className={inputClass(Boolean(errors.summary))}
          />
        </Labelled>
        <div>
          <MarkdownEditor
            value={value.body}
            onChange={(body) => edit({ body })}
            onSave={() => void saveVersion()}
            tall={full}
          />
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            {words} {words === 1 ? "word" : "words"} ·{" "}
            {readingMinutes(value.body)} min read
          </p>
        </div>
      </div>

      {dialog === "publish" && (
        <PublishDialog
          scheduledFor={state === "scheduled" ? publishedAt : null}
          busy={busy}
          onPublish={publish}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === "link" && (
        <PreviewLinkDialog
          id={id}
          token={previewToken}
          onClose={() => setDialog(null)}
        />
      )}
    </div>
  );
}

function PublishDialog({
  scheduledFor,
  busy,
  onPublish,
  onClose,
}: {
  scheduledFor: string | null;
  busy: boolean;
  onPublish: (at: string | null) => void;
  onClose: () => void;
}) {
  const [later, setLater] = useState(scheduledFor !== null);
  const [at, setAt] = useState(() =>
    toLondonInput(scheduledFor ?? new Date(Date.now() + 24 * 3_600_000)),
  );
  return (
    <Modal title="Publish this post" onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onPublish(later ? at : null);
        }}
      >
        <fieldset className="flex flex-col gap-3">
          <legend className="sr-only">When</legend>
          {[
            { value: false, label: "Now" },
            { value: true, label: "Later" },
          ].map((option) => (
            <label key={option.label} className="flex items-center gap-2">
              <input
                type="radio"
                name="when"
                checked={later === option.value}
                onChange={() => setLater(option.value)}
              />
              {option.label}
            </label>
          ))}
        </fieldset>
        {later && (
          <div className="mt-4">
            <Labelled
              label="Date and time"
              htmlFor="publish-at"
              hint="London time. The post stays hidden until then."
            >
              <input
                id="publish-at"
                type="datetime-local"
                required
                value={at}
                onChange={(event) => setAt(event.target.value)}
                className={inputClass()}
              />
            </Labelled>
          </div>
        )}
        {scheduledFor && (
          <p className="mt-4 text-sm">
            Currently scheduled for {formatDateTime(scheduledFor)}.
          </p>
        )}
        <div className="mt-6 flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" look="primary" disabled={busy}>
            {later ? "Schedule" : "Publish now"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

function PreviewLinkDialog({
  id,
  token,
  onClose,
}: {
  id: string;
  token: string | null;
  onClose: () => void;
}) {
  const router = useRouter();
  const { toast } = useFeedback();
  const [current, setCurrent] = useState(token);
  const [busy, setBusy] = useState(false);
  const url = current && `${location.origin}/blog/preview/${current}`;

  const change = async (on: boolean) => {
    setBusy(true);
    const result = await setPreviewLink(id, on).catch(() => null);
    setBusy(false);
    if (!result?.ok) {
      return toast(result?.error ?? "The server can't be reached.", true);
    }
    setCurrent(result.token);
    router.refresh();
  };

  return (
    <Modal title="Private preview link" onClose={onClose}>
      <p className="mb-4 text-sm">
        Anyone with this link can read the current draft without signing in.
        Search engines don&apos;t list it. Replace it or switch it off to stop
        the old link working.
      </p>
      {url && (
        <div className="mb-4 flex items-center gap-2">
          <input
            readOnly
            aria-label="Preview link"
            value={url}
            onFocus={(event) => event.target.select()}
            className={inputClass()}
          />
          <CopyButton text={url} label="Copy the preview link" />
        </div>
      )}
      <div className="flex justify-end gap-2">
        {current && (
          <Button disabled={busy} onClick={() => void change(false)}>
            Switch off
          </Button>
        )}
        <Button
          look="primary"
          disabled={busy}
          onClick={() => void change(true)}
        >
          {current ? "Replace the link" : "Create a link"}
        </Button>
      </div>
    </Modal>
  );
}
