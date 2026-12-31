import CvLayout from "@/app/cv/layout";
import CvView from "@/app/cv/components/CvView";
import { requireAdmin } from "@/lib/auth";
import { getCvState } from "@/lib/cv";

/** The draft on the real CV page, with the same style and length switches. */
export default async function CvPreviewPage() {
  await requireAdmin();
  const { data, hasDraft } = await getCvState();
  return (
    <>
      <p className="bg-amber-100 px-4 py-2 text-center text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-100 print:hidden">
        {hasDraft
          ? "Preview of your draft. Visitors still see the published CV."
          : "There are no unpublished changes. This is the published CV."}
      </p>
      <CvLayout>
        <CvView cv={data} />
      </CvLayout>
    </>
  );
}
