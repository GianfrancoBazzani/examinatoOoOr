import { UserIcon } from "@phosphor-icons/react/ssr";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Profile" />
      <div className="mt-6 rounded-card bg-surface p-4 lg:mt-10 lg:p-5">
        <EmptyState icon={<UserIcon size={28} />} title="Your profile" text="Your settings show here." />
      </div>
    </>
  );
}
