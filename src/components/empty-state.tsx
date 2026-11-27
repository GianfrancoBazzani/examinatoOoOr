// Section 13.10 of STYLE.md. The icon is 28px. On a page with a halo, put the empty state in a card.
export function EmptyState({
  icon,
  title,
  text,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 py-8 text-center">
      <div aria-hidden className="text-ink-muted">
        {icon}
      </div>
      <h2 className="text-title-3">{title}</h2>
      <p className="text-ink-muted">{text}</p>
      {children ? <div className="mt-2">{children}</div> : null}
    </div>
  );
}
