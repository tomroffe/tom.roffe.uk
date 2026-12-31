import rehypeShikiFromHighlighter from "@shikijs/rehype/core";
import { MarkdownAsync } from "react-markdown";
import remarkGfm from "remark-gfm";
import { getHighlighter } from "@/lib/highlighter";

/**
 * Renders a post. Raw HTML in the Markdown is shown as text, never as markup,
 * and react-markdown drops unsafe links such as javascript: URLs.
 */
export default async function Markdown({ children }: { children: string }) {
  const highlighter = await getHighlighter();
  return (
    <div className="post-body">
      {await MarkdownAsync({
        children,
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
      })}
    </div>
  );
}
