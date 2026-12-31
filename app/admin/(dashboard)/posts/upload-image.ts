import { MAX_IMAGE_BYTES } from "@/lib/image-type";

/** Uploads one image. Throws an Error with a message for the author. */
export async function uploadImage(file: File): Promise<{ id: string }> {
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error(`${file.name}: images can be up to 2 MB.`);
  }
  const response = await fetch(
    `/admin/api/images?name=${encodeURIComponent(file.name)}`,
    {
      method: "POST",
      body: file,
      headers: { "Content-Type": "application/octet-stream" },
    },
  ).catch(() => null);
  const result: { id?: string; error?: string } | null = await response
    ?.json()
    .catch(() => null);
  if (!result?.id) {
    throw new Error(`${file.name}: ${result?.error ?? "the upload failed."}`);
  }
  return { id: result.id };
}

export const imageUrl = (id: string) => `/blog/images/${id}`;

/** "my-diagram_v2.png" suggests the description "my diagram v2". */
export const imageMarkdown = ({ id, name }: { id: string; name: string }) => {
  const words = name
    .replace(/\.\w+$/, "")
    .replace(/[-_[\]()\\]+/g, " ")
    .trim();
  return `![${words || "Describe this image"}](${imageUrl(id)})`;
};
