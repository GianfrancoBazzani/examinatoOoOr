"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button, buttonClass } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { authClient } from "@/lib/auth/client";

const NOT_VALID = "This link is not valid. Ask for a new link.";
const TOO_MANY = "Too many attempts. Wait one minute and try again.";
const FAILED = "The password was not saved. Try again.";
const NO_CONNECTION = "The app cannot reach the server. Check your connection and try again.";

// The codes of Better Auth 1.7 (status 400) for a token that is not valid, used,
// or expired, and for an account that no longer exists.
const LINK_CODES = new Set(["INVALID_TOKEN", "USER_NOT_FOUND"]);

/**
 * Removes the token and the error of the link from the address and from the
 * history of the browser. Only an event handler or an effect calls it.
 */
function removeLinkParams() {
  const url = new URL(window.location.href);
  url.searchParams.delete("token");
  url.searchParams.delete("error");
  window.history.replaceState(null, "", url);
}

// Step 8 of spec 11.6. The reset link of the MCP tool goes to
// /api/auth/reset-password/<token>. Better Auth checks the token and sends the
// browser here with `?token=…`, or with `?error=INVALID_TOKEN`.
export function ResetPasswordForm() {
  const params = useSearchParams();
  // Read one time: the address loses the token after a reset, and when the
  // page shows that the link is not valid.
  const [token] = useState(() => params.get("token"));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [linkNotValid, setLinkNotValid] = useState(() => !token || params.has("error"));

  useEffect(() => {
    if (linkNotValid) removeLinkParams();
  }, [linkNotValid]);

  if (!token || linkNotValid) {
    return (
      <>
        <Banner tone="danger" title={NOT_VALID} />
        <div className="mt-4 flex flex-col items-center gap-1">
          <Link href="/sign-in" className={buttonClass("plain", "md")}>
            Back to sign in
          </Link>
        </div>
      </>
    );
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !token) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    try {
      const { error } = await authClient.resetPassword({
        newPassword: String(form.get("newPassword") ?? ""),
        token,
      });
      if (!error) {
        // The reset ended all sessions. A full page load removes the state of
        // the previous user (spec 7.5). The student signs in with the new password.
        // An absolute URL, as in the sign-out button: the lint rule of Next.js
        // refuses a relative one.
        removeLinkParams();
        window.location.assign(new URL("/sign-in", window.location.origin));
        return;
      }
      if (error.code && LINK_CODES.has(error.code)) {
        setLinkNotValid(true);
        return;
      }
      if (error.status === 429) setError(TOO_MANY);
      // The password length: the message of the server.
      else setError(error.message || FAILED);
    } catch {
      setError(NO_CONNECTION);
    }
    setBusy(false);
  }

  return (
    <>
      <h1 className="text-title-1">Set a new password</h1>
      <form onSubmit={onSubmit} className="mt-6 grid gap-4">
        {error ? <Banner tone="danger" title={error} /> : null}
        <Field
          label="New password"
          help="8 to 128 characters."
          name="newPassword"
          type="password"
          autoComplete="new-password"
          required
        />
        <Button type="submit" busy={busy} className="mt-2 w-full">
          Save password
        </Button>
      </form>
    </>
  );
}
