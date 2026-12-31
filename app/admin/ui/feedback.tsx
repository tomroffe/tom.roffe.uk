"use client";

import {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { XMarkIcon } from "@heroicons/react/24/outline";
import { Button } from "./elements";

/** A dialog. The browser keeps the focus inside and closes it on Escape. */
export function Modal({
  title,
  onClose,
  wide,
  children,
}: {
  title: string;
  onClose: () => void;
  wide?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // Not useEffect: closing before the dialog is removed is what makes the
  // browser give the focus back to the button that opened it.
  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={(event) => {
        // A file picker inside the dialog sends this event too.
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        onClose();
      }}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={`m-auto w-[calc(100%-2rem)] rounded-xl bg-white p-0 text-slate-700 shadow-2xl backdrop:bg-slate-950/60 dark:bg-slate-900 dark:text-slate-300 ${
        wide ? "max-w-4xl" : "max-w-lg"
      }`}
    >
      <div className="p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            {title}
          </h2>
          <Button look="quiet" small aria-label="Close" onClick={onClose}>
            <XMarkIcon className="size-5" />
          </Button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

type Question = { title: string; body: ReactNode; action: string };
type Toast = { id: number; text: string; bad: boolean };
type Feedback = {
  toast: (text: string, bad?: boolean) => void;
  confirm: (question: Question) => Promise<boolean>;
};

const FeedbackContext = createContext<Feedback | null>(null);

export function useFeedback(): Feedback {
  return useContext(FeedbackContext)!;
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [asking, setAsking] = useState<
    (Question & { answer: (yes: boolean) => void }) | null
  >(null);
  const nextId = useRef(0);

  const toast = useCallback((text: string, bad = false) => {
    const id = nextId.current++;
    setToasts((list) => [...list, { id, text, bad }]);
    setTimeout(
      () => setToasts((list) => list.filter((item) => item.id !== id)),
      bad ? 10_000 : 5000,
    );
  }, []);
  const confirm = useCallback(
    (question: Question) =>
      new Promise<boolean>((resolve) => {
        setAsking({
          ...question,
          answer: (yes) => {
            setAsking(null);
            resolve(yes);
          },
        });
      }),
    [],
  );
  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);

  return (
    <FeedbackContext value={value}>
      {children}
      {asking && (
        <Modal title={asking.title} onClose={() => asking.answer(false)}>
          <div className="text-sm">{asking.body}</div>
          <div className="mt-6 flex justify-end gap-2">
            <Button onClick={() => asking.answer(false)}>Cancel</Button>
            <Button look="danger" onClick={() => asking.answer(true)}>
              {asking.action}
            </Button>
          </div>
        </Modal>
      )}
      <div
        role="status"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col items-center gap-2"
      >
        {toasts.map((item) => (
          <p
            key={item.id}
            className={`rounded-lg px-4 py-2.5 text-sm font-medium text-white shadow-lg ${
              item.bad
                ? "bg-red-700"
                : "bg-slate-900 dark:bg-slate-100 dark:text-slate-900"
            }`}
          >
            {item.text}
          </p>
        ))}
      </div>
    </FeedbackContext>
  );
}
