"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button, buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { authClient } from "@/lib/auth/client";
import { safeNextPath } from "@/lib/auth/next-path";

const INCORRECT = "The email address or the password is incorrect.";
const TOO_MANY = "Too many attempts. Wait one minute and try again.";
const NO_CONNECTION = "The app cannot reach the server. Check your connection and try again.";

export function SignInForm() {
  const next = useSearchParams().get("next");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const { error } = await authClient.signIn.email({
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? ""),
      });
      if (!error) {
        // A full page load removes the state of the previous user (spec 7.5).
        // The button stays busy until the new page loads.
        window.location.assign(safeNextPath(next, window.location.origin));
        return;
      }
      // One message for each failed sign-in: it does not tell an attacker
      // if the email address has an account (spec 11.3).
      setError(error.status === 429 ? TOO_MANY : INCORRECT);
    } catch {
      setError(NO_CONNECTION);
    }
    setBusy(false);
  }

  const signUpHref = next ? `/sign-up?${new URLSearchParams({ next })}` : "/sign-up";

  return (
    <>
      <form onSubmit={onSubmit} className="mt-6 grid gap-4">
        {error ? <Banner tone="danger" title={error} /> : null}
        <Field label="Email address" name="email" type="email" autoComplete="email" required />
        <Field label="Password" name="password" type="password" autoComplete="current-password" required />
        <Button type="submit" busy={busy} className="mt-2 w-full">
          Sign in
        </Button>
      </form>
      <div className="mt-4 flex flex-col items-center gap-1">
        <Link href={signUpHref} className={buttonClass("plain", "md")}>
          Create an account
        </Link>
        <Link href="/forgot-password" className={buttonClass("plain", "md")}>
          Forgot your password?
        </Link>
      </div>
    </>
  );
}
