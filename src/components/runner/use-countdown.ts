"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

// The remaining time of an attempt (spec 14.7): the deadline of the server
// minus (the clock of the device plus the difference to the clock of the
// server). The clock is read only in an effect, in a timer, and in an event:
// each tick computes the value again, thus the display does not drift. A tick
// runs at each change of the shown second and when the page shows again.

class Countdown {
  private deadlineMs: number | null = null;
  private offsetMs: number | null = null;
  private value: number | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private readonly listeners = new Set<() => void>();

  get = (): number | null => this.value;

  configure(deadlineMs: number | null, offsetMs: number | null): void {
    this.deadlineMs = deadlineMs;
    this.offsetMs = offsetMs;
    this.tick();
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    if (this.listeners.size === 1) document.addEventListener("visibilitychange", this.onVisibility);
    this.tick();
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size > 0) return;
      document.removeEventListener("visibilitychange", this.onVisibility);
      this.clear();
    };
  };

  private onVisibility = (): void => {
    if (document.visibilityState === "visible") this.tick();
  };

  private clear(): void {
    if (this.timer !== null) clearTimeout(this.timer);
    this.timer = null;
  }

  private tick = (): void => {
    this.clear();
    let next: number | null = null;
    let msLeft = 0;
    if (this.deadlineMs !== null && this.offsetMs !== null && !Number.isNaN(this.deadlineMs)) {
      msLeft = this.deadlineMs - (Date.now() + this.offsetMs);
      next = Math.max(0, Math.ceil(msLeft / 1000));
      // A new difference can move the clock back by a part of a second. The
      // shown time does not go up by one second for that.
      if (this.value !== null && next === this.value + 1) next = this.value;
    }
    if (next !== this.value) {
      this.value = next;
      for (const listener of this.listeners) listener();
    }
    if (next !== null && next > 0 && this.listeners.size > 0) {
      // The next change of the shown second, and a small margin.
      const wait = Math.max(0, msLeft - (next - 1) * 1000) + 20;
      this.timer = setTimeout(this.tick, Math.min(wait, 1020));
    }
  };
}

const nothing = (): null => null;

/**
 * The whole seconds that are left, or null: no deadline, or no answer of the
 * server yet. Zero means that the time is up.
 */
export function useCountdown(deadlineAt: string | null, offsetMs: number | null): number | null {
  const [countdown] = useState(() => new Countdown());
  useEffect(() => {
    countdown.configure(deadlineAt === null ? null : Date.parse(deadlineAt), offsetMs);
  }, [countdown, deadlineAt, offsetMs]);
  return useSyncExternalStore(countdown.subscribe, countdown.get, nothing);
}
