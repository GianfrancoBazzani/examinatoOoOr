import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

// A static page (spec 11.6). The app has no email service.
export default function ForgotPasswordPage() {
  return (
    <>
      <h1 className="text-title-1">Forgot your password?</h1>
      <p className="mt-4 max-w-[65ch]">
        Ask the administrator of this app for a reset link. The administrator sends the link to the email address of
        your account.
      </p>
      <div className="mt-6 flex flex-col items-center gap-1">
        <Link href="/sign-in" className={buttonClass("plain", "md")}>
          Back to sign in
        </Link>
      </div>
    </>
  );
}
