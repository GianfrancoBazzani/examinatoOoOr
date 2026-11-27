"use client";

import { useSyncExternalStore } from "react";

// A date in the time zone and the format of the device (spec 7.7). The server
// does not know them, thus the server renders an empty <time>, and the
// browser adds the text after the hydration.

const formats = new Map<string, Intl.DateTimeFormat>();

function format(iso: string, withTime: boolean): string {
  const key = withTime ? "date-time" : "date";
  let formatter = formats.get(key);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat(undefined, withTime ? { dateStyle: "medium", timeStyle: "short" } : { dateStyle: "medium" });
    formats.set(key, formatter);
  }
  return formatter.format(new Date(iso));
}

// The time zone of the device does not change while the page is open.
function subscribe(): () => void {
  return () => {};
}

export function LocalDate({ iso, withTime = false }: { iso: string; withTime?: boolean }): React.JSX.Element {
  const text = useSyncExternalStore(
    subscribe,
    () => format(iso, withTime),
    () => "",
  );
  return <time dateTime={iso}>{text}</time>;
}
