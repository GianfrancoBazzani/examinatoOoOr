import { PageHeader } from "@/components/page-header";
import { ThemeSwitch } from "@/components/theme-switch";

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Profile" />
      <div className="mt-6 grid gap-3 rounded-card bg-surface p-4 lg:mt-10 lg:p-5">
        <h2 className="text-headline">Appearance</h2>
        <ThemeSwitch />
      </div>
    </>
  );
}
