"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/error-state";

// Spec 7.7: the empty state of STYLE 13.10.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return <ErrorState retry={retry} />;
}
