import { MagnifyingGlassIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { buttonClass } from "@/components/ui/button";

// Spec 7.7: the empty state of STYLE 13.10. It renders in the root layout, without the app shell.
export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 pt-safe pb-safe md:px-6 lg:px-8">
      <EmptyState icon={<MagnifyingGlassIcon size={28} />} title="Not found" text="This page does not exist.">
        <Link href="/exams" className={buttonClass("primary", "md")}>
          Go to exams
        </Link>
      </EmptyState>
    </main>
  );
}
