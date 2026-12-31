import { requireAdmin } from "@/lib/auth";
import AdminNav from "../admin-nav";
import { FeedbackProvider } from "../ui/feedback";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  return (
    <FeedbackProvider>
      <div className="mx-auto flex w-full max-w-7xl grow flex-col gap-x-8 px-4 md:flex-row">
        <AdminNav />
        <main className="min-w-0 grow py-6 text-slate-700 md:py-8 dark:text-slate-300">
          {children}
        </main>
      </div>
    </FeedbackProvider>
  );
}
