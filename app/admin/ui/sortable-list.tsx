"use client";

import { useId, useState, type ReactNode } from "react";
import { Accessibility } from "@dnd-kit/dom";
import { DragDropProvider } from "@dnd-kit/react";
import { isSortable, useSortable } from "@dnd-kit/react/sortable";
import { TrashIcon } from "@heroicons/react/24/outline";
import { Button } from "./elements";

/** Gives each entry a stable key, although the stored data has none. */
function useKeys<T>(items: T[]) {
  const prefix = useId();
  const [state, setState] = useState(() => ({
    items,
    keys: items.map((_, i) => `${prefix}${i}`),
    next: items.length,
  }));
  let current = state;
  if (state.items !== items) {
    // Changed from outside, for example by restoring an old version.
    let { next } = state;
    const keys = items.map((item, i) =>
      item === state.items[i] ? state.keys[i] : `${prefix}${next++}`,
    );
    current = { items, keys, next };
    setState(current);
  }
  return {
    keys: current.keys,
    newKey: `${prefix}${current.next}`,
    remember: (nextItems: T[], keys: string[]) =>
      setState({ items: nextItems, keys, next: current.next + 1 }),
  };
}

type Moving = {
  operation: { source: Parameters<typeof isSortable>[0] };
  canceled?: boolean;
};

type SortableProps<T> = {
  items: T[];
  onChange: (items: T[]) => void;
  /** What one entry is called, such as "bullet". */
  noun: string;
  name?: (item: T, index: number) => string;
  className?: string;
  children: (item: T, update: (item: T) => void, index: number) => ReactNode;
  /** Leave out to hide the delete buttons. */
  onRemove?: (item: T) => boolean | Promise<boolean>;
  add?: (append: (item: T) => void) => ReactNode;
};

/** A list that can be reordered with a mouse, a finger or the keyboard. */
export default function SortableList<T>({
  items,
  onChange,
  noun,
  name = (_, index) => `${noun} ${index + 1}`,
  className = "flex flex-col gap-2",
  children,
  onRemove = () => true,
  add,
}: SortableProps<T>) {
  const { keys, newKey, remember } = useKeys(items);
  const commit = (nextItems: T[], nextKeys: string[]) => {
    remember(nextItems, nextKeys);
    onChange(nextItems);
  };
  const move = <V,>(list: V[], from: number, to: number) => {
    const copy = [...list];
    copy.splice(to, 0, ...copy.splice(from, 1));
    return copy;
  };
  const nameOf = (key: unknown) => {
    const index = keys.indexOf(String(key));
    return index < 0 ? noun : name(items[index], index);
  };

  return (
    <DragDropProvider
      plugins={(defaults) => [
        ...defaults.filter((plugin) => plugin !== Accessibility),
        Accessibility.configure({
          announcements: {
            dragstart: ({ operation: { source } }: Moving) =>
              `Picked up ${nameOf(source?.id)}. Use the arrow keys to move it.`,
            dragover: ({ operation: { source } }: Moving) =>
              isSortable(source)
                ? `Position ${source.index + 1} of ${items.length}.`
                : undefined,
            dragend: ({ operation: { source }, canceled }: Moving) =>
              canceled || !isSortable(source)
                ? "Move cancelled."
                : `Dropped at position ${source.index + 1} of ${items.length}.`,
          },
        }),
      ]}
      onDragEnd={({ canceled, operation: { source } }) => {
        if (canceled || !isSortable(source)) return;
        const { initialIndex, index } = source;
        if (initialIndex === index) return;
        commit(
          move(items, initialIndex, index),
          move(keys, initialIndex, index),
        );
      }}
    >
      <ul className={className}>
        {items.map((item, index) => (
          <Entry
            key={keys[index]}
            id={keys[index]}
            index={index}
            label={name(item, index)}
            onRemove={async () => {
              if (!(await onRemove(item))) return;
              commit(items.toSpliced(index, 1), keys.toSpliced(index, 1));
            }}
          >
            {children(
              item,
              (next) => commit(items.with(index, next), keys),
              index,
            )}
          </Entry>
        ))}
      </ul>
      {add?.((item) => commit([...items, item], [...keys, newKey]))}
    </DragDropProvider>
  );
}

function Entry({
  id,
  index,
  label,
  onRemove,
  children,
}: {
  id: string;
  index: number;
  label: string;
  onRemove: () => void;
  children: ReactNode;
}) {
  const { ref, handleRef, isDragging } = useSortable({ id, index });
  return (
    <li
      ref={ref}
      className={`flex items-start gap-1 rounded-lg bg-white dark:bg-slate-900 ${
        isDragging ? "opacity-80 shadow-xl" : ""
      }`}
    >
      <button
        ref={handleRef}
        type="button"
        aria-label={`Move ${label}`}
        title="Drag to reorder, or press Space and use the arrow keys"
        className="mt-0.5 shrink-0 cursor-grab touch-none rounded p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-white"
      >
        <svg viewBox="0 0 10 16" className="h-4 w-2.5 fill-current" aria-hidden>
          {[2, 8].flatMap((x) =>
            [2, 8, 14].map((y) => (
              <circle key={`${x}${y}`} cx={x} cy={y} r="1.5" />
            )),
          )}
        </svg>
      </button>
      <div className="min-w-0 grow">{children}</div>
      <Button
        look="quiet"
        small
        aria-label={`Delete ${label}`}
        title="Delete"
        onClick={onRemove}
        className="mt-0.5"
      >
        <TrashIcon className="size-4" />
      </Button>
    </li>
  );
}
