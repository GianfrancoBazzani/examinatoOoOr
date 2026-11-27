"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { AnswerInput, ApiErrorCode, StateBody } from "@/lib/attempt-api";
import {
  backoffDelayMs,
  isConfirmed,
  REQUEST_TIMEOUT_MS,
  SAVE_DELAY_MS,
  SIGNED_OUT_PROBE_MS,
  TIME_UP_RETRY_MS,
  TOLERANCE_MS,
  unconfirmedAnswers,
  valuesToTake,
  type QuestionValue,
  type SyncEntry,
} from "@/components/runner/sync-rules";

// The save logic of the runner (spec 14.5, 14.6, 14.7, 14.8, 14.11).
//
// State for each question: a local value, a version counter, the confirmed
// version, the version of the request that runs (in flight), a debounce timer,
// and a retry timer.
//
// Invariants:
// I1. At most one save request runs for each question. A change while it runs
//     goes to the server after the request ends (success, failure, or stop).
//     Two requests for one question could reach the server in the opposite
//     order, and the older answer would then stay.
// I2. `confirmed` only takes the version that a successful request carried.
//     Thus a question is confirmed only if a request for it was successful and
//     the question did not change while that request ran. A failed or stopped
//     request leaves it not confirmed.
// I3. A value that is not confirmed is never replaced by a value of the server.
//     A confirmed value is replaced only by a state answer whose request
//     started after the last local change or confirmation of that question.
// I4. Only a local change or I3 changes a value. A response never writes a
//     value: an older answer cannot come back over a newer one.
// I5. Each save request uses `keepalive`, thus a request that runs when the
//     page closes still reaches the server, and I1 does not lose its answer.
// I6. `beforeunload` is armed while a question is not confirmed and the
//     attempt can still save.
// I7. When the time is up, or the attempt is finished or not found, no local
//     change is accepted.

type Timer = ReturnType<typeof setTimeout>;

type Entry = SyncEntry & {
  debounce: Timer | null;
  retry: Timer | null;
  failures: number;
  /** Send again immediately after the request that runs: a flush came during it. */
  flushAfter: boolean;
};

export type SyncStatus = "ok" | "signed_out" | "not_found" | "finished";
/** open: the student answers. time_up: the submit at time zero runs. time_ended: after the deadline plus 10 seconds. */
export type SyncPhase = "open" | "time_up" | "submitted" | "time_ended";

export type SyncSnapshot = {
  answers: Record<string, string[]>;
  flagged: Record<string, boolean>;
  /** The number of questions that the server did not confirm. */
  unsavedCount: number;
  /** A save failed, and an answer is still not saved. */
  saveFailed: boolean;
  status: SyncStatus;
  phase: SyncPhase;
  /** The clock of the server minus the clock of the device, from the last answer of an endpoint. */
  offsetMs: number | null;
  /** The results page after a successful submit. */
  resultsUrl: string | null;
};

type ApiResult =
  | { kind: "ok"; body: unknown }
  | { kind: "code"; code: ApiErrorCode; resultsUrl: string | null }
  | { kind: "failed" };

const CODES: ReadonlySet<string> = new Set<ApiErrorCode>(["signed_out", "not_found", "finished", "invalid"]);

function resultsUrlOf(body: unknown): string | null {
  const url = (body as { resultsUrl?: unknown } | null)?.resultsUrl;
  return typeof url === "string" && url.startsWith("/") && !url.startsWith("//") ? url : null;
}

export type AttemptSyncInit = {
  attemptId: string;
  questionIds: string[];
  initialAnswers: Record<string, string[]>;
  initialFlags: string[];
  deadlineAt: string | null;
};

export class AttemptSyncStore {
  private readonly base: string;
  private readonly deadlineMs: number | null;
  private readonly entries: Record<string, Entry> = {};
  private seq = 0;
  private status: SyncStatus = "ok";
  private phase: SyncPhase = "open";
  private offsetMs: number | null = null;
  private resultsUrl: string | null = null;
  private saveFailed = false;
  private running = false;
  /** True after a navigation started: no warning, no more requests. */
  private released = false;
  private stateInFlight = false;
  private stateFailures = 0;
  private stateRetry: Timer | null = null;
  private probe: Timer | null = null;
  private timeUpRetry: Timer | null = null;
  private timeUpInFlight = false;
  private windowEnd: Timer | null = null;
  private armed = false;
  private snapshot: SyncSnapshot;
  private readonly listeners = new Set<() => void>();

