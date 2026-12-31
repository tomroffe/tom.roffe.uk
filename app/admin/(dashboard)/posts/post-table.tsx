"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowTopRightOnSquareIcon,
  DocumentDuplicateIcon,
  TrashIcon,
} from "@heroicons/react/24/outline";
import { formatDateTime } from "@/lib/time";
import {
  Badge,
  Button,
  buttonClass,
  EmptyState,
  inputClass,
} from "../../ui/elements";
import { useFeedback } from "../../ui/feedback";
import { deletePost, duplicatePost } from "./actions";
import type { PostRow, PostState } from "./post-row";

const FILTERS: { key: PostState | "all"; label: string }[] = [
  { key: "all", label: "All" },
  { key: "draft", label: "Drafts" },
  { key: "scheduled", label: "Scheduled" },
  { key: "published", label: "Published" },
];

export function StateBadge({ state }: { state: PostState }) {
  if (state === "published") return <Badge tone="green">Published</Badge>;
  if (state === "scheduled") return <Badge tone="sky">Scheduled</Badge>;
  return <Badge>Draft</Badge>;
}

export default function PostTable({ posts }: { posts: PostRow[] }) {
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<PostState | "all">("all");

  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const matching = posts.filter((post) => {
    const text = [post.title, post.slug, ...post.tags].join(" ").toLowerCase();
    return words.every((word) => text.includes(word));
  });
  const shown = matching.filter(
    (post) => filter === "all" || post.state === filter,
  );

  const duplicate = async (post: PostRow) => {
    const result = await duplicatePost(post.id);
    if (!result.ok) return toast(result.error, true);
    router.push(`/admin/posts/${result.id}`);
  };
  const remove = async (post: PostRow) => {
    const yes = await confirm({
      title: `Delete “${post.title}”?`,
      body: "The post and its history are deleted. This cannot be undone.",
      action: "Delete post",
    });
    if (!yes) return;
    const result = await deletePost(post.id);
    toast(result.ok ? "Post deleted." : result.error, !result.ok);
    router.refresh();
  };

  if (!posts.length) {
    return (
      <EmptyState>No posts yet. Press “New post” to start one.</EmptyState>
    );
  }
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <input
          type="search"
          aria-label="Search posts"
          placeholder="Search title, address or tag"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className={`${inputClass()} sm:max-w-xs`}
        />
        <div role="group" aria-label="Show" className="flex flex-wrap gap-1">
          {FILTERS.map(({ key, label }) => (
            <Button
              key={key}
              small
              look={filter === key ? "primary" : "quiet"}
              aria-pressed={filter === key}
              onClick={() => setFilter(key)}
            >
              {label}{" "}
              {
                matching.filter((post) => key === "all" || post.state === key)
                  .length
              }
            </Button>
          ))}
        </div>
      </div>
      {!shown.length && <EmptyState>No posts match.</EmptyState>}
      <ul className="divide-y divide-slate-200 dark:divide-slate-800">
        {shown.map((post) => (
          <li
            key={post.id}
            className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3"
          >
            <div className="min-w-0 grow basis-64">
              <Link
                href={`/admin/posts/${post.id}`}
                className="block truncate font-medium text-slate-900 hover:text-sky-700 dark:text-white dark:hover:text-sky-300"
              >
                {post.title}
              </Link>
              <p className="truncate text-sm text-slate-500 dark:text-slate-400">
                {post.state === "scheduled"
                  ? `Goes live ${formatDateTime(post.publishedAt!)}`
                  : `Edited ${formatDateTime(post.editedAt)}`}
                {post.slug && ` · /blog/${post.slug}`}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {post.changed && <Badge tone="amber">Unpublished changes</Badge>}
              <StateBadge state={post.state} />
            </div>
            <div className="flex items-center">
              {post.state === "published" && (
                <a
                  href={`/blog/${post.slug}`}
                  target="_blank"
                  aria-label={`View ${post.title}`}
                  title="View"
                  className={buttonClass("quiet", true)}
                >
                  <ArrowTopRightOnSquareIcon className="size-4" />
                </a>
              )}
              <Button
                look="quiet"
                small
                aria-label={`Duplicate ${post.title}`}
                title="Duplicate"
                onClick={() => void duplicate(post)}
              >
                <DocumentDuplicateIcon className="size-4" />
              </Button>
              <Button
                look="quiet"
                small
                aria-label={`Delete ${post.title}`}
                title="Delete"
                onClick={() => void remove(post)}
              >
                <TrashIcon className="size-4" />
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
