"use client";

import { useLayoutEffect } from "react";
import { applyChoice, readStoredChoice } from "@/lib/theme";

// Applies the stored choice again before the paint. The theme script sets only data-theme: this effect also sets
// the theme-color meta tags to the stored choice. When localStorage throws, the theme script sets nothing, and
// this effect then applies the theme of the device. In development, React can also reset the attributes of
// <html> (for example on the remount of Strict Mode); this effect then sets data-theme again.
export function ThemeSync(): null {
  useLayoutEffect(() => applyChoice(readStoredChoice()), []);
  return null;
}
