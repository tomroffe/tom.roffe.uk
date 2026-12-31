import { requireAdmin } from "@/lib/auth";
import { Card } from "../../../ui/elements";
import { TextField } from "../cv-fields";
import { CoursesField } from "../cv-lists";

export default async function CvEducationPage() {
  await requireAdmin();
  return (
    <div className="flex flex-col gap-5">
      <Card title="Degree">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField path="education.degree.title" label="Degree" />
          <TextField path="education.degree.institution" label="University" />
          <TextField path="education.degree.note" label="Note" />
        </div>
      </Card>
      <Card title="Industry training">
        <CoursesField />
      </Card>
    </div>
  );
}
