import { ExamIcon } from "@phosphor-icons/react/ssr";
import { Suspense } from "react";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { requirePageUser } from "@/lib/auth/session";

export default function ExamsPage() {
  return (
    <>
      <PageHeader title="Exams" />
      <Suspense
        fallback={
          <Skeleton
            className="mt-6 grid justify-items-center gap-3 rounded-card bg-surface px-4 py-12 lg:mt-10 lg:px-5 lg:py-13"
            bars={["size-7 rounded-full", "h-5 w-32 rounded-full", "h-4 w-40 rounded-full"]}
          />
        }
      >
        <ExamsContent />
      </Suspense>
    </>
  );
}

async function ExamsContent() {
  await requirePageUser();
  return (
    <div className="mt-6 rounded-card bg-surface p-4 lg:mt-10 lg:p-5">
      <EmptyState icon={<ExamIcon size={28} />} title="No exams yet" text="Your exams show here." />
    </div>
  );
}