  constructor(init: AttemptSyncInit) {
    this.base = `/api/attempts/${init.attemptId}`;
    this.deadlineMs = init.deadlineAt === null ? null : Date.parse(init.deadlineAt);
    for (const questionId of init.questionIds) {
      const optionIds = Object.hasOwn(init.initialAnswers, questionId) ? init.initialAnswers[questionId] : [];
      this.entries[questionId] = {
        value: { optionIds, flagged: init.initialFlags.includes(questionId) },
        version: 0,
        confirmed: 0,
        inFlight: null,
        touched: 0,
        debounce: null,
        retry: null,
        failures: 0,
        flushAfter: false,
      };
    }
    this.snapshot = this.buildSnapshot();
  }

  // -------------------------------------------------------------------------
  // React

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): SyncSnapshot => this.snapshot;

  /** Starts the listeners and reads the state of the server. Runs in an effect. */
  start = (): void => {
    if (this.running) return;
    this.running = true;
    window.addEventListener("pagehide", this.onPageHide);
    window.addEventListener("online", this.onOnline);
    document.addEventListener("visibilitychange", this.onVisibility);
    void this.fetchState();
    // After a stop (Activity hid the runner): the answers that are not saved go
    // again, the session test continues, and the submit at time zero continues.
    this.sendAll(false);
    if (this.status === "signed_out") this.scheduleProbe();
    if (this.phase === "time_up") this.runTimeUpWindow();
    this.update();
  };

  /** Stops the timers and the listeners, and sends the answers that are not saved. */
  stop = (): void => {
    if (!this.running) return;
    this.flush();
    this.running = false;
    window.removeEventListener("pagehide", this.onPageHide);
    window.removeEventListener("online", this.onOnline);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.clearAllTimers();
    this.update();
  };

  // -------------------------------------------------------------------------
  // Actions of the runner

  setAnswer = (questionId: string, optionIds: string[]): void => {
    this.change(questionId, (value) => ({ ...value, optionIds }));
  };

  setFlag = (questionId: string, flagged: boolean): void => {
    this.change(questionId, (value) => ({ ...value, flagged }));
  };

  /** The student moves to a different question: its answer that is not saved goes immediately. */
  leaveQuestion = (questionId: string): void => {
    const entry = this.entries[questionId];
    if (!entry) return;
    this.clearDebounce(entry);
    // During the backoff of a failure, the retry timer sends it.
    if (entry.retry === null) this.send(questionId, false);
    this.update();
  };

  /** Sends each answer that is not saved immediately, with `keepalive`. */
  flush = (): void => {
    this.sendAll(true);
    this.update();
  };

  /** Submit and finish (spec 14.8). On success the results page opens. */
  submit = async (): Promise<"done" | "failed"> => {
    if (this.released || this.phase !== "open") return "failed";
    if (this.status === "not_found" || this.status === "finished") return "failed";
    for (const entry of Object.values(this.entries)) this.clearDebounce(entry);
    const result = await this.submitRequest();
    if (result.kind === "ok") {
      const url = resultsUrlOf(result.body);
      if (url) {
        this.navigate(url);
        return "done";
      }
    } else if (result.kind === "code" && result.code !== "invalid") {
      // finished: the results page opens. signed_out and not_found: the runner shows the state.
      this.onCode(result.code, result.resultsUrl);
      if (result.code === "finished" && result.resultsUrl) return "done";
    }
    // The answers stay in memory: the save loop sends them again.
    this.sendAll(false);
    this.update();
    return "failed";
  };

  /** The timer got to zero (spec 14.7): lock the answers and submit until the deadline plus 10 seconds. */
  timeUp = (): void => {
    if (this.released || this.phase !== "open" || this.deadlineMs === null || this.offsetMs === null) return;
    if (this.status === "not_found" || this.status === "finished") return;
    this.clearAllTimers();
    const left = this.deadlineMs + TOLERANCE_MS - (Date.now() + this.offsetMs);
    if (left <= 0) {
      // "Time ended" (spec 14.9): the server ignores the answers now. The button submits.
      this.phase = "time_ended";
      this.update();
      return;
    }
    this.phase = "time_up";
    this.runTimeUpWindow();
    this.update();
  };

  /** "Show results" after the deadline plus 10 seconds: the submit request, then the results page. */
  showResults = async (): Promise<boolean> => {
    if (this.released) return true;
    const result = await this.submitRequest();
    if (result.kind === "ok") {
      const url = resultsUrlOf(result.body);
      if (url) {
        this.navigate(url);
        return true;
      }
    } else if (result.kind === "code" && result.code !== "invalid") {
      this.onCode(result.code, result.resultsUrl);
      return result.code === "finished" && result.resultsUrl !== null;
    }
    return false;
  };

  /** A full page load: the warning of `beforeunload` stops first. */
  navigate = (url: string): void => {
    this.released = true;
    this.clearAllTimers();
    this.update();
    window.location.assign(url);
  };

  // -------------------------------------------------------------------------
  // Events of the page

  private onPageHide = (): void => {
    this.flush();
  };

  private onVisibility = (): void => {
    if (document.visibilityState === "hidden") this.flush();
    else void this.fetchState();
  };

  /** The connection is back: the questions that wait for a retry go now. */
  private onOnline = (): void => {
    this.retryWaitingNow();
    if (this.offsetMs === null) void this.fetchState();
  };

  // -------------------------------------------------------------------------
  // Saves

  private canChange(): boolean {
    return !this.released && this.phase === "open" && (this.status === "ok" || this.status === "signed_out");
  }

  private canSave(): boolean {
    return !this.released && this.phase === "open" && this.status === "ok";
  }

  private change(questionId: string, next: (value: QuestionValue) => QuestionValue): void {
    const entry = this.entries[questionId];
    if (!entry || !this.canChange()) return;
    entry.value = next(entry.value);
    entry.version += 1;
    entry.touched = ++this.seq;
    this.clearDebounce(entry);
    if (this.running && this.canSave()) {
      entry.debounce = setTimeout(() => {
        entry.debounce = null;
        // During the backoff of a failure, the retry timer sends the answer.
        if (entry.retry === null) this.send(questionId, false);
        this.update();
      }, SAVE_DELAY_MS);
    }
    this.update();
  }

  /** Sends each question that is not confirmed now. `flush`: also the questions that wait for a retry. */
  private sendAll(flush: boolean): void {
    for (const [questionId, entry] of Object.entries(this.entries)) {
      if (isConfirmed(entry)) continue;
      this.clearDebounce(entry);
      if (flush) this.clearRetry(entry);
      if (entry.retry === null) this.send(questionId, flush);
    }
  }

  private retryWaitingNow(): void {
    for (const [questionId, entry] of Object.entries(this.entries)) {
      if (entry.retry === null) continue;
      this.clearRetry(entry);
      this.send(questionId, false);
    }
    this.update();
  }

  /** One save request for one question (I1). */
  private send(questionId: string, flush: boolean): void {
    const entry = this.entries[questionId];
    if (!this.canSave() || isConfirmed(entry)) return;
    if (entry.inFlight !== null) {
      // I1: the newer value goes when this request ends.
      if (flush) entry.flushAfter = true;
      return;
    }
    this.clearDebounce(entry);
    this.clearRetry(entry);
    entry.flushAfter = false;
    const version = entry.version;
    entry.inFlight = version;
    const body: AnswerInput = {
      questionId,
      optionIds: entry.value.optionIds,
      flagged: entry.value.flagged,
    };
    void this.request(`${this.base}/answers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      keepalive: true,
    }).then((result) => this.onSaveEnd(questionId, version, result));
  }

  private onSaveEnd(questionId: string, version: number, result: ApiResult): void {
    const entry = this.entries[questionId];
    entry.inFlight = null;
    if (result.kind === "ok") {
      // I2: the version of this request, not the current version.
      entry.confirmed = version;
      entry.touched = ++this.seq;
      entry.failures = 0;
      this.sessionBack();
      // The connection works: the questions that wait for a retry go now.
      this.retryWaitingNow();
    } else if (result.kind === "code" && result.code !== "invalid") {
      this.onCode(result.code, result.resultsUrl);
    } else {
      // A failure, a stop after 10 seconds, or `invalid`: try again with the backoff.
      entry.failures += 1;
      this.saveFailed = true;
      if (this.running && this.canSave()) {
        entry.retry = setTimeout(() => {
          entry.retry = null;
          this.send(questionId, false);
          this.update();
        }, backoffDelayMs(entry.failures));
      }
    }
    // After a success, a change that came while the request ran goes now, unless
    // its debounce waits. After a flush it goes now in each case: the page can
    // close. (A failure waits for its retry timer.)
    const followUp = entry.flushAfter || (result.kind === "ok" && entry.debounce === null && entry.retry === null);
    if (!isConfirmed(entry) && followUp) this.send(questionId, false);
    this.update();
  }

  // -------------------------------------------------------------------------
  // State

  /** Reads the state of the server and merges it (spec 14.11). One request at a time. */
  private async fetchState(): Promise<void> {
    if (this.stateInFlight || this.released || this.phase !== "open") return;
    if (this.status === "not_found" || this.status === "finished") return;
    this.stateInFlight = true;
    if (this.stateRetry !== null) clearTimeout(this.stateRetry);
    this.stateRetry = null;
    const requestSeq = ++this.seq;
    const result = await this.request(`${this.base}/state`, { method: "GET" });
    this.stateInFlight = false;
    if (result.kind === "ok") {
      const body = result.body as Partial<StateBody> | null;
      if (body && typeof body.answers === "object" && body.answers !== null && Array.isArray(body.flags)) {
        const take = valuesToTake(this.entries, { answers: body.answers, flags: body.flags }, requestSeq);
        for (const [questionId, value] of Object.entries(take)) this.entries[questionId].value = value;
      }
      this.stateFailures = 0;
      this.sessionBack();
    } else if (result.kind === "code" && result.code !== "invalid") {
      this.onCode(result.code, result.resultsUrl);
    } else if (this.offsetMs === null && this.running) {
      // The timer needs one answer of the server: try again with the backoff.
      this.stateFailures += 1;
      this.stateRetry = setTimeout(() => {
        this.stateRetry = null;
        void this.fetchState();
      }, backoffDelayMs(this.stateFailures));
    }
    this.update();
  }

  // -------------------------------------------------------------------------
  // Submit

  private submitRequest(): Promise<ApiResult> {
    return this.request(`${this.base}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ answers: unconfirmedAnswers(this.entries) }),
      keepalive: true,
    });
  }

  /** The submit at time zero, and the end of its window at the deadline plus 10 seconds. */
  private runTimeUpWindow(): void {
    if (this.deadlineMs === null || this.offsetMs === null) return;
    const left = this.deadlineMs + TOLERANCE_MS - (Date.now() + this.offsetMs);
    this.windowEnd = setTimeout(() => {
      this.windowEnd = null;
      if (this.phase !== "time_up") return;
      if (this.timeUpRetry !== null) clearTimeout(this.timeUpRetry);
      this.timeUpRetry = null;
      this.phase = "time_ended";
      this.update();
    }, Math.max(0, left));
    void this.submitAtTimeUp();
  }

  private async submitAtTimeUp(): Promise<void> {
    // One submit at a time.
    if (this.timeUpInFlight) return;
    this.timeUpInFlight = true;
    // The answers are locked: the versions that this request carries stay the current versions.
    const sent = Object.values(this.entries).map((entry) => [entry, entry.version] as const);
    const result = await this.submitRequest();
    this.timeUpInFlight = false;
    if (result.kind === "ok") {
      for (const [entry, version] of sent) entry.confirmed = Math.max(entry.confirmed, version);
      this.resultsUrl = resultsUrlOf(result.body);
      // A late success after the window still means: submitted.
      if (this.phase === "time_up" || this.phase === "time_ended") this.phase = "submitted";
      if (this.windowEnd !== null) clearTimeout(this.windowEnd);
      this.windowEnd = null;
      this.update();
      return;
    }
    if (result.kind === "code" && (result.code === "finished" || result.code === "not_found")) {
      this.onCode(result.code, result.resultsUrl);
      return;
    }
    // A failure, `signed_out`, or `invalid`: try again until the deadline plus 10 seconds.
    if (result.kind === "code" && result.code === "signed_out") this.onCode("signed_out", null);
    if (this.phase === "time_up" && !this.released) {
      this.timeUpRetry = setTimeout(() => {
        this.timeUpRetry = null;
        if (this.phase === "time_up") void this.submitAtTimeUp();
      }, TIME_UP_RETRY_MS);
    }
    this.update();
  }

  // -------------------------------------------------------------------------
  // Codes, session, and requests

  private onCode(code: Exclude<ApiErrorCode, "invalid">, resultsUrl: string | null): void {
    if (code === "finished") {
      this.status = "finished";
      this.clearAllTimers();
      if (resultsUrl && !this.released) this.navigate(resultsUrl);
    } else if (code === "not_found") {
      this.status = "not_found";
      this.clearAllTimers();
    } else {
      // signed_out: the saves wait. A try each 30 seconds tests the session.
      if (this.status === "ok") {
        this.status = "signed_out";
        for (const entry of Object.values(this.entries)) {
          this.clearDebounce(entry);
          this.clearRetry(entry);
        }
      }
      this.scheduleProbe();
    }
    this.update();
  }

  private scheduleProbe(): void {
    if (!this.running || this.probe !== null || this.phase !== "open") return;
    this.probe = setTimeout(() => {
      this.probe = null;
      if (this.status !== "signed_out") return;
      void this.fetchState().then(() => {
        if (this.status === "signed_out") this.scheduleProbe();
      });
    }, SIGNED_OUT_PROBE_MS);
  }

  /** A request was successful: a signed-out state ends, and all answers that are not confirmed go. */
  private sessionBack(): void {
    if (this.status !== "signed_out") return;
    this.status = "ok";
    if (this.probe !== null) clearTimeout(this.probe);
    this.probe = null;
    this.sendAll(false);
  }

  private async request(path: string, init: RequestInit): Promise<ApiResult> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
    try {
      const response = await fetch(path, { ...init, cache: "no-store", signal: controller.signal });
      const body: unknown = await response.json().catch(() => null);
      this.readClock(body);
      if (response.ok) return { kind: "ok", body };
      const code = (body as { code?: unknown } | null)?.code;
      if (typeof code === "string" && CODES.has(code)) {
        return { kind: "code", code: code as ApiErrorCode, resultsUrl: resultsUrlOf(body) };
      }
      return { kind: "failed" };
    } catch {
      return { kind: "failed" };
    } finally {
      clearTimeout(timer);
    }
  }

  /** The difference between the clock of the server and the clock of the device (spec 14.7). */
  private readClock(body: unknown): void {
    const serverTime = (body as { serverTime?: unknown } | null)?.serverTime;
    if (typeof serverTime !== "string") return;
    const server = Date.parse(serverTime);
    if (!Number.isNaN(server)) this.offsetMs = server - Date.now();
  }

  // -------------------------------------------------------------------------
  // Timers and snapshot

  private clearDebounce(entry: Entry): void {
    if (entry.debounce !== null) clearTimeout(entry.debounce);
    entry.debounce = null;
  }

  private clearRetry(entry: Entry): void {
    if (entry.retry !== null) clearTimeout(entry.retry);
    entry.retry = null;
  }

  private clearAllTimers(): void {
    for (const entry of Object.values(this.entries)) {
      this.clearDebounce(entry);
      this.clearRetry(entry);
    }
    for (const timer of [this.stateRetry, this.probe, this.timeUpRetry, this.windowEnd]) {
      if (timer !== null) clearTimeout(timer);
    }
    this.stateRetry = this.probe = this.timeUpRetry = this.windowEnd = null;
  }

  private onBeforeUnload = (event: BeforeUnloadEvent): void => {
    event.preventDefault();
    // Older browsers show the warning only with a return value.
    event.returnValue = "";
  };

  private buildSnapshot(): SyncSnapshot {
    const answers: Record<string, string[]> = {};
    const flagged: Record<string, boolean> = {};
    let unsavedCount = 0;
    for (const [questionId, entry] of Object.entries(this.entries)) {
      answers[questionId] = entry.value.optionIds;
      flagged[questionId] = entry.value.flagged;
      if (!isConfirmed(entry)) unsavedCount += 1;
    }
    if (unsavedCount === 0) this.saveFailed = false;
    return {
      answers,
      flagged,
      unsavedCount,
      saveFailed: this.saveFailed,
      status: this.status,
      phase: this.phase,
      offsetMs: this.offsetMs,
      resultsUrl: this.resultsUrl,
    };
  }

  /** Builds a new snapshot, arms or disarms `beforeunload` (I6), and tells React. */
  private update(): void {
    this.snapshot = this.buildSnapshot();
    const canStillSave = this.status === "ok" || this.status === "signed_out";
    const arm = this.running && !this.released && canStillSave && this.phase === "open" && this.snapshot.unsavedCount > 0;
    if (arm !== this.armed) {
      if (arm) window.addEventListener("beforeunload", this.onBeforeUnload);
      else window.removeEventListener("beforeunload", this.onBeforeUnload);
      this.armed = arm;
    }
    for (const listener of this.listeners) listener();
  }
}

/** The save logic of one attempt. The store starts in an effect and stops (with a flush) when the runner unmounts. */
export function useAttemptSync(init: AttemptSyncInit): { state: SyncSnapshot; store: AttemptSyncStore } {
  const [store] = useState(() => new AttemptSyncStore(init));
  useEffect(() => {
    store.start();
    return store.stop;
  }, [store]);
  const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
  return { state, store };
}
