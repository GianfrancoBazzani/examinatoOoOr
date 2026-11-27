"use client";

import { useLayoutEffect } from "react";
import { applyChoice, readStoredChoice } from "@/lib/theme";

// In development, React resets the attributes of <html> on the remount of Strict Mode and removes data-theme.
// This effect sets it again before the paint. It also sets the theme-color meta tags to the stored choice.
export function ThemeSync(): null {
  useLayoutEffect(() => applyChoice(readStoredChoice()), []);
  return null;
}
