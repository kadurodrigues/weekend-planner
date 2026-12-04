export function formatGeneratedAt(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    weekday: "long",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(iso));
}

function clock(hhmm: string): { minutes: number; period: "AM" | "PM"; hour12: number } {
  const [hour, minute] = hhmm.split(":").map(Number);
  return {
    minutes: minute,
    period: hour >= 12 ? "PM" : "AM",
    hour12: hour % 12 || 12,
  };
}

function formatClock(hhmm: string, withPeriod: boolean): string {
  const { minutes, period, hour12 } = clock(hhmm);
  const minute = minutes === 0 ? "" : `:${String(minutes).padStart(2, "0")}`;
  return withPeriod ? `${hour12}${minute} ${period}` : `${hour12}${minute}`;
}

export function formatTimeRange(start: string | null, end: string | null): string | null {
  if (start && end) {
    const startClock = clock(start);
    const endClock = clock(end);
    if (startClock.period === endClock.period) {
      return `${formatClock(start, false)}–${formatClock(end, true)}`;
    }
    return `${formatClock(start, true)}–${formatClock(end, true)}`;
  }
  if (start) return formatClock(start, true);
  if (end) return `Until ${formatClock(end, true)}`;
  return null;
}

export function formatDrive(minutes: number): string {
  return `${minutes} min from Little Elm`;
}

export function placeLine(name: string | null, city: string | null): string | null {
  const parts = [name, city].filter((part): part is string => Boolean(part));
  return parts.length ? parts.join(", ") : null;
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(" ");
}
