import "server-only";

import ReactMarkdown, { type Components } from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import { KATEX_RENDER_SETTINGS, MATH_REMARK_PLUGINS } from "@/lib/exam/math";

// STYLE 13.12, spec 7.9 and 8.5. Renders Markdown on the server as React elements, thus the
// library is not in the JavaScript of the browser. No rehype-raw and no dangerouslySetInnerHTML:
// react-markdown turns each piece of HTML source into a text node (skipHtml is false by default),
// thus HTML shows as text and cannot run a script (spec 19.1).
// Math (design 8.1, STYLE 13.12): remark-math and the plugins of `@/lib/exam/math` read `$…$` and
// `$$…$$`, and rehype-katex renders each formula with KaTeX on the server. The browser gets the
// style sheet and the fonts of KaTeX (root layout), and no JavaScript. A formula with an error
// never throws: its source, or the name of the unknown command, shows in `--danger`.

// Spec 8.5 and 19.1: links and images accept only https addresses.
function isHttps(url: unknown): url is string {
  return typeof url === "string" && url.startsWith("https://");
}

type MdastNode = { type: string; value?: string; children?: MdastNode[] };

// The nodes that hold blocks. An `html` node in one of them is a block of HTML source. In all
// other nodes (a paragraph, a heading, a table cell, ...) it is in a line of text.
const BLOCK_CONTAINERS = new Set(["root", "blockquote", "listItem", "footnoteDefinition"]);

// A block of HTML source becomes a paragraph with the source as text, thus it has the spacing of
// a block. HTML in a line of text stays: react-markdown turns it into a text node in its line.
function remarkHtmlBlockAsParagraph() {
  function walk(node: MdastNode) {
    if (!node.children) return;
    node.children = node.children.map((child) =>
      child.type === "html" && BLOCK_CONTAINERS.has(node.type)
        ? { type: "paragraph", children: [{ type: "text", value: child.value ?? "" }] }
        : child,
    );
    node.children.forEach(walk);
  }
  return walk;
}

type HastNode = {
  type: string;
  tagName?: string;
  value?: string;
  properties?: { className?: unknown };
  children?: HastNode[];
};

// A loose list (blank lines between its items) puts the blocks of each item in <p> elements.
// A tight list has only inline children in an item.
function hasParagraph(item: HastNode | undefined): boolean {
  return (item?.children ?? []).some((child) => child.tagName === "p");
}

function isLooseList(node: HastNode | undefined): boolean {
  return (node?.children ?? []).some(hasParagraph);
}

function textOf(node: HastNode | undefined): string {
  if (!node) return "";
  if (node.type === "text") return node.value ?? "";
  return (node.children ?? []).map(textOf).join("");
}

// True if the only child of the paragraph is a display formula. A `$$…$$` formula alone in its
// paragraph is then a block of the container, as a formula of form 2 (STYLE 13.12).
function isDisplayFormulaOnly(node: HastNode | undefined): boolean {
  const children = node?.children ?? [];
  if (children.length !== 1) return false;
  const [child] = children;
  const className = child.properties?.className;
  return (
    child.type === "element" &&
    child.tagName === "span" &&
    Array.isArray(className) &&
    className.includes("katex-display")
  );
}

function Heading({ children }: { children?: React.ReactNode }) {
  // The question is already the heading of the page (spec 8.5).
  return <p className="font-semibold">{children}</p>;
}

