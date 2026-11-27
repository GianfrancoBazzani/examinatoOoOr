import { redirect } from "next/navigation";
import { Suspense } from "react";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { Skeleton } from "@/components/ui/skeleton";
import { getPageSession } from "@/lib/auth/session";

export default function SignUpPage() {
  return (
    <>
      <h1 className="text-title-1">Create an account</h1>
      <Suspense fallback={<FormSkeleton />}>
        <SignUpContent />
      </Suspense>
    </>
  );
}

// The real session check (spec 7.8): a signed-in student goes to /exams.
async function SignUpContent() {
  if (await getPageSession()) redirect("/exams");
  return <SignUpForm />;
}

function FormSkeleton() {
  return (
    <Skeleton
      className="mt-6 grid gap-4"
      bars={[
        "h-12 w-full rounded-field",
        "h-12 w-full rounded-field",
        "h-12 w-full rounded-field",
        "mt-2 h-12 w-full rounded-full",
      ]}
    />
  );
}
