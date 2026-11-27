import { Suspense } from "react";
import { PageHeader } from "@/components/page-header";
import { ThemeSwitch } from "@/components/theme-switch";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePageUser } from "@/lib/auth/session";

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Profile" />
      <Suspense
        fallback={
          <Skeleton
            className="mt-6 grid gap-3 rounded-card bg-surface p-4 lg:mt-10 lg:p-5"
            bars={["h-5 w-28 rounded-full", "h-11 w-full rounded-full"]}
          />
        }
      >
        <ProfileContent />
      </Suspense>
    </>
  );
}

async function ProfileContent() {
  await requirePageUser();
  return (
    <div className="mt-6 grid gap-3 rounded-card bg-surface p-4 lg:mt-10 lg:p-5">
      <h2 className="text-headline">Appearance</h2>
      <ThemeSwitch />
    </div>
  );
}
