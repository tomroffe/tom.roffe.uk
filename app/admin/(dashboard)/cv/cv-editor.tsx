"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Dropdown, DropdownItem } from "flowbite-react";
import type { CvData } from "@/app/cv/data";
import { cleanCv, cvSchema } from "@/lib/cv-schema";
import { Badge, Button, buttonClass, PageHeader } from "../../ui/elements";
import { useFeedback } from "../../ui/feedback";
import { SaveProblems, SaveStatusText } from "../../ui/save-status";
import { useAutosave } from "../../ui/use-autosave";
import { discardCv, publishCv, restoreCv } from "./actions";

const TABS = [
  { path: "", label: "Profile", keys: ["name", "title", "contact"] },
  { path: "/experience", label: "Experience", keys: ["jobs"] },
  { path: "/education", label: "Education", keys: ["education"] },
  {
    path: "/skills",
    label: "Skills",
    keys: [
      "languages",
      "platforms",
      "software",
      "cloud",
      "cloudNative",
      "dataScience",
      "otherSkills",
    ],
  },
  { path: "/interests", label: "Interests", keys: ["hobbies"] },
  { path: "/pdfs", label: "PDFs", keys: [] },
  { path: "/history", label: "History", keys: [] },
];

type Path = (string | number)[];
const split = (path: string): Path =>
  path.split(".").map((part) => (/^\d+$/.test(part) ? Number(part) : part));

const getIn = (value: unknown, [key, ...rest]: Path): unknown =>
  key === undefined
    ? value
    : getIn((value as Record<string | number, unknown>)?.[key], rest);

/** A copy with one value replaced. Everything else is shared, not copied. */
function setIn(value: unknown, [key, ...rest]: Path, next: unknown): unknown {
  if (key === undefined) return next;
  const inner = setIn(
    (value as Record<string | number, unknown>)?.[key],
    rest,
    next,
  );
  return Array.isArray(value)
    ? value.with(key as number, inner)
    : { ...(value as object), [key]: inner };
}

type Editor = {
  cv: CvData;
  set: (path: string, value: unknown) => void;
  /** What is wrong, by path. Empty until the author tries to publish. */
  issues: Map<string, string>;
  restore: (version: number) => Promise<void>;
  busy: boolean;
};
const EditorContext = createContext<Editor | null>(null);

export function useCv(): Editor {
  return useContext(EditorContext)!;
}

/** One value of the CV: what it is, how to change it and what is wrong. */
export function useCvField<T>(path: string) {
  const { cv, set, issues } = useCv();
  return {
    value: getIn(cv, split(path)) as T,
    change: (value: T) => set(path, value),
    error: issues.get(path),
  };
}

/** Whether anything at or below this path needs attention. */
export function useHasIssue(path: string): boolean {
  const { issues } = useCv();
  return [...issues.keys()].some(
    (key) => key === path || key.startsWith(`${path}.`),
  );
}

