"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Education, Engagement, Job } from "@/app/cv/data";
import { joinDates } from "@/lib/cv-format";
import { slugify } from "@/lib/post-schema";
import {
  Badge,
  Button,
  EmptyState,
  inputClass,
  Labelled,
} from "../../ui/elements";
import { Modal, useFeedback } from "../../ui/feedback";
import SortableList from "../../ui/sortable-list";
import { useCvField, useHasIssue } from "./cv-editor";
import { BulletsField, ChipField, DatesField, TextField } from "./cv-fields";

// Lists of things with several fields each.

/** "job-kpmg", or "job-kpmg-2" if that is taken. */
function newId(prefix: string, name: string, taken: { id: string }[]): string {
  const base = `${prefix}-${slugify(name) || "new"}`;
  let id = base;
  for (let n = 2; taken.some((item) => item.id === id); n++)
    id = `${base}-${n}`;
  return id;
}

export function CoursesField() {
  const path = "education.training";
  const { value, change } = useCvField<Education["training"]>(path);
  return (
    <SortableList
      items={value}
      onChange={change}
      noun="course"
      name={(course) => course.name || "course"}
      className="flex flex-col gap-3"
      add={(append) => (
        <Button small className="mt-3" onClick={() => append({ name: "" })}>
          Add course
        </Button>
      )}
    >
      {(_course, _update, index) => (
        <div className="grid gap-3 sm:grid-cols-2">
          <TextField path={`${path}.${index}.name`} label="Course" />
          <TextField path={`${path}.${index}.note`} label="Note" />
        </div>
      )}
    </SortableList>
  );
}

export function SkillGroupsField({
  path,
  nameKey,
}: {
  path: string;
  nameKey: "label" | "title";
}) {
  const { value, change } =
    useCvField<{ label?: string; title?: string; items?: string[] }[]>(path);
  return (
    <SortableList
      items={value}
      onChange={change}
      noun="group"
      name={(group) => group[nameKey] || "group"}
      className="flex flex-col gap-3"
      add={(append) => (
        <Button
          small
          className="mt-3"
          onClick={() => append({ [nameKey]: "", items: [] })}
        >
          Add group
        </Button>
      )}
    >
      {(_group, _update, index) => (
        <div className="grid gap-3 sm:grid-cols-[12rem_minmax(0,1fr)]">
          <TextField path={`${path}.${index}.${nameKey}`} label="Group" />
          <ChipField path={`${path}.${index}.items`} label="Items" />
        </div>
      )}
    </SortableList>
  );
}

function RoleCard({ job, index }: { job: Job; index: number }) {
  const wrong = useHasIssue(`jobs.${index}`);
  const engagements = job.engagements?.length ?? 0;
  return (
    <Link
      href={`/admin/cv/experience/${encodeURIComponent(job.id)}`}
      className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-slate-200 px-4 py-3 hover:border-sky-600 dark:border-slate-700"
    >
      <span className="min-w-0 grow basis-56">
        <span className="block font-medium text-slate-900 dark:text-white">
          {job.company || "Untitled"}
        </span>
        {job.role && <span className="block text-sm">{job.role}</span>}
      </span>
      {wrong && <Badge tone="amber">Needs attention</Badge>}
      {engagements > 0 && (
        <Badge>
          {engagements} {engagements === 1 ? "engagement" : "engagements"}
        </Badge>
      )}
      <span className="text-sm text-slate-500 dark:text-slate-400">
        {job.dates}
      </span>
    </Link>
  );
}

export function RolesField() {
  const { value, change } = useCvField<Job[]>("jobs");
  const { confirm } = useFeedback();
  const [adding, setAdding] = useState(false);
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          Drag to change the order. Open a role to edit it.
        </p>
        <Button onClick={() => setAdding(true)}>Add role</Button>
      </div>
      {!value.length && <EmptyState>No roles yet.</EmptyState>}
      <SortableList
        items={value}
        onChange={change}
        noun="role"
        name={(job) => job.company || "role"}
        onRemove={(job) =>
          confirm({
            title: `Delete ${job.company || "this role"}?`,
            body: "It is removed from the draft, with its bullet points and engagements. The public CV changes when you publish.",
            action: "Delete role",
          })
        }
      >
        {(job, _update, index) => <RoleCard job={job} index={index} />}
      </SortableList>
      {adding && (
        <AddRole
          jobs={value}
          onClose={() => setAdding(false)}
          // The newest role goes first.
          onAdd={(job) => change([job, ...value])}
        />
      )}
    </>
  );
}

