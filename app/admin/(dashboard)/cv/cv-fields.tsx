"use client";

import { useState } from "react";
import type { Bullets } from "@/app/cv/data";
import {
  fromBulletList,
  joinDates,
  splitDates,
  toBulletList,
  type Bullet,
  type Show,
} from "@/lib/cv-format";
import ChipInput from "../../ui/chip-input";
import { Button, inputClass, Labelled } from "../../ui/elements";
import SortableList from "../../ui/sortable-list";
import { useCvField } from "./cv-editor";

// Form fields that read and write one value of the CV.

export function TextField({
  path,
  label,
  hint,
  placeholder,
  type,
}: {
  path: string;
  label: string;
  hint?: string;
  placeholder?: string;
  type?: string;
}) {
  const { value, change, error } = useCvField<string | undefined>(path);
  return (
    <Labelled label={label} htmlFor={path} hint={hint} error={error}>
      <input
        id={path}
        type={type}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(event) => change(event.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${path}-error` : undefined}
        className={inputClass(Boolean(error))}
      />
    </Labelled>
  );
}

export function ChipField({ path, label }: { path: string; label: string }) {
  const { value, change } = useCvField<string[] | undefined>(path);
  return (
    <Labelled label={label} htmlFor={path}>
      <ChipInput id={path} items={value ?? []} onChange={change} />
    </Labelled>
  );
}

/** Lines or paragraphs that can be reordered. */
export function LinesField({
  path,
  label,
  noun,
  multiline,
}: {
  path: string;
  label: string;
  noun: string;
  multiline?: boolean;
}) {
  const { value, change } = useCvField<string[]>(path);
  return (
    <div role="group" aria-label={label}>
      <p className="mb-2 text-sm font-medium text-slate-900 dark:text-white">
        {label}
      </p>
      <SortableList
        items={value}
        onChange={change}
        noun={noun}
        add={(append) => (
          <Button small className="mt-2" onClick={() => append("")}>
            Add {noun}
          </Button>
        )}
      >
        {(item, update, index) =>
          multiline ? (
            <GrowingText
              label={`${label} ${index + 1}`}
              value={item}
              onChange={update}
            />
          ) : (
            <input
              aria-label={`${label} ${index + 1}`}
              value={item}
              onChange={(event) => update(event.target.value)}
              className={inputClass()}
            />
          )
        }
      </SortableList>
    </div>
  );
}

function GrowingText({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <textarea
      aria-label={label}
      rows={1}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={`${inputClass()} field-sizing-content min-h-9 resize-none`}
    />
  );
}

export function DatesField({ path }: { path: string }) {
  const { value, change, error } = useCvField<string>(path);
  const [parts, setParts] = useState(() => splitDates(value));
  let shown = parts;
  if (joinDates(parts) !== value) {
    // Changed from outside, for example by restoring an old version.
    shown = splitDates(value);
    setParts(shown);
  }
  const edit = (update: Partial<typeof parts>) => {
    const next = { ...shown, ...update };
    setParts(next);
    change(joinDates(next));
  };
  const field = (
    key: keyof typeof parts,
    label: string,
    placeholder: string,
    problem?: string,
  ) => (
    <Labelled label={label} htmlFor={`${path}-${key}`} error={problem}>
      <input
        id={`${path}-${key}`}
        value={shown[key]}
        placeholder={placeholder}
        onChange={(event) => edit({ [key]: event.target.value })}
        aria-invalid={Boolean(problem)}
        className={inputClass(Boolean(problem))}
      />
    </Labelled>
  );
  return (
    <div className="grid gap-4 sm:col-span-2 sm:grid-cols-3">
      {field("from", "From", "June 2015", error)}
      {field("to", "To", "June 2016 or Present")}
      {field("note", "Note after the dates", "3 months rolling")}
    </div>
  );
}

const SHOW: { value: Show; label: string }[] = [
  { value: "both", label: "Both" },
  { value: "short", label: "Short CV" },
  { value: "long", label: "Long CV" },
];
const ORDER = SHOW.map((option) => option.value);

export function BulletsField({ path }: { path: string }) {
  const { value, change } = useCvField<Bullets | undefined>(path);
  const [local, setLocal] = useState(() => ({
    source: value,
    list: toBulletList(value),
  }));
  let { list } = local;
  if (local.source !== value) {
    list = toBulletList(value);
    setLocal({ source: value, list });
  }
  const edit = (items: Bullet[]) => {
    // In the order the CV prints them, so the list never misleads.
    const next = items.toSorted(
      (a, b) => ORDER.indexOf(a.show) - ORDER.indexOf(b.show),
    );
    const source = fromBulletList(next);
    setLocal({ source, list: next });
    change(source);
  };
  return (
    <div role="group" aria-label="Bullet points">
      <p className="text-sm font-medium text-slate-900 dark:text-white">
        Bullet points
      </p>
      <p className="mb-2 text-xs text-slate-500 dark:text-slate-400">
        “Both” come first on the CV, followed by the ones for the short or long
        version.
      </p>
      <SortableList
        items={list}
        onChange={edit}
        noun="bullet"
        add={(append) => (
          <Button
            small
            className="mt-2"
            onClick={() => append({ text: "", show: "both" })}
          >
            Add bullet
          </Button>
        )}
      >
        {(item, update, index) => (
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start">
            <div className="grow">
              <GrowingText
                label={`Bullet ${index + 1}`}
                value={item.text}
                onChange={(text) => update({ ...item, text })}
              />
            </div>
            <select
              aria-label={`Bullet ${index + 1} shows in`}
              value={item.show}
              onChange={(event) =>
                update({ ...item, show: event.target.value as Show })
              }
              className={`${inputClass()} pr-8 sm:w-32`}
            >
              {SHOW.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </SortableList>
    </div>
  );
}
