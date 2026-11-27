// Section 11.6 of STYLE.md. The page header scrolls with the page.
export function PageHeader({
  title,
  eyebrow,
  lang,
  eyebrowLang,
  children,
}: {
  title: string;
  eyebrow?: string;
  /** The language of the title, for example the language of an exam. */
  lang?: string;
  /** The language of the eyebrow, for example when the eyebrow is the title of an exam. */
  eyebrowLang?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="flex items-end justify-between gap-3">
      <div className="min-w-0">
        {eyebrow ? (
          <p lang={eyebrowLang} className="text-footnote font-semibold uppercase tracking-wide text-ink/60">{eyebrow}</p>
        ) : null}
        <h1 lang={lang} className="break-words text-large-title lg:text-display">{title}</h1>
      </div>
      {children}
    </header>
  );
}
