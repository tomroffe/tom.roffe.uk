import { getDb } from "@/db";
import { cvPdfs } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { queryPublishedCv } from "@/lib/cv";
import { CV_STYLES } from "@/lib/cv-pdf";
import { formatDateTime } from "@/lib/time";
import { Badge, buttonClass, Card } from "../../../ui/elements";
import UploadPdf from "./upload-pdf";

export default async function CvPdfsPage() {
  await requireAdmin();
  const [uploads, published] = await Promise.all([
    getDb()
      .select({
        style: cvPdfs.style,
        size: cvPdfs.size,
        uploadedAt: cvPdfs.uploadedAt,
      })
      .from(cvPdfs),
    queryPublishedCv(),
  ]);

  return (
    <div className="flex flex-col gap-5">
      <p className="max-w-2xl text-sm">
        The download button on the CV gives visitors these files. To make a new
        one, publish the CV, open it, choose a style and Short or Long, press
        print and save as PDF. Then upload it here.
      </p>
      {CV_STYLES.map((style) => {
        const upload = uploads.find((item) => item.style === style);
        // Without an upload, the file built into the site is used.
        const stale =
          published && (!upload || upload.uploadedAt < published.createdAt);
        return (
          <Card key={style}>
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-0 grow basis-56">
                <h2 className="font-semibold text-slate-900 capitalize dark:text-white">
                  {style}
                </h2>
                <p className="text-sm">
                  {upload
                    ? `Uploaded ${formatDateTime(upload.uploadedAt)}, ${Math.round(upload.size / 1000)} kB`
                    : "The file built into the site"}
                </p>
              </div>
              {stale ? (
                <Badge tone="amber">Older than the published CV</Badge>
              ) : (
                <Badge tone="green">Current</Badge>
              )}
              <a
                href={`/tom-roffe-cv-${style}.pdf`}
                target="_blank"
                className={buttonClass()}
              >
                View
              </a>
              <UploadPdf style={style} />
            </div>
          </Card>
        );
      })}
    </div>
  );
}
