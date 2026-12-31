"use client";

import { useEffect, useRef, useState } from "react";
import { defaultKeymap, history, historyKeymap } from "@codemirror/commands";
import { markdown } from "@codemirror/lang-markdown";
import { syntaxHighlighting } from "@codemirror/language";
import { EditorSelection, Prec } from "@codemirror/state";
import { EditorView, keymap, placeholder } from "@codemirror/view";
import { classHighlighter } from "@lezer/highlight";
import {
  BoldIcon,
  CodeBracketIcon,
  CodeBracketSquareIcon,
  H2Icon,
  ItalicIcon,
  LinkIcon,
  ListBulletIcon,
  NumberedListIcon,
  PhotoIcon,
  RectangleStackIcon,
} from "@heroicons/react/24/outline";
import { Button } from "../../ui/elements";
import { useFeedback } from "../../ui/feedback";
import ImagePicker from "./image-picker";
import MarkdownPreview from "./markdown-preview";
import { imageMarkdown, uploadImage } from "./upload-image";

/** Puts text around the selection, or takes it away if it is there already. */
function wrap(mark: string, fallback: string) {
  return (view: EditorView) => {
    const { state } = view;
    view.dispatch(
      state.changeByRange((range) => {
        const before = state.sliceDoc(range.from - mark.length, range.from);
        const after = state.sliceDoc(range.to, range.to + mark.length);
        if (before === mark && after === mark) {
          return {
            changes: [
              { from: range.from - mark.length, to: range.from },
              { from: range.to, to: range.to + mark.length },
            ],
            range: EditorSelection.range(
              range.from - mark.length,
              range.to - mark.length,
            ),
          };
        }
        const text = state.sliceDoc(range.from, range.to) || fallback;
        const from = range.from + mark.length;
        return {
          changes: {
            from: range.from,
            to: range.to,
            insert: mark + text + mark,
          },
          range: EditorSelection.range(from, from + text.length),
        };
      }),
      { userEvent: "input", scrollIntoView: true },
    );
    view.focus();
    return true;
  };
}

/** Starts every selected line with some text, or takes it away again. */
function prefix(text: (line: number) => string, pattern: RegExp) {
  return (view: EditorView) => {
    const { state } = view;
    const { from, to } = state.selection.main;
    const first = state.doc.lineAt(from).number;
    const last = state.doc.lineAt(to).number;
    const lines = Array.from({ length: last - first + 1 }, (_, i) =>
      state.doc.line(first + i),
    );
    const remove = lines.every((line) => pattern.test(line.text));
    view.dispatch({
      changes: lines.map((line, i) => ({
        from: line.from,
        to: line.from + (pattern.exec(line.text)?.[0].length ?? 0),
        insert: remove ? "" : text(i),
      })),
      userEvent: "input",
    });
    view.focus();
    return true;
  };
}

function link(view: EditorView) {
  const { from, to } = view.state.selection.main;
  const text = view.state.sliceDoc(from, to) || "text";
  const url = from + text.length + 3;
  view.dispatch({
    changes: { from, to, insert: `[${text}](https://)` },
    selection: { anchor: url, head: url + "https://".length },
    userEvent: "input",
  });
  view.focus();
  return true;
}

/** Inserts text on lines of its own. */
function insertBlock(view: EditorView, text: string, selectFrom = -1) {
  const { from, to } = view.state.selection.main;
  const start = from === view.state.doc.lineAt(from).from ? "" : "\n\n";
  view.dispatch({
    changes: { from, to, insert: `${start}${text}\n` },
    selection: {
      anchor:
        from + start.length + (selectFrom < 0 ? text.length + 1 : selectFrom),
    },
    userEvent: "input",
    scrollIntoView: true,
  });
  view.focus();
}

function codeBlock(view: EditorView) {
  const { from, to } = view.state.selection.main;
  const text = view.state.sliceDoc(from, to);
  insertBlock(view, `\`\`\`bash\n${text}\n\`\`\``, 8);
  return true;
}

const bold = wrap("**", "bold text");
const italic = wrap("_", "italic text");

