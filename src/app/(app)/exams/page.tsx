import { ExamIcon } from "@phosphor-icons/react/ssr";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export default function ExamsPage() {
  return (
    <>
      <PageHeader title="Exams" />
      <div className="mt-6 rounded-card bg-surface p-4 lg:mt-10 lg:p-5">
        <EmptyState icon={<ExamIcon size={28} />} title="No exams yet" text="Your exams show here." />
      </div>
    </>
  );
}
