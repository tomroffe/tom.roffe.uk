import { requireAdmin } from "@/lib/auth";
import data from "@/app/cv/data.json";
import type { CvDataInput } from "@/app/admin/cv-schema";
import SectionForm from "@/app/admin/SectionForm";
import { EducationFields } from "@/app/admin/fields";

export default async function EducationPage() {
  await requireAdmin();
  return (
    <>
      <h2 className="mb-4 text-2xl font-bold">Education</h2>
      <SectionForm initial={data as CvDataInput} sectionKeys={["education"]}>
        <EducationFields />
      </SectionForm>
    </>
  );
}
