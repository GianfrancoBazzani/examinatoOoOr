export type Destination = { href: "/exams" | "/leaderboard" | "/profile"; label: string };

// The main destinations of the app, in the order of the tab bar and the sidebar.
export const DESTINATIONS: readonly Destination[] = [
  { href: "/exams", label: "Exams" },
  { href: "/leaderboard", label: "Leaderboard" },
  { href: "/profile", label: "Profile" },
];

// A destination is active on its own path and on each path below it.
export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(href + "/");
}
