import { requireAdmin } from "@/lib/auth";
import { Card } from "../../../ui/elements";
import { LinesField } from "../cv-fields";

export default async function CvInterestsPage() {
  await requireAdmin();
  return (
    <Card title="Hobbies and interests">
      <LinesField
        path="hobbies"
        label="Paragraphs"
        noun="paragraph"
        multiline
      />
    </Card>
  );
}
