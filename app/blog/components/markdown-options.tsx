import rehypeShikiFromHighlighter from "@shikijs/rehype/core";
import type { Options } from "react-markdown";
import remarkGfm from "remark-gfm";
import type { getHighlighter } from "@/lib/highlighter";

/** Used by the public page and by the editor's preview, so they always match. */
export const markdownOptions = (
  highlighter: Awaited<ReturnType<typeof getHighlighter>>,
): Options => ({
  remarkPlugins: [remarkGfm],
  rehypePlugins: [
    [
      rehypeShikiFromHighlighter,
      highlighter,
      {
        themes: { light: "github-light", dark: "github-dark" },
        defaultColor: false,
        fallbackLanguage: "text",
      },
    ],
  ],
  components: {
    // The post title is the page's only h1.
    h1: ({ children }) => <h2>{children}</h2>,
    img: ({ src, alt, title }) => (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={typeof src === "string" ? src : undefined}
        alt={alt ?? ""}
        title={title}
        loading="lazy"
        decoding="async"
      />
    ),
  },
});
