import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

// Small pieces shared by the admin pages.

export function PageHeader({
  title,
  description,
  back,
  children,
}: {
  title: string;
  description?: ReactNode;
  back?: { href: string; label: string };
  children?: ReactNode;
}) {
  return (
    <div className="mb-6">
      {back && (
        <Link
          href={back.href}
          className="mb-1 inline-block text-sm font-medium text-sky-700 hover:underline dark:text-sky-300"
        >
          ← {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h1>
        {children && (
          <div className="flex flex-wrap items-center gap-2">{children}</div>
        )}
      </div>
      {description && <p className="mt-1 max-w-2xl text-sm">{description}</p>}
    </div>
  );
}

export function Card({
  title,
  action,
  children,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-slate-200 p-5 dark:border-slate-700">
      {title && (
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-semibold text-slate-900 dark:text-white">
            {title}
          </h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

const TONES = {
  green: "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100",
  sky: "bg-sky-100 text-sky-800 dark:bg-sky-900 dark:text-sky-100",
  amber: "bg-amber-100 text-amber-900 dark:bg-amber-900 dark:text-amber-100",
  slate: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
};

export function Badge({
  tone = "slate",
  children,
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-block shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

export function EmptyState({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm dark:border-slate-700">
      {children}
    </div>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="mb-6 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-100">
      {children}
    </div>
  );
}

const BUTTONS = {
  primary: "bg-sky-700 text-white hover:bg-sky-800",
  plain:
    "border border-slate-300 text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800",
  danger: "bg-red-700 text-white hover:bg-red-800",
  quiet:
    "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white",
};
export type Look = keyof typeof BUTTONS;

export const buttonClass = (look: Look = "plain", small = false) =>
  `inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg font-medium whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-50 ${
    small ? "px-2.5 py-1.5 text-xs" : "px-3.5 py-2 text-sm"
  } ${BUTTONS[look]}`;

export function Button({
  look,
  small,
  className = "",
  ...props
}: ComponentProps<"button"> & { look?: Look; small?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={`${buttonClass(look, small)} ${className}`}
    />
  );
}

export function LinkButton({
  look,
  small,
  ...props
}: ComponentProps<typeof Link> & { look?: Look; small?: boolean }) {
  return <Link {...props} className={buttonClass(look, small)} />;
}

export const inputClass = (invalid = false) =>
  `block w-full rounded-lg border bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-sky-500 focus:outline-none dark:bg-slate-800 dark:text-white ${
    invalid
      ? "border-red-600 dark:border-red-400"
      : "border-slate-300 dark:border-slate-600"
  }`;

/** A label, its input and what is wrong with it. */
export function Labelled({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="min-w-0">
      <label
        htmlFor={htmlFor}
        className="mb-1 block text-sm font-medium text-slate-900 dark:text-white"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p
          id={`${htmlFor}-error`}
          className="mt-1 text-sm text-red-700 dark:text-red-400"
        >
          {error}
        </p>
      ) : (
        hint && (
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
