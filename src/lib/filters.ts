import { addDays } from "./dates";
import type { Category, Weekend, WeekendEvent } from "./schema";

export type DayFilter = "both" | "sat" | "sun";
export type PriceFilter = "any" | "free" | "under-20";
export type DistanceFilter = "any" | 20 | 40 | 60;

export type Filters = {
  day: DayFilter;
  category: Category | "all";
  kidFriendlyOnly: boolean;
  price: PriceFilter;
  distance: DistanceFilter;
};

export const defaultFilters: Filters = {
  day: "both",
  category: "all",
  kidFriendlyOnly: false,
  price: "any",
  distance: "any",
};

export function occursOn(event: WeekendEvent, iso: string): boolean {
  return event.occurrences.some((occurrence) => occurrence.date === iso);
}

export function matchesPrice(event: WeekendEvent, filter: PriceFilter): boolean {
  if (filter === "any") return true;
  const price = event.price;
  if (!price) return false;
  if (filter === "free") return price.isFree === true;
  if (price.isFree === true) return true;
  if (price.adultMin != null) return price.adultMin < 20;
  if (price.adultMax != null) return price.adultMax < 20;
  return false;
}

export function matchesDistance(event: WeekendEvent, filter: DistanceFilter): boolean {
  if (filter === "any") return true;
  const minutes = event.location.driveMinutesFromHome;
  if (minutes == null) return false;
  return minutes <= filter;
}

export function eventMatches(event: WeekendEvent, weekend: Weekend, filters: Filters): boolean {
  if (filters.category !== "all" && event.category !== filters.category) return false;
  if (filters.kidFriendlyOnly && event.kidFriendly !== "yes") return false;
  if (!matchesPrice(event, filters.price)) return false;
  if (!matchesDistance(event, filters.distance)) return false;
  if (filters.day === "both") return true;
  const date = filters.day === "sat" ? weekend.weekOf : addDays(weekend.weekOf, 1);
  return occursOn(event, date);
}

export function sortForDay(events: readonly WeekendEvent[], date: string | null): WeekendEvent[] {
  return [...events].sort((a, b) => {
    const startA = date ? a.occurrences.find((occurrence) => occurrence.date === date)?.start : null;
    const startB = date ? b.occurrences.find((occurrence) => occurrence.date === date)?.start : null;
    if (!startA && !startB) return a.name.localeCompare(b.name);
    if (!startA) return 1;
    if (!startB) return -1;
    return startA.localeCompare(startB) || a.name.localeCompare(b.name);
  });
}
