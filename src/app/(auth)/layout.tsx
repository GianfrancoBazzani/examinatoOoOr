// The auth page of STYLE 13.11: one card in the center of the canvas, with the
// name of the app above it. No navigation and no halo. It reads no session.
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="flex flex-1 flex-col pt-safe pb-safe">
      <div className="flex flex-1 items-center justify-center px-4 py-10 md:px-6 lg:px-8">
        <div className="w-full max-w-md">
          <p className="text-title-2">Examinatooooor</p>
          <div className="mt-4 rounded-panel bg-surface p-5 lg:p-8">{children}</div>
        </div>
      </div>
    </main>
  );
}
