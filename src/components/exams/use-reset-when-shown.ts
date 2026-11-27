"use client";

import { useEffect, useRef } from "react";

/**
 * Calls `reset` when the page hides and when the browser shows it again from
 * its back-forward cache. Next.js keeps the state of a hidden page (React
 * Activity runs the cleanup of each effect when it hides the page), thus a
 * button that stayed busy for a navigation is usable again after Back.
 */
export function useResetWhenShown(reset: () => void): void {
  const latest = useRef(reset);
  useEffect(() => {
    latest.current = reset;
  });
  useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) latest.current();
    }
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("pageshow", onPageShow);
      latest.current();
    };
  }, []);
}
