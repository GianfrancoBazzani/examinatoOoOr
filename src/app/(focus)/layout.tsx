// The focus mode of STYLE 6.5 and 13.3: no tab bar, no sidebar, and no halo.
// The page renders its own shell. The layout reads no session.
export default function FocusLayout({ children }: LayoutProps<"/">) {
  return children;
}
