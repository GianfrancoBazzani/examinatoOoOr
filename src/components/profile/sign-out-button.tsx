"use client";

import { useState } from "react";
import { Banner } from "@/components/ui/banner";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

const FAILED = "You are not signed out. Try again.";
const NO_CONNECTION = "The app cannot reach the server. Check your connection and try again.";

// Ends the current session and opens the sign-in page (spec 11.4).
export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const { error } = await authClient.signOut();
      if (!error) {
        // A full page load removes the state of this user (spec 7.5), thus
        // not router.push. The button stays busy until the new page loads.
        window.location.assign(new URL("/sign-in", window.location.origin));
        return;
      }
      setError(FAILED);
    } catch {
      setError(NO_CONNECTION);
    }
    setBusy(false);
  }

  return (
    <div className="grid gap-3">
      {error ? <Banner tone="danger" title={error} /> : null}
      <Button
        variant="plainDanger"
        size="lg"
        busy={busy}
        onClick={onClick}
        className="w-full md:w-auto md:justify-self-start"
      >
        Sign out
      </Button>
    </div>
  );
}
