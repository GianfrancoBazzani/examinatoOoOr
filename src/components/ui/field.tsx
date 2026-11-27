import { WarningCircleIcon } from "@phosphor-icons/react/ssr";
import { useId } from "react";

// STYLE 11.9. The help text and the error are not in the <label>. They are
// connected with aria-describedby. `className` goes on the wrapper, not on the input.
export function Field({
  label,
  help,
  error,
  className,
  "aria-describedby": describedBy,
  ...props
}: React.ComponentProps<"input"> & { label: string; help?: string; error?: string }) {
  const id = useId();
  const helpId = `${id}-help`;
  const errorId = `${id}-error`;
  const describedByIds =
    [describedBy, help ? helpId : null, error ? errorId : null].filter(Boolean).join(" ") || undefined;

  return (
    <div className={["grid gap-1.5", className].filter(Boolean).join(" ")}>
      <label htmlFor={id} className="text-subhead font-medium">
        {label}
      </label>
      <input
        {...props}
        id={id}
        aria-describedby={describedByIds}
        aria-invalid={error ? true : undefined}
        className={`h-12 min-w-0 rounded-field border bg-surface-inset px-4 text-body placeholder:text-ink-muted focus-visible:border-accent ${error ? "border-danger" : "border-border"}`}
      />
      {help ? (
        <p id={helpId} className="text-footnote text-ink-muted">
          {help}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="flex items-start gap-1 text-footnote text-danger">
          <WarningCircleIcon aria-hidden weight="fill" size={16} className="mt-px flex-none" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
