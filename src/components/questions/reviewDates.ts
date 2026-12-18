// How review and solved dates are worded and coloured, shared by All Questions
// and the roadmaps so a question reads the same in both.

/** Whole days from today to an ISO date: negative in the past, 0 for today. */
export function daysDiff(isoDate: string): number {
  const todayStr = new Date().toISOString().slice(0, 10);
  const target = isoDate.slice(0, 10);
  const todayMs = new Date(todayStr + "T00:00:00Z").getTime();
  const targetMs = new Date(target + "T00:00:00Z").getTime();
  return Math.round((targetMs - todayMs) / 86_400_000);
}

/** Border and text colour for a review pill, by how soon it's due. */
export function reviewPillStyle(isoDate: string): string {
  const diff = daysDiff(isoDate);
  // Due or overdue: the one row the page points at, printed in magenta.
  if (diff <= 0) return "border-accent text-accent";
  if (diff <= 3) return "border-rule-2 text-ink";
  return "border-rule text-muted";
}

export function relativeDate(isoDate: string, mode: "past" | "future"): string {
  const diffDays = daysDiff(isoDate);
  if (mode === "past") {
    const ago = -diffDays;
    if (ago <= 0) return "today";
    if (ago === 1) return "yesterday";
    return `${ago}d ago`;
  }
  if (diffDays < 0) return `Overdue ${-diffDays}d`;
  if (diffDays === 0) return "Due today";
  if (diffDays === 1) return "Review tomorrow";
  return `Review in ${diffDays}d`;
}

/** A review date written out in full, e.g. "Mar 16, 2026". */
export function fullDate(isoDate: string): string {
  return new Date(isoDate.slice(0, 10) + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}