const components: Components = {
  h1: Heading,
  h2: Heading,
  h3: Heading,
  h4: Heading,
  h5: Heading,
  h6: Heading,
  p: ({ node, children }) => (isDisplayFormulaOnly(node) ? <>{children}</> : <p>{children}</p>),
  blockquote: ({ children }) => (
    <blockquote className="space-y-3 border-l-2 border-separator pl-4 text-ink-muted">{children}</blockquote>
  ),
  // A loose list has the space of blocks between its items, thus the blocks of one item stay together.
  ul: ({ node, children, className }) => (
    <ul
      className={[
        className?.includes("contains-task-list") ? "list-none" : "list-disc pl-6",
        isLooseList(node) ? "space-y-3" : "space-y-1",
      ].join(" ")}
    >
      {children}
    </ul>
  ),
  ol: ({ node, children, start }) => (
    <ol start={start} className={`list-decimal pl-6 ${isLooseList(node) ? "space-y-3" : "space-y-1"}`}>
      {children}
    </ol>
  ),
  // The blocks of an item in a loose list (each in a <p>) have the space of blocks between them.
  // Only then: in a tight item the margin would make the line box of a checkbox or an image larger.
  li: ({ node, children }) => <li className={hasParagraph(node) ? "space-y-3" : undefined}>{children}</li>,
  // The checkbox of a task list item (remark-gfm). It shows a state; the student cannot change it.
  input: ({ checked }) => <input type="checkbox" checked={checked} disabled className="mr-2 align-middle" />,
  hr: () => <hr className="border-separator" />,
  // react-markdown 10 does not tell the `code` component if the code is inline. The block is
  // found here: the `pre` component renders its own `<code>` with the text of the block, thus the
  // `code` component below is only for inline code.
  pre: ({ node }) => (
    <pre className="overflow-x-auto rounded-field bg-surface-inset p-4 font-mono text-footnote">
      <code>{textOf(node)}</code>
    </pre>
  ),
  code: ({ children }) => (
    <code className="rounded-badge bg-surface-inset px-1.5 py-0.5 font-mono text-footnote">{children}</code>
  ),
  table: ({ children }) => (
    <div className="overflow-x-auto">
      <table className="border-collapse">{children}</table>
    </div>
  ),
  th: ({ children, style }) => (
    <th style={style} className="border-b border-separator px-3 py-2 text-left font-semibold">
      {children}
    </th>
  ),
  td: ({ children, style }) => (
    <td style={style} className="border-b border-separator px-3 py-2">
      {children}
    </td>
  ),
  // A refused address renders the text of the link with no <a>. Plain text, never a block,
  // because a link is in a <p>.
  a: ({ href, title, children }) =>
    isHttps(href) ? (
      <a href={href} title={title} target="_blank" rel="noopener noreferrer" className="text-accent underline">
        {children}
      </a>
    ) : (
      <>{children}</>
    ),
  // A refused address renders the text alternative as plain text, because an image is in a <p>.
  img: ({ src, alt, title }) =>
    isHttps(src) ? (
      // Exam images come from any https origin and the app stores no image files, thus
      // next/image (which needs known origins) does not fit. A plain <img> is correct here.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt={alt ?? ""}
        title={title}
        loading="lazy"
        referrerPolicy="no-referrer"
        className="max-w-full rounded-block"
      />
    ) : (
      <>{alt}</>
    ),
};

// Stricter than the default of react-markdown, which only removes unsafe protocols.
function urlTransform(url: string): string | undefined {
  return isHttps(url) ? url : undefined;
}

export function Markdown({
  source,
  lang,
  className,
}: {
  source: string;
  lang?: string;
  className?: string;
}): React.JSX.Element {
  return (
    <div lang={lang} className={["space-y-3 break-words", className].filter(Boolean).join(" ")}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm, ...MATH_REMARK_PLUGINS, remarkHtmlBlockAsParagraph]}
        rehypePlugins={[[rehypeKatex, KATEX_RENDER_SETTINGS]]}
        components={components}
        urlTransform={urlTransform}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}

// The paragraph of the source `$…$` gives only its children, thus the formula stays in the line.
const inlineFormulaComponents: Components = {
  a: components.a,
  img: components.img,
  p: ({ children }) => <>{children}</>,
};

/** One inline formula, for a line of plain text. `tex` is the content of the formula, with no `$`. */
export function InlineFormula({ tex }: { tex: string }): React.JSX.Element {
  return (
    <ReactMarkdown
      remarkPlugins={MATH_REMARK_PLUGINS}
      rehypePlugins={[[rehypeKatex, KATEX_RENDER_SETTINGS]]}
      components={inlineFormulaComponents}
      urlTransform={urlTransform}
    >
      {`$${tex}$`}
    </ReactMarkdown>
  );
}
