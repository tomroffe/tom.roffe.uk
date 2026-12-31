import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { images } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { imageUses } from "@/lib/post-store";
import { formatDateTime } from "@/lib/time";
import ImageGrid from "./image-grid";

export default async function ImagesPage() {
  await requireAdmin();
  const [rows, uses] = await Promise.all([
    getDb()
      .select({
        id: images.id,
        name: images.name,
        size: images.size,
        createdAt: images.createdAt,
      })
      .from(images)
      .orderBy(desc(images.createdAt)),
    imageUses(),
  ]);
  return (
    <ImageGrid
      images={rows.map((row) => ({
        ...row,
        createdAt: formatDateTime(row.createdAt),
        uses: uses.get(row.id) ?? [],
      }))}
    />
  );
}
