import { notFound } from "next/navigation";

// The CV editor writes to a file in the repository, so it exists only in
// local development. saveCvPatch() enforces the same rule.
export default function CvEditorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  return children;
}
