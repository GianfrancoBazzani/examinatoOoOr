// STYLE 11.16. Each entry of `bars` is the shape of one placeholder,
// for example "h-4 w-40 rounded-full".
export function Skeleton({
  bars,
  className,
}: {
  bars: string[];
  className?: string;
}) {
  return (
    <div aria-busy="true" className={className}>
      <span className="sr-only">Loading</span>
      {bars.map((bar, index) => (
        <span key={index} aria-hidden="true" className={`skeleton block ${bar}`} />
      ))}
    </div>
  );
}
