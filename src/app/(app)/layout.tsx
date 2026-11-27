import { Sidebar, TabBar } from "@/components/app-nav";

// The app shell of section 6.4 of STYLE.md, with one halo at the top (section 7.5).
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <>
      <Sidebar />
      <main className="relative isolate px-4 pb-32 pt-safe md:px-6 lg:ml-[17.5rem] lg:px-8 lg:pb-10">
        <div className="halo absolute inset-x-0 top-0 -z-10 h-96"></div>
        <div className="mx-auto max-w-6xl pt-4 lg:pt-8">{children}</div>
      </main>
      <TabBar />
    </>
  );
}
