import { requireAdmin } from "@/lib/auth";
import data from "@/app/cv/data.json";
import type { CvDataInput } from "@/app/admin/cv-schema";
import SectionForm from "@/app/admin/SectionForm";
import { StringList } from "@/app/admin/fields";

export default async function HobbiesPage() {
  await requireAdmin();
  return (
    <>
      <h2 className="mb-4 text-2xl font-bold">Hobbies</h2>
      <SectionForm initial={data as CvDataInput} sectionKeys={["hobbies"]}>
        <StringList name="hobbies" label="Hobby paragraphs" multiline />
      </SectionForm>
    </>
  );
}
