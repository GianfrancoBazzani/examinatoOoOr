"use client";

import { CaretRightIcon, CheckCircleIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { authClient } from "@/lib/auth/client";

const INCORRECT = "The current password is incorrect.";
const CHANGED = "Your password is changed.";
const FAILED = "The password was not changed. Try again.";
const NO_CONNECTION = "The app cannot reach the server. Check your connection and try again.";

// The code of Better Auth 1.7 (status 400) for an incorrect current password.
const INCORRECT_CODE = "INVALID_PASSWORD";

// The Security list with its one row "Change password" (spec 18). A successful
// change ends all other sessions: Better Auth deletes all sessions and makes
// a new session for this device.
export function ChangePasswordRow() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);

  function openSheet() {
    setError(null);
    setChanged(false);
    setOpen(true);
  }

  function closeSheet() {
    if (!busy) setOpen(false);
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const { error } = await authClient.changePassword({
        currentPassword: String(form.get("currentPassword") ?? ""),
        newPassword: String(form.get("newPassword") ?? ""),
        revokeOtherSessions: true,
      });
      if (!error) {
        setOpen(false);
        setChanged(true);
        router.refresh();
      } else if (error.code === INCORRECT_CODE) {
        setError(INCORRECT);
      } else {
        // The length of the new password: the message of the server.
        setError(error.message || FAILED);
      }
    } catch {
      setError(NO_CONNECTION);
    }
    setBusy(false);
  }

  return (
    <>
      <ul role="list" className="overflow-hidden rounded-card bg-surface">
        <li>
          <button
            type="button"
            onClick={openSheet}
            className="pressable hoverable flex min-h-13 w-full items-center gap-3 px-4 text-left -outline-offset-2"
          >
            <span className="flex min-w-0 flex-1 items-center justify-between gap-3 py-3.5">
              <span className="truncate">Change password</span>
              <CaretRightIcon aria-hidden weight="bold" size={13} className="flex-none text-ink-faint" />
            </span>
          </button>
        </li>
      </ul>
      {/* The live region exists before its text, thus a screen reader reads the text. */}
      <p role="status" className="px-4 text-subhead">
        {changed ? (
          <span className="flex items-center gap-2 pt-3">
            <CheckCircleIcon aria-hidden weight="fill" size={20} className="flex-none text-success" />
            {CHANGED}
          </span>
        ) : null}
      </p>
      <Sheet open={open} onClose={closeSheet} dismissible={!busy} title="Change password">
        <form onSubmit={onSubmit} className="grid gap-4">
          {error ? <Banner tone="danger" title={error} /> : null}
          <Field
            label="Current password"
            name="currentPassword"
            type="password"
            autoComplete="current-password"
            required
          />
          <Field
            label="New password"
            help="8 to 128 characters."
            name="newPassword"
            type="password"
            autoComplete="new-password"
            required
          />
          <Button type="submit" busy={busy} className="mt-2 w-full">
            Change password
          </Button>
        </form>
      </Sheet>
    </>
  );
}