function AddRole({
  jobs,
  onAdd,
  onClose,
}: {
  jobs: Job[];
  onAdd: (job: Job) => void;
  onClose: () => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState({ company: "", role: "", from: "", to: "" });
  const [checked, setChecked] = useState(false);
  const errors = {
    company: form.company.trim() ? undefined : "Add the company",
    from: form.from.trim() ? undefined : "Add when it started",
  };
  const field = (
    key: keyof typeof form,
    label: string,
    placeholder?: string,
    problem?: string,
  ) => (
    <Labelled
      label={label}
      htmlFor={`new-${key}`}
      error={checked ? problem : undefined}
    >
      <input
        id={`new-${key}`}
        value={form[key]}
        placeholder={placeholder}
        onChange={(event) => setForm({ ...form, [key]: event.target.value })}
        className={inputClass(checked && Boolean(problem))}
      />
    </Labelled>
  );
  return (
    <Modal title="Add a role" onClose={onClose}>
      <form
        noValidate
        className="grid gap-4 sm:grid-cols-2"
        onSubmit={(event) => {
          event.preventDefault();
          setChecked(true);
          if (errors.company || errors.from) return;
          const id = newId("job", form.company, jobs);
          onAdd({
            id,
            company: form.company.trim(),
            role: form.role.trim() || undefined,
            dates: joinDates({
              from: form.from.trim(),
              to: form.to.trim(),
              note: "",
            }),
            bullets: {},
          });
          onClose();
          router.push(`/admin/cv/experience/${id}`);
        }}
      >
        {field("company", "Company", undefined, errors.company)}
        {field("role", "Role")}
        {field("from", "From", "June 2015", errors.from)}
        {field("to", "To", "June 2016 or Present")}
        <div className="flex justify-end gap-2 sm:col-span-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" look="primary">
            Add role
          </Button>
        </div>
      </form>
    </Modal>
  );
}

export function RoleEditor({ id }: { id: string }) {
  const { value: jobs } = useCvField<Job[]>("jobs");
  const index = jobs.findIndex((job) => job.id === id);
  const back = (
    <Link
      href="/admin/cv/experience"
      className="text-sm font-medium text-sky-700 hover:underline dark:text-sky-300"
    >
      ← All roles
    </Link>
  );
  if (index < 0) {
    return (
      <>
        {back}
        <div className="mt-4">
          <EmptyState>This role is not in the current draft.</EmptyState>
        </div>
      </>
    );
  }
  const path = `jobs.${index}`;
  return (
    <div className="flex flex-col gap-6">
      <div>
        {back}
        <h2 className="mt-1 text-xl font-semibold text-slate-900 dark:text-white">
          {jobs[index].company || "Untitled role"}
        </h2>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField path={`${path}.company`} label="Company" />
        <TextField
          path={`${path}.role`}
          label="Role"
          hint="Can be left empty if each engagement has its own."
        />
        <DatesField path={`${path}.dates`} />
        <FootnoteField path={`${path}.footnoteMark`} />
      </div>
      <BulletsField path={`${path}.bullets`} />
      <EngagementsField path={`${path}.engagements`} />
    </div>
  );
}

function FootnoteField({ path }: { path: string }) {
  const { value, change } = useCvField<boolean | undefined>(path);
  return (
    <label className="flex items-center gap-2 text-sm sm:col-span-2">
      <input
        type="checkbox"
        checked={Boolean(value)}
        onChange={(event) => change(event.target.checked || undefined)}
        className="rounded"
      />
      Held during university studies (adds * to the company)
    </label>
  );
}

function EngagementsField({ path }: { path: string }) {
  const { value, change } = useCvField<Engagement[] | undefined>(path);
  const { confirm } = useFeedback();
  const [opened, setOpened] = useState<string | null>(null);
  const list = value ?? NONE;
  return (
    <div>
      <h3 className="mb-1 font-semibold text-slate-900 dark:text-white">
        Client engagements
      </h3>
      <p className="mb-3 text-sm">
        For work done for several clients through this company.
      </p>
      <SortableList
        items={list}
        onChange={(items) => change(items.length ? items : undefined)}
        noun="engagement"
        name={(engagement) => engagement.client || "engagement"}
        onRemove={(engagement) =>
          confirm({
            title: `Delete ${engagement.client || "this engagement"}?`,
            body: "It is removed from the draft. The public CV changes when you publish.",
            action: "Delete engagement",
          })
        }
        add={(append) => (
          <Button
            small
            className="mt-3"
            onClick={() => {
              const id = newId("eng", crypto.randomUUID().slice(0, 8), list);
              append({ id, client: "", role: "", dates: "", bullets: {} });
              setOpened(id);
            }}
          >
            Add engagement
          </Button>
        )}
      >
        {(engagement, _update, index) => (
          <EngagementFields
            path={`${path}.${index}`}
            engagement={engagement}
            startOpen={engagement.id === opened}
          />
        )}
      </SortableList>
    </div>
  );
}
const NONE: Engagement[] = [];

function EngagementFields({
  path,
  engagement,
  startOpen,
}: {
  path: string;
  engagement: Engagement;
  startOpen: boolean;
}) {
  const wrong = useHasIssue(path);
  const [open, setOpen] = useState(startOpen);
  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-700">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="flex w-full cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 text-left"
      >
        <span className="min-w-0 grow basis-56">
          <span className="block font-medium text-slate-900 dark:text-white">
            {engagement.client || "New engagement"}
          </span>
          <span className="block text-sm">{engagement.role}</span>
        </span>
        {wrong && <Badge tone="amber">Needs attention</Badge>}
        <span className="text-sm text-slate-500 dark:text-slate-400">
          {engagement.dates}
        </span>
        <span aria-hidden>{open ? "▴" : "▾"}</span>
      </button>
      {open && (
        <div className="flex flex-col gap-5 border-t border-slate-200 p-4 dark:border-slate-700">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField path={`${path}.client`} label="Client" />
            <TextField path={`${path}.role`} label="Role" />
            <DatesField path={`${path}.dates`} />
          </div>
          <BulletsField path={`${path}.bullets`} />
        </div>
      )}
    </div>
  );
}
