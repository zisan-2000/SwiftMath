const formatter = new Intl.DateTimeFormat("en-BD", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Dhaka",
});

export function formatDhakaDateTime(date: Date): string {
  return formatter.format(date);
}

const relativeTime = new Intl.RelativeTimeFormat("en-BD", { numeric: "auto" });

/** Use recent elapsed time, then fall back to the unambiguous Dhaka timestamp. */
export function formatDhakaRecentTime(date: Date, now: number): string {
  const minutes = Math.floor((now - date.getTime()) / 60_000);
  if (minutes < 0 || minutes >= 24 * 60) return formatDhakaDateTime(date);
  if (minutes === 0) return "Just now";
  return minutes < 60
    ? relativeTime.format(-minutes, "minute")
    : relativeTime.format(-Math.floor(minutes / 60), "hour");
}
