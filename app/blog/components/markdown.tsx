import { MarkdownAsync } from "react-markdown";
import { getHighlighter } from "@/lib/highlighter";
import { markdownOptions } from "./markdown-options";

/**
 * Renders a post. Raw HTML in the Markdown is shown as text, never as markup,
 * and react-markdown drops unsafe links such as javascript: URLs.
 */
export default async function Markdown({ children }: { children: string }) {
  const options = markdownOptions(await getHighlighter());
  return (
    <div className="post-body">
      {await MarkdownAsync({ ...options, children })}
    </div>
  );
}
