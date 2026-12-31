import Link from "next/link";
import { formatDateTime } from "@/lib/time";
import { Badge } from "./elements";

export default function VersionList({
  versions,
  selected,
  path,
}: {
  versions: {
    id: string | number;
    kind: "saved" | "published";
    createdAt: Date;
    label?: string;
  }[];
  selected: string | number;
  path: string;
}) {
  return (
    <ul className="flex max-h-[70vh] flex-col gap-1 overflow-y-auto">
      {versions.map((version) => (
        <li key={version.id}>
          <Link
            href={`${path}?v=${version.id}`}
            aria-current={version.id === selected ? "true" : undefined}
            scroll={false}
            className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm ${
              version.id === selected
                ? "bg-sky-50 text-sky-900 dark:bg-sky-950 dark:text-sky-100"
                : "hover:bg-slate-100 dark:hover:bg-slate-800"
            }`}
          >
            <span>
              {version.label && (
                <span className="block font-medium">{version.label}</span>
              )}
              {formatDateTime(version.createdAt)}
            </span>
            {version.kind === "published" && (
              <Badge tone="green">Published</Badge>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
