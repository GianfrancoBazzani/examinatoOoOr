// Section 11.6 of STYLE.md. The page header scrolls with the page.
export function PageHeader({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="text-footnote font-semibold uppercase tracking-wide text-ink/60">{eyebrow}</p>
        ) : null}
        <h1 className="text-large-title lg:text-display">{title}</h1>
      </div>
      {children}
    </header>
  );
}
