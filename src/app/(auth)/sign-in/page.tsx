import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignInForm } from "@/components/auth/sign-in-form";
import { Skeleton } from "@/components/ui/skeleton";
import { getPageSession } from "@/lib/auth/session";

export default function SignInPage() {
  return (
    <>
      <h1 className="text-title-1">Sign in</h1>
      <Suspense fallback={<FormSkeleton />}>
        <SignInContent />
      </Suspense>
    </>
  );
}

// The real session check (spec 7.8). The proxy does not redirect /sign-in,
// thus a cookie of a session that ended shows the form and makes no loop.
async function SignInContent() {
  if (await getPageSession()) redirect("/exams");
  return <SignInForm />;
}

function FormSkeleton() {
  return (
    <Skeleton
      className="mt-6 grid gap-4"
      bars={["h-12 w-full rounded-field", "h-12 w-full rounded-field", "mt-2 h-12 w-full rounded-full"]}
    />
  );
}
