"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button, buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { authClient } from "@/lib/auth/client";
import { safeNextPath } from "@/lib/auth/next-path";

const EXISTS = "An account with this email address already exists.";
const TOO_MANY = "Too many attempts. Try again later.";
const FAILED = "The account was not created. Try again.";
const NO_CONNECTION = "The app cannot reach the server. Check your connection and try again.";

// The code of Better Auth 1.7 (status 422) for an email address that has an account.
const EXISTS_CODE = "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL";

export function SignUpForm() {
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
      const { error } = await authClient.signUp.email({
        name: String(form.get("name") ?? ""),
        email: String(form.get("email") ?? ""),
        password: String(form.get("password") ?? ""),
      });
      if (!error) {
        // The new student is signed in (autoSignIn). A full page load removes
        // the state of the previous user (spec 7.5).
        window.location.assign(safeNextPath(next, window.location.origin));
        return;
      }
      if (error.status === 429) setError(TOO_MANY);
      else if (error.code === EXISTS_CODE) setError(EXISTS);
      // The rule of the display name and the password length: the message of the server.
      else setError(error.message || FAILED);
    } catch {
      setError(NO_CONNECTION);
    }
    setBusy(false);
  }

  const signInHref = next ? `/sign-in?${new URLSearchParams({ next })}` : "/sign-in";

  return (
    <>
      <form onSubmit={onSubmit} className="mt-6 grid gap-4">
        {error ? <Banner tone="danger" title={error} /> : null}
        {/* Chrome does not support the token "nickname" and prints an issue. No data of the browser fits a
            public display name ("name" is the real full name), thus "off". */}
        <Field label="Display name" help="2 to 40 characters." name="name" type="text" autoComplete="off" required />
        <Field label="Email address" name="email" type="email" autoComplete="email" required />
        <Field
          label="Password"
          help="8 to 128 characters."
          name="password"
          type="password"
          autoComplete="new-password"
          required
        />
        <Button type="submit" busy={busy} className="mt-2 w-full">
          Create account
        </Button>
      </form>
      <p className="mt-4 max-w-[65ch] text-footnote text-ink-muted">
        The app stores your display name, your email address, and your exam results. The leaderboards are public, and
        your display name shows on a leaderboard only if you turn that on.
      </p>
      <div className="mt-4 flex flex-col items-center gap-1">
        <Link href={signInHref} className={buttonClass("plain", "md")}>
          Sign in
        </Link>
      </div>
    </>
  );
}
