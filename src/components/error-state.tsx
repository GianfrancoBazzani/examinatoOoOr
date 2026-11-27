"use client";

import { WarningCircleIcon } from "@phosphor-icons/react";
import { EmptyState } from "@/components/empty-state";
import { Button } from "@/components/ui/button";

// Spec 7.7: the empty state of STYLE 13.10 for error.tsx and global-error.tsx.
// retry() fetches and renders the segment again.
export function ErrorState({ retry }: { retry: () => void }) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 pt-safe pb-safe md:px-6 lg:px-8">
      <EmptyState icon={<WarningCircleIcon size={28} />} title="Something went wrong" text="Try again in a moment.">
        <Button size="md" onClick={() => retry()}>
          Try again
        </Button>
      </EmptyState>
    </main>
  );
}
