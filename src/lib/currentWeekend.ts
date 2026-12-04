import { addDays } from "./dates";

const WEEKDAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export type WeekdayShort = (typeof WEEKDAY_SHORT)[number];

const DAYS_UNTIL_SATURDAY: Record<WeekdayShort, number> = {
  Sun: -1,
  Mon: 5,
  Tue: 4,
  Wed: 3,
  Thu: 2,
  Fri: 1,
  Sat: 0,
};

function isWeekdayShort(value: string | undefined): value is WeekdayShort {
  return WEEKDAY_SHORT.includes(value as WeekdayShort);
}

export function chicagoCivilDate(now: Date): { iso: string; weekday: WeekdayShort } {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
  });
  const parts = Object.fromEntries(
    fmt
      .formatToParts(now)
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );
  if (!isWeekdayShort(parts.weekday) || !parts.year || !parts.month || !parts.day) {
    throw new Error("Could not read the America/Chicago calendar date.");
  }
  return { iso: `${parts.year}-${parts.month}-${parts.day}`, weekday: parts.weekday };
}

export function chicagoOffset(instant: Date): string {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    timeZoneName: "longOffset",
    year: "numeric",
  });
  const name = fmt.formatToParts(instant).find((part) => part.type === "timeZoneName")?.value ?? "";
  const match = name.match(/GMT([+-])(\d{1,2})(?::(\d{2}))?/);
  if (!match) throw new Error(`Unexpected Chicago offset label: ${name}`);
  return `${match[1]}${match[2].padStart(2, "0")}:${match[3] ?? "00"}`;
}

/** Saturday of the weekend that is in progress, or the next Saturday on Monday–Thursday. */
export function upcomingWeekendSaturday(now: Date): string {
  const { iso, weekday } = chicagoCivilDate(now);
  return addDays(iso, DAYS_UNTIL_SATURDAY[weekday]);
}

export type WeekendRelation = "current" | "upcoming" | "past" | "later";

export function weekendRelation(weekOf: string, now: Date): WeekendRelation {
  const saturday = upcomingWeekendSaturday(now);
  if (weekOf === saturday) {
    const { weekday } = chicagoCivilDate(now);
    return weekday === "Fri" || weekday === "Sat" || weekday === "Sun" ? "current" : "upcoming";
  }
  return isPastWeekend(weekOf, now) ? "past" : "later";
}

export function isPastWeekend(weekOf: string, now: Date): boolean {
  const sunday = addDays(weekOf, 1);
  return sunday < chicagoCivilDate(now).iso;
}

export function selectCurrentWeekend<T extends { weekOf: string }>(
  weeks: readonly T[],
  now: Date,
): T | null {
  const saturday = upcomingWeekendSaturday(now);
  return weeks.find((week) => week.weekOf === saturday) ?? null;
}

export function pastWeekends<T extends { weekOf: string }>(weeks: readonly T[], now: Date): T[] {
  return weeks.filter((week) => isPastWeekend(week.weekOf, now));
}
