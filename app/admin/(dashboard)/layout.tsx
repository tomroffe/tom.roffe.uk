import type { CvDataInput } from "@/app/admin/cv-schema";
import data from "@/app/cv/data.json";
import { requireAdmin } from "@/lib/auth";
import AdminNav from "../AdminNav";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();

  const roles =
    process.env.NODE_ENV === "development"
      ? (data as CvDataInput).jobs.map((job) => ({
          id: job.id,
          label:
            [job.company, job.role].filter(Boolean).join(" — ") ||
            "Untitled role",
        }))
      : null;

  return (
    <div className="mx-auto flex w-full max-w-6xl grow flex-col gap-6 px-4 md:flex-row">
      <AdminNav roles={roles} />
      <main className="min-w-0 grow py-8 text-slate-700 dark:text-slate-300">
        {children}
      </main>
    </div>
  );
}
