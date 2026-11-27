import { useId, type ReactNode } from "react";

export type Metric = "score" | "progress" | "time";

const TONE: Record<Metric, string> = {
  score: "text-score",
  progress: "text-progress",
  time: "text-time",
};

type RingsProps = {
  /** One to three rings, from the outer ring to the inner ring. Each value is a fraction from 0 to 1. */
  rings: { metric: Metric; value: number }[];
  /** Pass mark of the first ring, as a fraction from 0 to 1. Use it at 120px and larger. */
  passMark?: number;
  /** Set to true below 64px for a ring set, and below 40px for a dial. */
  dense?: boolean;
  /** Set to true at 120px and larger. */
  bead?: boolean;
  /** Set to false to show the rings with no draw animation. */
  animate?: boolean;
  /** Stroke class in the color of the background. The bead and the edge of the pass mark use it. */
  cutClassName?: string;
  /** Text alternative, for example "Score 86%, pass mark 60%, progress 24 of 30, time 42 of 60 minutes". */
  label: string;
  /** Size classes, for example "size-40". */
  className?: string;
  /** Center readout. */
  children?: ReactNode;
};

export function Rings({
  rings,
  passMark,
  dense = false,
  bead = false,
  animate = true,
  cutClassName = "stroke-surface",
  label,
  className = "",
  children,
}: RingsProps) {
  const glowId = `ring-glow-${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const single = rings.length === 1;
  const width = single ? (dense ? 14 : 11) : dense ? 10 : 7.5;
  const gap = dense ? 3 : 3.5;
  const motion = `${animate ? "animate-ring-draw " : ""}transition-[stroke-dashoffset] duration-500 ease-smooth`;

  const arcs = rings.map(({ metric, value }, index) => {
    const radius = 50 - width / 2 - index * (width + gap);
    const amount = Math.min(1, Math.max(0, value));
    const full = amount >= 1;
    // Length of one round end of the stroke. The full circle has a length of 100.
    const cap = (width / 2 / (2 * Math.PI * radius)) * 100;
    // The round ends are a part of the arc: the arc starts at 12 o'clock and stops at the value.
    const length = full ? 100 : Math.max(0.01, amount * 100 - 2 * cap);
    const start = full ? -90 : -90 + cap * 3.6;
    return { metric, radius, amount, full, length, start, delay: `${index * 120}ms` };
  });
  const visible = arcs.filter((arc) => arc.amount > 0);

  const drawArc = (arc: (typeof arcs)[number]) => (
    <circle
      key={arc.metric}
      cx="50"
      cy="50"
      r={arc.radius}
      fill="none"
      stroke="currentColor"
      strokeWidth={width}
      strokeLinecap="round"
      pathLength={100}
      strokeDasharray="100 100"
      strokeDashoffset={100 - arc.length}
      transform={`rotate(${arc.start} 50 50)`}
      className={`${TONE[arc.metric]} ${motion}`}
      style={{ animationDelay: arc.delay }}
    />
  );

  // The pass mark goes across the first ring and 1.2 units past each edge.
  const outer = arcs[0]?.radius ?? 0;
  const markFrom = 50 - outer - width / 2 - 1.2;
  const markTo = 50 - outer + width / 2 + 1.2;

  return (
    <div role="img" aria-label={label} className={`relative ${className}`}>
      <svg
        viewBox="0 0 100 100"
        aria-hidden="true"
        className="absolute inset-0 size-full overflow-visible"
      >
        <defs>
          <filter id={glowId} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2" />
          </filter>
        </defs>

        {/* Tracks */}
        {arcs.map((arc) => (
          <circle
            key={arc.metric}
            cx="50"
            cy="50"
            r={arc.radius}
            fill="none"
            strokeWidth={width}
            className="stroke-ring-track"
          />
        ))}

        {/* Glow: a copy of the arcs with a blur. Only the dark theme shows it. */}
        <g filter={`url(#${glowId})`} className="ring-glow opacity-70">
          {visible.map(drawArc)}
        </g>

        {/* Arcs */}
        {visible.map(drawArc)}

        {/* Beads: a dash with almost no length and round ends. It is a dot in the head of the arc. */}
        {bead &&
          visible
            .filter((arc) => !arc.full)
            .map((arc) => (
              <circle
                key={arc.metric}
                cx="50"
                cy="50"
                r={arc.radius}
                fill="none"
                strokeWidth={width * 0.34}
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="0.01 100"
                strokeDashoffset={100 - arc.length}
                transform={`rotate(${arc.start} 50 50)`}
                className={`${cutClassName} ${motion}`}
                style={{ animationDelay: arc.delay }}
              />
            ))}

        {/* Pass mark: a line in the ink color with an edge in the color of the background */}
        {passMark !== undefined && (
          <g transform={`rotate(${passMark * 360} 50 50)`}>
            <line x1="50" x2="50" y1={markFrom} y2={markTo} strokeWidth="3.4" className={cutClassName} />
            <line x1="50" x2="50" y1={markFrom} y2={markTo} strokeWidth="1.4" className="stroke-ink" />
          </g>
        )}
      </svg>
      {children ? (
        <div className="absolute inset-0 grid place-items-center">{children}</div>
      ) : null}
    </div>
  );
}
