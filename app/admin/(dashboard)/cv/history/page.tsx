import { desc } from "drizzle-orm";
import Diff from "@/app/admin/ui/diff";
import { EmptyState } from "@/app/admin/ui/elements";
import VersionList from "@/app/admin/ui/version-list";
import { getDb } from "@/db";
import { cvVersions } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { getCvState } from "@/lib/cv";
import { cvToText } from "@/lib/cv-format";
import RestoreCvButton from "./restore-cv-button";

export default async function CvHistoryPage({
  searchParams,
}: {
  searchParams: Promise<{ v?: string | string[] }>;
}) {
  await requireAdmin();
  const { v } = await searchParams;
  const [versions, { data }] = await Promise.all([
    getDb().select().from(cvVersions).orderBy(desc(cvVersions.id)),
    getCvState(),
  ]);
  const selected =
    versions.find((version) => String(version.id) === v) ?? versions[0];
  if (!selected) {
    return (
      <EmptyState>
        Nothing here yet. Versions are kept when you publish, or choose “Save a
        version” in the More menu.
      </EmptyState>
    );
  }
  return (
    <div className="grid gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <VersionList
        versions={versions.map((version) => ({
          ...version,
          label: `Version ${version.id}`,
        }))}
        selected={selected.id}
        path="/admin/cv/history"
      />
      <div>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-900 dark:text-white">
            From version {selected.id} to the current draft
          </h2>
          <RestoreCvButton version={selected.id} />
        </div>
        <Diff from={cvToText(selected.data)} to={cvToText(data)} />
      </div>
    </div>
  );
}
