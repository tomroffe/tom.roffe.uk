import { requireAdmin } from "@/lib/auth";
import { getCvState } from "@/lib/cv";
import CvEditor from "./cv-editor";

// The draft lives here, so moving between the tabs never loses an edit.
export default async function CvEditorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAdmin();
  const { data, live, rev, version } = await getCvState();
  return (
    <CvEditor
      initial={data}
      live={live}
      rev={rev}
      version={version?.id ?? null}
    >
      {children}
    </CvEditor>
  );
}
