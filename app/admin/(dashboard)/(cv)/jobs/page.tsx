import { requireAdmin } from "@/lib/auth";
import data from "@/app/cv/data.json";
import type { CvDataInput } from "@/app/admin/cv-schema";
import SectionForm from "@/app/admin/SectionForm";
import { JobsList } from "@/app/admin/fields";

export default async function JobsPage() {
  await requireAdmin();
  return (
    <>
      <h2 className="mb-1 text-2xl font-bold">Roles</h2>
      <p className="mb-4 text-sm text-gray-500">
        Reorder, remove or add roles, then Save. Edit a role to change its
        details. A new role must be saved before it can be edited.
      </p>
      <SectionForm initial={data as CvDataInput} sectionKeys={["jobs"]}>
        <JobsList />
      </SectionForm>
    </>
  );
}
