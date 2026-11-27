"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExamIcon, TrophyIcon, UserIcon, type Icon } from "@phosphor-icons/react";
import { DESTINATIONS, isActive, type Destination } from "@/lib/destinations";

const ICONS: Record<Destination["href"], Icon> = {
  "/exams": ExamIcon,
  "/leaderboard": TrophyIcon,
  "/profile": UserIcon,
};

// The layout puts each navigation in <Suspense> (spec 7.5): `usePathname` suspends on a route
// with a parameter. The fallback is the same navigation with no selected item (`pathname`
// null), thus the layout does not move.

export function TabBar() {
  return <TabBarView pathname={usePathname()} />;
}

export function Sidebar() {
  return <SidebarView pathname={usePathname()} />;
}

// Section 11.7 of STYLE.md: three tabs and no round button, thus the bar is in the center.
export function TabBarView({ pathname }: { pathname: string | null }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-safe pb-safe lg:hidden">
      <div className="mx-auto flex max-w-md items-center justify-center gap-2 px-5 pb-6">
        <nav aria-label="Main" className="glass pointer-events-auto flex min-w-0 gap-1 rounded-full p-1">
          {DESTINATIONS.map(({ href, label }) => {
            const active = pathname !== null && isActive(pathname, href);
            const Icon = ICONS[href];
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex h-14 w-20 min-w-0 flex-col items-center justify-center gap-0.5 rounded-full${active ? " bg-fill" : ""}`}
              >
                <Icon
                  aria-hidden
                  size={24}
                  weight={active ? "fill" : "regular"}
                  className={active ? "text-accent" : undefined}
                />
                <span className="max-w-full truncate text-micro font-semibold">{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}

// Section 11.8 of STYLE.md.
export function SidebarView({ pathname }: { pathname: string | null }) {
  return (
    <aside className="glass fixed inset-y-3 left-3 z-20 hidden w-64 flex-col rounded-panel p-3 lg:flex">
      <div className="flex items-center gap-2.5 px-3 py-3 text-title-3">Examinatooooor</div>
      <nav aria-label="Main" className="mt-3 grid gap-1">
        {DESTINATIONS.map(({ href, label }) => {
          const active = pathname !== null && isActive(pathname, href);
          const Icon = ICONS[href];
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex h-11 items-center gap-3 rounded-full px-4 text-callout font-semibold ${active ? "bg-fill" : "hoverable"}`}
            >
              <Icon
                aria-hidden
                size={20}
                weight={active ? "fill" : "regular"}
                className={active ? "text-accent" : undefined}
              />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
