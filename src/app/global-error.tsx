"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/error-state";
import { ThemeSync } from "@/components/theme-sync";
import "./globals.css";

// The theme script of STYLE 15.2. This file replaces the root layout, thus it needs its own copy.
const themeScript = `(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

// An error in the root layout. The content is the ErrorState of error.tsx.
export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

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
        <ErrorState retry={retry} />
      </body>
    </html>
  );
}
