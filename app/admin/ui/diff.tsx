import { diffLines } from "diff";

const CONTEXT = 3;

/** Two texts compared line by line. Long unchanged parts are left out. */
export default function Diff({ from, to }: { from: string; to: string }) {
  const parts = diffLines(from, to);
  if (parts.every((part) => !part.added && !part.removed)) {
    return <p className="text-sm">These are the same.</p>;
  }
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 font-mono text-xs leading-5 dark:border-slate-700">
      {parts.map((part, index) => {
        let lines = part.value.replace(/\n$/, "").split("\n");
        if (!part.added && !part.removed && lines.length > CONTEXT * 2 + 1) {
          const hidden = lines.length - CONTEXT * 2;
          lines = [
            ...(index ? lines.slice(0, CONTEXT) : []),
            `… ${index && index < parts.length - 1 ? hidden : hidden + CONTEXT} unchanged lines …`,
            ...(index < parts.length - 1 ? lines.slice(-CONTEXT) : []),
          ];
        }
        const [sign, label, colour] = part.added
          ? [
              "+",
              "Added",
              "bg-green-50 text-green-900 dark:bg-green-950 dark:text-green-100",
            ]
          : part.removed
            ? [
                "−",
                "Removed",
                "bg-red-50 text-red-900 dark:bg-red-950 dark:text-red-100",
              ]
            : [" ", "", ""];
        return (
          <div key={index} className={colour}>
            {label && <span className="sr-only">{label}:</span>}
            {lines.map((line, i) => (
              <div key={i} className="flex px-3 whitespace-pre-wrap">
                <span aria-hidden className="w-4 shrink-0 select-none">
                  {sign}
                </span>
                <span className="min-w-0 break-words">{line || " "}</span>
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}
