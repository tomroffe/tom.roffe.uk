import { requireAdmin } from "@/lib/auth";
import data from "@/app/cv/data.json";
import type { CvDataInput } from "@/app/admin/cv-schema";
import SectionForm from "@/app/admin/SectionForm";
import { ContactFields } from "@/app/admin/fields";

export default async function ContactPage() {
  await requireAdmin();
  return (
    <>
      <h2 className="mb-4 text-2xl font-bold">Contact</h2>
      <SectionForm initial={data as CvDataInput} sectionKeys={["contact"]}>
        <ContactFields />
      </SectionForm>
    </>
  );
}
