import { requireAdmin } from "@/lib/auth";
import { Card } from "../../../ui/elements";
import { ChipField, LinesField } from "../cv-fields";
import { SkillGroupsField } from "../cv-lists";

export default async function CvSkillsPage() {
  await requireAdmin();
  return (
    <div className="flex flex-col gap-5">
      <Card title="Lists">
        <div className="flex flex-col gap-4">
          <ChipField path="languages" label="Languages and scripting" />
          <ChipField path="cloudNative" label="Cloud native applications" />
          <ChipField path="dataScience" label="Data science tooling" />
        </div>
      </Card>
      <Card title="Operating systems and platforms">
        <SkillGroupsField path="platforms" nameKey="label" />
      </Card>
      <Card title="Software">
        <SkillGroupsField path="software" nameKey="title" />
      </Card>
      <Card title="Cloud services">
        <SkillGroupsField path="cloud" nameKey="title" />
      </Card>
      <Card title="Other">
        <LinesField path="otherSkills" label="Other skills" noun="skill" />
      </Card>
    </div>
  );
}
