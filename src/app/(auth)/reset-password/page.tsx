import { Suspense } from "react";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Skeleton } from "@/components/ui/skeleton";

// The page of a reset link (spec 11.6). The proxy does not match it, and it
// reads no session. The form reads the token from the address, thus it is
// below a <Suspense> boundary.
export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<FormSkeleton />}>
      <ResetPasswordForm />
    </Suspense>
  );
}

function FormSkeleton() {
  return (
    <Skeleton
      className="grid"
      bars={["h-9 w-64 max-w-full rounded-full", "mt-6 h-12 w-full rounded-field", "mt-6 h-12 w-full rounded-full"]}
    />
  );
}
