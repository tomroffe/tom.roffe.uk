import { requireAdmin } from "@/lib/auth";
import { Card } from "../../ui/elements";
import { LinesField, TextField } from "./cv-fields";

export default async function CvProfilePage() {
  await requireAdmin();
  return (
    <div className="flex flex-col gap-5">
      <Card title="You">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField path="name" label="Name" />
          <TextField
            path="title"
            label="Job title"
            hint="Also shown on the home page."
          />
        </div>
      </Card>
      <Card title="Contact">
        <div className="grid gap-4 sm:grid-cols-2">
          <TextField path="contact.phoneDisplay" label="Phone, as shown" />
          <TextField
            path="contact.phoneTel"
            label="Phone, to dial"
            placeholder="+447700900000"
          />
          <TextField path="contact.email" label="Email" type="email" />
          <TextField path="contact.website" label="Website, as shown" />
          <TextField
            path="contact.websiteHref"
            label="Website link"
            placeholder="https://"
          />
        </div>
      </Card>
      <Card title="Address">
        <LinesField
          path="contact.printAddress"
          label="Address lines"
          noun="line"
        />
      </Card>
    </div>
  );
}
