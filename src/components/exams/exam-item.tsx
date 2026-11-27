import type { Icon } from "@phosphor-icons/react";
import { CheckCircleIcon, ExamIcon, XCircleIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";
import { Rings, type Metric } from "@/components/rings";
import { Chip } from "@/components/ui/chip";
import type { ExamListItem, ExamStudentStatus } from "@/lib/data/exams";
import { examMeta } from "@/lib/format";

// STYLE 13.1 and spec 13.1. The status word, its color in a row, and its chip.
// "Time ended" is not in the table of STYLE 13.1: it uses the neutral chip.
const STATUS: Record<
  ExamStudentStatus,
  { word: string; rowClass: string; tone: "neutral" | "accent" | "success" | "danger"; icon?: Icon }
> = {
  not_started: { word: "Not started", rowClass: "", tone: "neutral" },
  in_progress: { word: "In progress", rowClass: "text-accent", tone: "accent" },
  time_ended: { word: "Time ended", rowClass: "", tone: "neutral" },
  passed: { word: "Passed", rowClass: "text-success", tone: "success", icon: CheckCircleIcon },
  failed: { word: "Failed", rowClass: "text-danger", tone: "danger", icon: XCircleIcon },
};

// Score, Progress, and Time (STYLE 12.1). An exam with no time limit has no Time ring.
// A value of null is only the track (value 0).
function ringsOf(item: ExamListItem): { metric: Metric; value: number }[] {
  const rings: { metric: Metric; value: number }[] = [
    { metric: "score", value: item.rings.score ?? 0 },
    { metric: "progress", value: item.rings.progress ?? 0 },
  ];
  if (item.timeLimitSeconds !== null) rings.push({ metric: "time", value: item.rings.time ?? 0 });
  return rings;
}

// STYLE 12.8: the label gives the status and each value that the rings show, in the order
// Score, Progress, Time. A value with no data is a dash (STYLE 12.6).
function ringsLabel(item: ExamListItem, word: string): string {
  const { score, progress, time } = item.rings;
  const parts = [
    `score ${score === null ? "–" : `${Math.round(score * 100)}%`}`,
    `progress ${progress === null ? "–" : `${Math.round(progress * item.questionCount)} of ${item.questionCount}`}`,
  ];
  if (item.timeLimitSeconds !== null) {
    const limit = Math.round(item.timeLimitSeconds / 60);
    parts.push(`time ${time === null ? "–" : `${Math.round(time * limit)} of ${limit} minutes`}`);
  }
  return `${word}: ${parts.join(", ")}`;
}

/**
 * One exam of the exam list: a row of a grouped list in the compact mode, and a card in the
 * medium and wide modes (STYLE 13.1). It renders the <li>; the parent renders the <ul>.
 */
export function ExamItem({ item }: { item: ExamListItem }): React.JSX.Element {
  const status = STATUS[item.status];
  const rings = ringsOf(item);
  const label = ringsLabel(item, status.word);
  const ChipIcon = status.icon;

  return (
    <li className="group md:flex">
      <Link
        href={`/exams/${item.slug}`}
        className="pressable hoverable flex min-h-16 items-center gap-3 px-4 -outline-offset-2 md:w-full md:gap-4 md:rounded-card md:bg-surface md:p-4 lg:p-5"
      >
        {/* Compact: icon tile at the start */}
        <span aria-hidden className="grid size-10 flex-none place-items-center rounded-tile bg-fill md:hidden">
          <ExamIcon size={20} />
        </span>
        {/* Medium and wide: ring set of 72px at the start */}
        <Rings rings={rings} label={label} className="hidden size-18 flex-none md:block" />
        <span className="flex min-w-0 flex-1 items-center justify-between gap-3 border-b border-separator py-3 group-last:border-b-0 md:border-b-0 md:py-0">
          <span className="block min-w-0">
            <span lang={item.language} className="block truncate text-headline">
              {item.title}
            </span>
            <span className="block truncate text-footnote text-ink-muted">
              <span className="md:hidden">
                <span className={`font-semibold ${status.rowClass}`}>{status.word}</span> ·{" "}
              </span>
              {examMeta(item.questionCount, item.timeLimitSeconds)}
            </span>
            <span className="mt-2 hidden md:flex">
              <Chip tone={status.tone} icon={ChipIcon ? <ChipIcon aria-hidden weight="fill" size={16} /> : undefined}>
                {status.word}
              </Chip>
            </span>
          </span>
          {/* Compact: ring set of 44px at the end */}
          <Rings rings={rings} dense label={label} className="size-11 flex-none md:hidden" />
        </span>
      </Link>
    </li>
  );
}
