import type { Icon } from "@phosphor-icons/react";
import { InfoIcon, WarningCircleIcon, WarningIcon } from "@phosphor-icons/react/ssr";

// STYLE 11.15. Text is ink. Only the icon has the status color.
const TONES: Record<"danger" | "warning" | "info", { box: string; icon: string; Icon: Icon }> = {
  danger: { box: "bg-danger-soft", icon: "text-danger", Icon: WarningCircleIcon },
  warning: { box: "bg-warning-soft", icon: "text-warning", Icon: WarningIcon },
  info: { box: "bg-fill", icon: "text-ink", Icon: InfoIcon },
};

export function Banner({
  tone,
  title,
  children,
  action,
}: {
  tone: "danger" | "warning" | "info";
  title: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  const { box, icon, Icon } = TONES[tone];
  return (
    <div role={tone === "info" ? "status" : "alert"} className={`flex items-start gap-3 rounded-block p-4 ${box}`}>
      <Icon aria-hidden weight="fill" size={24} className={`flex-none ${icon}`} />
      <div className="min-w-0 flex-1">
        <p className="text-headline">{title}</p>
        {children ? <div className="text-subhead">{children}</div> : null}
      </div>
      {action ? <div className="flex-none">{action}</div> : null}
    </div>
  );
}
