"use client";

import { Component, use, useEffect, useState, type ReactNode } from "react";
import { MarkdownHooks } from "react-markdown";
import { markdownOptions } from "@/app/blog/components/markdown-options";
import { getHighlighter } from "@/lib/highlighter";

// Rendered in the browser, so typing sends nothing to the server.
const loading = getHighlighter().then(markdownOptions);

export default function MarkdownPreview({ text }: { text: string }) {
  const options = use(loading);
  const [shown, setShown] = useState(text);
  useEffect(() => {
    const timer = setTimeout(() => setShown(text), 200);
    return () => clearTimeout(timer);
  }, [text]);

  if (!shown.trim()) {
    return <p className="text-sm text-slate-500">The preview appears here.</p>;
  }
  return (
    <div className="post-body">
      <Guard text={shown}>
        <MarkdownHooks {...options}>{shown}</MarkdownHooks>
      </Guard>
    </div>
  );
}

type GuardProps = { text: string; children: ReactNode };

/** A failed preview must not take the editor and its text with it. */
class Guard extends Component<GuardProps, { failed: boolean; text: string }> {
  state = { failed: false, text: this.props.text };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  /** Tries again as soon as the text changes. */
  static getDerivedStateFromProps(
    { text }: GuardProps,
    state: { text: string },
  ) {
    return text === state.text ? null : { failed: false, text };
  }
  render() {
    return this.state.failed ? (
      <p>This can&apos;t be previewed.</p>
    ) : (
      this.props.children
    );
  }
}
