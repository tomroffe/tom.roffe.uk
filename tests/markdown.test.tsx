import { renderToStaticMarkup } from "react-dom/server";
import { expect, it } from "vitest";
import Markdown from "@/app/blog/components/markdown";

const render = async (children: string) =>
  renderToStaticMarkup(await Markdown({ children }));

it("never outputs raw HTML or unsafe links", async () => {
  const html = await render(
    `<script>alert(1)</script>\n\n<img src=x onerror=alert(1)>\n\n[click](javascript:alert(1))`,
  );
  expect(html).not.toMatch(/<script|<img|javascript:/);
});

it("highlights known languages and copes with unknown ones", async () => {
  expect(await render("```yaml\na: 1\n```")).toContain("--shiki-dark");
  expect(await render("```nonsense\nhello\n```")).toContain("hello");
});
