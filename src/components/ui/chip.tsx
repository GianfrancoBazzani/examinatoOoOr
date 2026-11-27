// STYLE 11.2. A chip shows a status. It is not a button. An icon in a chip is
// 16px in the `fill` weight. No "use client": a Server Component can use it.

const TONES: Record<"neutral" | "accent" | "success" | "danger" | "warning", string> = {
  neutral: "bg-fill text-ink",
  accent: "bg-accent-soft text-accent",
  success: "bg-success-soft text-success",
  danger: "bg-danger-soft text-danger",
  warning: "bg-warning-soft text-warning",
};

export function Chip({
  tone,
  icon,
  children,
}: {
  tone: "neutral" | "accent" | "success" | "danger" | "warning";
  icon?: React.ReactNode;
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <span
      className={`inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full px-3 text-footnote font-semibold ${TONES[tone]}`}
    >
      {icon}
      {children}
    </span>
  );
}
