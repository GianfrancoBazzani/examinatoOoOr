import { CircleNotchIcon } from "@phosphor-icons/react/ssr";

// STYLE 11.1. No "use client": a Server Component can use `buttonClass` for a link.

export type ButtonVariant = "primary" | "tinted" | "gray" | "plain" | "plainDanger" | "destructive" | "glass";
export type ButtonSize = "lg" | "md" | "sm";

const BASE =
  "pressable inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full disabled:pointer-events-none disabled:opacity-40";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "bg-accent-solid text-on-accent hover:brightness-90",
  tinted: "bg-accent-soft text-accent hover:brightness-95",
  gray: "bg-fill text-ink hover:bg-fill-strong",
  plain: "text-accent hover:bg-fill-subtle",
  // The Plain recipe in the danger color, for example "Sign out". One text color class only.
  plainDanger: "text-danger hover:bg-fill-subtle",
  destructive: "bg-danger-solid text-on-danger hover:brightness-90",
  glass: "glass text-ink",
};

const SIZES: Record<ButtonSize, string> = {
  lg: "h-12 px-6 text-headline",
  md: "h-11 px-5 text-callout font-semibold",
  sm: "h-9 px-4 text-subhead font-semibold",
};

// The size of the spinner (STYLE 10): 20px in a button.
const SPINNER: Record<ButtonSize, number> = { lg: 20, md: 20, sm: 16 };

/** The classes of a button. Also for a link that looks like a button. */
export function buttonClass(variant: ButtonVariant, size: ButtonSize, extra?: string): string {
  return [BASE, VARIANTS[variant], SIZES[size], extra].filter(Boolean).join(" ");
}

// A busy button does nothing. preventDefault also stops the submit of its form,
// for a click and for the Enter key in a field.
function ignoreClick(event: React.MouseEvent<HTMLButtonElement>) {
  event.preventDefault();
}

export function Button({
  variant = "primary",
  size = "lg",
  busy = false,
  type = "button",
  className,
  onClick,
  children,
  ...props
}: React.ComponentProps<"button"> & { variant?: ButtonVariant; size?: ButtonSize; busy?: boolean }) {
  return (
    <button
      {...props}
      type={type}
      aria-busy={busy || undefined}
      onClick={busy ? ignoreClick : onClick}
      className={buttonClass(variant, size, className)}
    >
      {busy ? <CircleNotchIcon aria-hidden size={SPINNER[size]} className="animate-spin" /> : null}
      {children}
    </button>
  );
}
