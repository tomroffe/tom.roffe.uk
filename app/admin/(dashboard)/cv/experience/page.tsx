import { requireAdmin } from "@/lib/auth";
import { RolesField } from "../cv-lists";

export default async function CvExperiencePage() {
  await requireAdmin();
  return <RolesField />;
}
