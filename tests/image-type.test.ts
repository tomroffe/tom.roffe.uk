import { expect, it } from "vitest";
import { detectImageType } from "@/lib/image-type";

const bytes = (text: string) => Uint8Array.from(Buffer.from(text, "latin1"));

it("recognises images by their content", () => {
  expect(detectImageType(bytes("\x89PNG\r\n\x1a\n..."))).toBe("image/png");
  expect(detectImageType(bytes("\xff\xd8\xff\xe0"))).toBe("image/jpeg");
  expect(detectImageType(bytes("GIF89a.."))).toBe("image/gif");
  expect(detectImageType(bytes("RIFF1234WEBPVP8 "))).toBe("image/webp");
});

it("refuses everything else", () => {
  for (const text of [
    "",
    "<svg xmlns='http://www.w3.org/2000/svg'/>",
    "<html>",
    "RIFF1234WAVE",
  ])
    expect(detectImageType(bytes(text)), text).toBeNull();
});
