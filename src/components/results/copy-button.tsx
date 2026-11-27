"use client";

import { CheckIcon, CopyIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";

/** How long the check mark shows after a copy (spec 16.2). */
const CHECK_MS = 2000;

/**
 * The copy button of the review card (spec 16.2, STYLE 13.4): the icon button of the card. A
 * press copies `text` to the clipboard. The page makes the text on the server (spec 16.1); it
 * contains the answer key by design, thus only the review page renders this button.
 */
export function CopyButton({ text }: { text: string }): React.JSX.Element {
  const [copied, setCopied] = useState(false);
  const [message, setMessage] = useState("");
  const timer = useRef<number | null>(null);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    // The cleanup runs when the button unmounts, and also when Next.js hides the page that the
    // student left (it can show it again later). Thus it also resets the button.
    return () => {
      mounted.current = false;
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = null;
      setCopied(false);
      setMessage("");
    };
  }, []);

  async function copy() {
    // An empty status first: the same message a second time is a change, thus a screen reader reads it again.
    setMessage("");
    try {
      // Inside the try: with no secure context `navigator.clipboard` is undefined.
      await navigator.clipboard.writeText(text);
    } catch {
      if (!mounted.current) return;
      // The icon goes back to the copy icon: the check mark of an earlier copy does not show
      // next to "Copy failed".
      if (timer.current !== null) window.clearTimeout(timer.current);
      timer.current = null;
      setCopied(false);
      setMessage("Copy failed");
      return;
    }
    if (!mounted.current) return;
    setCopied(true);
    setMessage("Copied");
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      timer.current = null;
      setCopied(false);
      setMessage("");
    }, CHECK_MS);
  }

  return (
    <>
      <button
        type="button"
        aria-label="Copy the question as Markdown"
        onClick={copy}
        className="pressable hoverable grid size-11 flex-none place-items-center rounded-full text-ink-muted"
      >
        {copied ? <CheckIcon aria-hidden size={20} /> : <CopyIcon aria-hidden size={20} />}
      </button>
      <span role="status" className="sr-only">
        {message}
      </span>
    </>
  );
}
