"use client";

import { useState } from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";

/** Words as chips: type and press Enter. Alt and an arrow key moves a chip. */
export default function ChipInput({
  id,
  items,
  onChange,
  parse = (text) => [text.trim()].filter(Boolean),
  placeholder = "Type and press Enter",
}: {
  id: string;
  items: string[];
  onChange: (items: string[]) => void;
  /** Turns typed or pasted text into chips. */
  parse?: (text: string) => string[];
  placeholder?: string;
}) {
  const [text, setText] = useState("");
  const [dragged, setDragged] = useState<number | null>(null);

  const add = () => {
    setText("");
    const fresh = parse(text).filter((item) => !items.includes(item));
    if (fresh.length) onChange([...items, ...new Set(fresh)]);
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= items.length || from === to) return;
    onChange(items.toSpliced(from, 1).toSpliced(to, 0, items[from]));
  };

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-300 bg-white p-1.5 focus-within:ring-2 focus-within:ring-sky-500 dark:border-slate-600 dark:bg-slate-800">
      {items.map((item, index) => (
        <span
          key={item}
          draggable
          onDragStart={() => setDragged(index)}
          onDragEnd={() => setDragged(null)}
          onDragOver={(event) => dragged !== null && event.preventDefault()}
          onDrop={(event) => {
            if (dragged === null) return;
            event.preventDefault();
            move(dragged, index);
          }}
          className={`inline-flex cursor-grab items-center gap-1 rounded-md bg-slate-100 py-1 pr-1 pl-2 text-sm text-slate-800 dark:bg-slate-700 dark:text-slate-100 ${
            dragged === index ? "opacity-50" : ""
          }`}
        >
          {item}
          <button
            type="button"
            aria-label={`Remove ${item}`}
            title="Remove. Alt and an arrow key moves it."
            onClick={() => onChange(items.toSpliced(index, 1))}
            onKeyDown={(event) => {
              const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
              if (!event.altKey || !step) return;
              event.preventDefault();
              move(index, index + step);
            }}
            className="cursor-pointer rounded p-0.5 text-slate-500 hover:bg-slate-300 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-600 dark:hover:text-white"
          >
            <XMarkIcon className="size-3.5" />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={text}
        placeholder={items.length ? "" : placeholder}
        onChange={(event) => setText(event.target.value)}
        onBlur={add}
        onKeyDown={(event) => {
          if (event.key === "Enter") {
            event.preventDefault();
            add();
          } else if (event.key === "Backspace" && !text && items.length) {
            onChange(items.slice(0, -1));
          }
        }}
        className="min-w-24 grow border-0 bg-transparent px-1.5 py-1 text-sm text-slate-900 focus:ring-0 focus:outline-none dark:text-white"
      />
    </div>
  );
}
