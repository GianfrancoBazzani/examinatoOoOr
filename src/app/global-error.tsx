"use client";

import { WarningCircleIcon } from "@phosphor-icons/react";
import { EmptyState } from "@/components/empty-state";
import { ThemeSync } from "@/components/theme-sync";
import { Button } from "@/components/ui/button";
import "./globals.css";

// The theme script of STYLE 15.2. This file replaces the root layout, thus it needs its own copy.
const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

// An error in the root layout. The content is equal to error.tsx.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning className="h-full antialiased">
      <head>
        <title>Examinatooooor</title>
        {/* This is a Client Component. A script that React renders on the client does not run, and
            React warns about it in development. Thus the type is text/plain on the client
            (guide preventing-flash-before-hydration.md), and ThemeSync sets the theme then. */}
        <script
          type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
      </head>
      <body className="flex min-h-full flex-col bg-canvas px-safe font-sans text-body text-ink">
        <ThemeSync />
        <main className="flex flex-1 flex-col items-center justify-center px-4 pt-safe pb-safe md:px-6 lg:px-8">
          <EmptyState icon={<WarningCircleIcon size={28} />} title="Something went wrong" text="Try again in a moment.">
            <Button size="md" onClick={() => retry()}>
              Try again
            </Button>
          </EmptyState>
        </main>
      </body>
    </html>
  );
}
