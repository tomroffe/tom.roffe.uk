export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

/**
 * Works out the type from the file itself, never from what the browser claims.
 * SVG is left out on purpose: it can contain scripts.
 */
export function detectImageType(data: Uint8Array): string | null {
  const text = (from: number, to: number) =>
    String.fromCharCode(...data.subarray(from, to));
  if (text(0, 8) === "\x89PNG\r\n\x1a\n") return "image/png";
  if (text(0, 3) === "\xff\xd8\xff") return "image/jpeg";
  if (["GIF87a", "GIF89a"].includes(text(0, 6))) return "image/gif";
  if (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") return "image/webp";
  return null;
}