export default function CvEditor({
  initial,
  live,
  rev,
  version,
  children,
}: {
  initial: CvData;
  live: CvData;
  rev: number;
  version: number | null;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { toast, confirm } = useFeedback();
  const autosave = useAutosave<CvData>({
    endpoint: "/admin/api/cv",
    initial,
    rev,
    storageKey: "admin:cv",
  });
  const { value: cv, update, save, adopt } = autosave;
  const [checking, setChecking] = useState(false);
  const [busy, setBusy] = useState(false);

  const issues = useMemo(() => {
    const found = new Map<string, string>();
    if (!checking) return found;
    for (const issue of cvSchema.safeParse(cleanCv(cv)).error?.issues ?? []) {
      found.set(issue.path.join("."), issue.message);
    }
    return found;
  }, [checking, cv]);

  const changed = useMemo(
    () => JSON.stringify(sorted(cv)) !== JSON.stringify(sorted(live)),
    [cv, live],
  );

  const run = async (
    task: () => Promise<
      { ok: true; rev: number; value: CvData } | { ok: false; error: string }
    >,
    done: string,
  ) => {
    setBusy(true);
    try {
      if (!(await save())) return;
      const result = await task();
      if (!result.ok) return toast(result.error, true);
      adopt(result.rev, result.value);
      setChecking(false);
      toast(done);
      router.refresh();
    } catch {
      toast("The server can't be reached. Your changes are still here.", true);
    } finally {
      setBusy(false);
    }
  };

  const publish = async () => {
    if (!cvSchema.safeParse(cleanCv(cv)).success) {
      setChecking(true);
      toast("Some details are missing. See the marked tabs.", true);
      return;
    }
    await run(
      () => publishCv(autosave.currentRev()),
      "Published. Check whether the PDFs need updating too.",
    );
  };

  const discard = async () => {
    const yes = await confirm({
      title: "Discard your changes?",
      body: "The editor goes back to the public CV. What you have now stays in the history.",
      action: "Discard changes",
    });
    if (yes) await run(discardCv, "Changes discarded.");
  };

  const preview = async () => {
    // Opened first, because browsers block windows opened after a wait.
    const tab = window.open("", "_blank");
    const saved = await save();
    if (saved && tab) tab.location.href = "/admin/cv-preview";
    else tab?.close();
  };

  const editor: Editor = {
    cv,
    set: (path, value) =>
      update((current) => setIn(current, split(path), value) as CvData),
    issues,
    restore: (id) =>
      run(
        () => restoreCv(id),
        "Restored into the draft. Publish it when you are ready.",
      ),
    busy,
  };

  return (
    <EditorContext value={editor}>
      <PageHeader title="CV">
        {changed ? (
          <Badge tone="amber">Unpublished changes</Badge>
        ) : (
          <Badge tone="green">
            {version ? `Version ${version} is public` : "Up to date"}
          </Badge>
        )}
        <SaveStatusText status={autosave.status} />
        <Button onClick={() => void preview()}>Preview</Button>
        <Dropdown
          label="More"
          renderTrigger={() => (
            <button type="button" className={buttonClass()}>
              More
            </button>
          )}
        >
          <DropdownItem
            onClick={async () => {
              if (await save(true)) toast("Saved, and added to the history.");
            }}
          >
            Save a version
          </DropdownItem>
          <DropdownItem as="a" href="/admin/api/cv-export" download>
            Export JSON
          </DropdownItem>
          {changed && (
            <DropdownItem onClick={() => void discard()}>
              Discard changes
            </DropdownItem>
          )}
        </Dropdown>
        <Button
          look="primary"
          disabled={busy || !changed}
          onClick={() => void publish()}
        >
          Publish
        </Button>
      </PageHeader>

      <SaveProblems autosave={autosave} />

      <nav
        aria-label="CV sections"
        className="mb-6 flex gap-1 overflow-x-auto border-b border-slate-200 dark:border-slate-700"
      >
        {TABS.map(({ path, label, keys }) => {
          const href = `/admin/cv${path}`;
          const active = path ? pathname.startsWith(href) : pathname === href;
          const wrong = [...issues.keys()].some((key) =>
            keys.includes(key.split(".")[0]),
          );
          return (
            <Link
              key={path}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`shrink-0 border-b-2 px-3 py-2 text-sm font-medium ${
                active
                  ? "border-sky-700 text-sky-800 dark:border-sky-400 dark:text-sky-200"
                  : "border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white"
              }`}
            >
              {label}
              {wrong && (
                <span className="ml-1.5 rounded-full bg-red-700 px-1.5 text-xs text-white">
                  !<span className="sr-only"> needs attention</span>
                </span>
              )}
            </Link>
          );
        })}
      </nav>
      {children}
    </EditorContext>
  );
}

/** Same content, same text: the database does not keep the order of keys. */
function sorted(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(sorted);
  if (value && typeof value === "object") {
    return Object.entries(value)
      .filter(([, item]) => item !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([key, item]) => [key, sorted(item)]);
  }
  return value;
}