const TOOLS = [
  { label: "Bold (⌘B)", icon: BoldIcon, run: bold },
  { label: "Italic (⌘I)", icon: ItalicIcon, run: italic },
  {
    label: "Heading",
    icon: H2Icon,
    run: prefix(() => "## ", /^#{1,6} /),
  },
  { label: "Link (⌘K)", icon: LinkIcon, run: link },
  {
    label: "List",
    icon: ListBulletIcon,
    run: prefix(() => "- ", /^[-*] /),
  },
  {
    label: "Numbered list",
    icon: NumberedListIcon,
    run: prefix((line) => `${line + 1}. `, /^\d+\. /),
  },
  { label: "Code", icon: CodeBracketIcon, run: wrap("`", "code") },
  { label: "Code block", icon: CodeBracketSquareIcon, run: codeBlock },
];

const imageFiles = (data: DataTransfer | null) =>
  [...(data?.files ?? [])].filter((file) => file.type.startsWith("image/"));

export default function MarkdownEditor({
  value,
  onChange,
  onSave,
  tall,
}: {
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
  tall: boolean;
}) {
  const { toast } = useFeedback();
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [picking, setPicking] = useState(false);
  const holder = useRef<HTMLDivElement>(null);
  const editor = useRef<EditorView | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const upload = async (files: File[]) => {
    const view = editor.current;
    for (const file of view ? files : []) {
      // Marks the place while the upload runs, wherever the cursor goes.
      const mark = `![Uploading ${crypto.randomUUID().slice(0, 8)}…]()`;
      insertBlock(view!, mark);
      let result = "";
      try {
        const { id } = await uploadImage(file);
        result = imageMarkdown({ id, name: file.name });
      } catch (error) {
        toast((error as Error).message, true);
      }
      const at = view!.state.doc.toString().indexOf(mark);
      if (at >= 0) {
        view!.dispatch({
          changes: { from: at, to: at + mark.length, insert: result },
        });
      }
    }
  };

  // The editor is created once and always calls the latest handlers.
  const handlers = useRef({ onChange, onSave, upload });
  useEffect(() => {
    handlers.current = { onChange, onSave, upload };
  });
  const firstValue = useRef(value);

  useEffect(() => {
    const view = new EditorView({
      parent: holder.current!,
      doc: firstValue.current,
      extensions: [
        history(),
        markdown(),
        syntaxHighlighting(classHighlighter),
        EditorView.lineWrapping,
        placeholder("Write in Markdown. Paste or drop images here."),
        EditorView.contentAttributes.of({
          "aria-label": "Post, in Markdown",
          spellcheck: "true",
        }),
        // Tab is left alone, so the keyboard can leave the editor.
        Prec.high(
          keymap.of([
            { key: "Mod-b", run: bold },
            { key: "Mod-i", run: italic },
            { key: "Mod-k", run: link },
          ]),
        ),
        keymap.of([...defaultKeymap, ...historyKeymap]),
        EditorView.domEventHandlers({
          paste: (event) => {
            const files = imageFiles(event.clipboardData);
            if (!files.length) return false;
            event.preventDefault();
            void handlers.current.upload(files);
            return true;
          },
          drop: (event, target) => {
            const files = imageFiles(event.dataTransfer);
            if (!files.length) return false;
            event.preventDefault();
            const at = target.posAtCoords({
              x: event.clientX,
              y: event.clientY,
            });
            if (at !== null) target.dispatch({ selection: { anchor: at } });
            void handlers.current.upload(files);
            return true;
          },
        }),
        EditorView.updateListener.of((change) => {
          if (change.docChanged) {
            handlers.current.onChange(change.state.doc.toString());
          }
        }),
      ],
    });
    editor.current = view;
    // The whole page, so that saving also works from the other fields.
    const saveShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === "s") {
        event.preventDefault();
        handlers.current.onSave();
      }
    };
    window.addEventListener("keydown", saveShortcut);
    return () => {
      window.removeEventListener("keydown", saveShortcut);
      view.destroy();
      editor.current = null;
    };
  }, []);

  // Changed from outside: another tab, discarding or a recovered copy.
  useEffect(() => {
    const view = editor.current;
    if (view && view.state.doc.toString() !== value) {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: value },
      });
    }
  }, [value]);

  const height = tall ? "h-[calc(100vh-9rem)]" : "h-[70vh] min-h-96";
  return (
    <div className="overflow-hidden rounded-xl border border-slate-300 dark:border-slate-600">
      <div className="flex flex-wrap items-center gap-0.5 border-b border-slate-300 bg-slate-50 p-1.5 dark:border-slate-600 dark:bg-slate-800">
        {TOOLS.map(({ label, icon: Icon, run }) => (
          <Button
            key={label}
            look="quiet"
            small
            title={label}
            aria-label={label}
            onClick={() => editor.current && run(editor.current)}
          >
            <Icon className="size-4.5" />
          </Button>
        ))}
        <Button
          look="quiet"
          small
          title="Upload an image"
          aria-label="Upload an image"
          onClick={() => fileInput.current?.click()}
        >
          <PhotoIcon className="size-4.5" />
        </Button>
        <Button
          look="quiet"
          small
          title="Choose from your images"
          aria-label="Choose from your images"
          onClick={() => setPicking(true)}
        >
          <RectangleStackIcon className="size-4.5" />
        </Button>
        <input
          ref={fileInput}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/gif"
          aria-label="Image files"
          className="hidden"
          onChange={(event) => {
            const files = [...(event.target.files ?? [])];
            event.target.value = "";
            void upload(files);
          }}
        />
        <div
          role="group"
          aria-label="View"
          className="ml-auto flex gap-1 lg:hidden"
        >
          {(["write", "preview"] as const).map((name) => (
            <Button
              key={name}
              small
              look={tab === name ? "primary" : "quiet"}
              aria-pressed={tab === name}
              onClick={() => setTab(name)}
            >
              {name === "write" ? "Write" : "Preview"}
            </Button>
          ))}
        </div>
      </div>
      <div className="grid lg:grid-cols-2">
        <div
          ref={holder}
          className={`post-editor min-w-0 ${height} ${tab === "write" ? "" : "max-lg:hidden"}`}
        />
        <div
          role="region"
          aria-label="Preview"
          tabIndex={0}
          className={`min-w-0 overflow-y-auto border-slate-300 p-5 lg:border-l dark:border-slate-600 ${height} ${
            tab === "preview" ? "" : "max-lg:hidden"
          }`}
        >
          <MarkdownPreview text={value} />
        </div>
      </div>
      {picking && (
        <ImagePicker
          onClose={() => setPicking(false)}
          onPick={(image) => {
            setPicking(false);
            // After the dialog has given the focus back.
            setTimeout(() => {
              if (editor.current) {
                insertBlock(editor.current, imageMarkdown(image));
              }
            });
          }}
        />
      )}
    </div>
  );
}
