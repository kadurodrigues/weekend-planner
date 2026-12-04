const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

export function parseISODate(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split("-").map(Number);
  return { y, m, d };
}

export function addDays(iso: string, days: number): string {
  const { y, m, d } = parseISODate(iso);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isSaturday(iso: string): boolean {
  const { y, m, d } = parseISODate(iso);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 6;
}

export function weekdayName(iso: string): string {
  const { y, m, d } = parseISODate(iso);
  return WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

export function formatMonthDay(iso: string): string {
  const { m, d } = parseISODate(iso);
  return `${MONTHS[m - 1]} ${d}`;
}

export function formatWeekShort(weekOf: string): string {
  const sunday = addDays(weekOf, 1);
  const start = parseISODate(weekOf);
  const end = parseISODate(sunday);
  if (start.m === end.m) return `${MONTHS[start.m - 1]} ${start.d}–${end.d}`;
  return `${MONTHS[start.m - 1]} ${start.d}–${MONTHS[end.m - 1]} ${end.d}`;
}

export function formatWeekRange(weekOf: string): string {
  const sunday = addDays(weekOf, 1);
  const start = parseISODate(weekOf);
  const end = parseISODate(sunday);
  if (start.y === end.y && start.m === end.m) {
    return `${MONTHS[start.m - 1]} ${start.d}–${end.d}, ${start.y}`;
  }
  if (start.y === end.y) {
    return `${MONTHS[start.m - 1]} ${start.d}–${MONTHS[end.m - 1]} ${end.d}, ${start.y}`;
  }
  return `${MONTHS[start.m - 1]} ${start.d}, ${start.y}–${MONTHS[end.m - 1]} ${end.d}, ${end.y}`;
}

export function formatYear(weekOf: string): number {
  return parseISODate(weekOf).y;
}
