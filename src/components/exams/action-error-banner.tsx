import { Banner } from "@/components/ui/banner";
import { buttonClass } from "@/components/ui/button";

// The errors of the buttons of the exam page (spec 13.2): "Start exam" and "Show results".

export type ActionError = { title: string; signIn: boolean };

export const SIGNED_OUT: ActionError = { title: "You are signed out. Sign in again.", signIn: true };

/** The banner of an error of a button of the exam page. "Signed out" has a link to the sign-in page. */
export function ActionErrorBanner({ error }: { error: ActionError }): React.JSX.Element {
  return (
    <Banner
      tone="danger"
      title={error.title}
      action={
        error.signIn ? (
          // A full page load: the sign-in page starts with no state of this page.
          <a href="/sign-in" className={buttonClass("gray", "sm")}>
            Sign in
          </a>
        ) : null
      }
    />
  );
}
