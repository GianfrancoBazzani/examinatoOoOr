"use client";

import { CaretRightIcon } from "@phosphor-icons/react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Sheet } from "@/components/ui/sheet";
import { authClient } from "@/lib/auth/client";

const FAILED = "The display name was not changed. Try again.";
const NO_CONNECTION = "The app cannot reach the server. Check your connection and try again.";

// The row "Display name" of the Account list (spec 18). A press opens a sheet
// with one field. The `before` hook of Better Auth checks the rule of the name.
export function DisplayNameRow({ name }: { name: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openSheet() {
    setError(null);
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
      const { error } = await authClient.updateUser({ name: String(form.get("name") ?? "") });
      if (!error) {
        setOpen(false);
        router.refresh();
      } else {
        // The rule of the display name: the message of the server.
        setError(error.message || FAILED);
      }
    } catch {
      setError(NO_CONNECTION);
    }
    setBusy(false);
  }

  return (
    <>
      <button
        type="button"
        onClick={openSheet}
        className="pressable hoverable flex min-h-13 w-full items-center gap-3 px-4 text-left -outline-offset-2"
      >
        <span className="flex min-w-0 flex-1 items-center justify-between gap-3 border-b border-separator py-3.5">
          <span className="flex-none">Display name</span>
          <span className="flex min-w-0 items-center gap-1 text-ink-muted">
            <span className="truncate">{name}</span>
            <CaretRightIcon aria-hidden weight="bold" size={13} className="flex-none text-ink-faint" />
          </span>
        </span>
      </button>
      <Sheet open={open} onClose={closeSheet} dismissible={!busy} title="Display name">
        <form onSubmit={onSubmit} className="grid gap-4">
          {error ? <Banner tone="danger" title={error} /> : null}
          <Field
            label="Display name"
            help="2 to 40 characters."
            name="name"
            type="text"
            autoComplete="off"
            defaultValue={name}
            required
          />
          <Button type="submit" busy={busy} className="mt-2 w-full">
            Save
          </Button>
        </form>
      </Sheet>
    </>
  );
}
