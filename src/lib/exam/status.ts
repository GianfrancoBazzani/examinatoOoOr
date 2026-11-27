// The status of an exam (spec 10.2) and the changes of status that the admin
// can make. Pure: no database code and no Next.js code.

export type ExamStatus = "draft" | "published" | "archived";

export const EXAM_STATUSES: readonly ExamStatus[] = ["draft", "published", "archived"];

const ALLOWED_CHANGES: Record<ExamStatus, readonly ExamStatus[]> = {
  draft: ["published"],
  published: ["archived"],
  archived: ["published"],
};

export function canChangeStatus(from: ExamStatus, to: ExamStatus): boolean {
  return ALLOWED_CHANGES[from].includes(to);
}
