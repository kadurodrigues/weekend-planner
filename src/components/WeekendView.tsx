import { useState } from "react";
import { EventCard } from "./EventCard";
import { FilterBar } from "./FilterBar";
import { Link } from "../router";
import { addDays, formatMonthDay, formatWeekShort, formatYear, weekdayName } from "../lib/dates";
import { defaultFilters, eventMatches, occursOn, sortForDay, type Filters } from "../lib/filters";
import { cx, formatListedDay } from "../lib/format";
import type { Weekend, WeekendEvent } from "../lib/schema";
import type { WeekendRelation } from "../lib/currentWeekend";

const kickers: Record<WeekendRelation, string> = {
  current: "This weekend",
  upcoming: "Upcoming weekend",
  past: "Past weekend",
  later: "Later weekend",
};

export function WeekendView({ weekend, relation }: { weekend: Weekend; relation: WeekendRelation }) {
  const [filters, setFilters] = useState<Filters>(defaultFilters);
  const saturday = weekend.weekOf;
  const sunday = addDays(saturday, 1);
  const visible = weekend.events.filter((event) => eventMatches(event, weekend, filters));
  const groups = groupEvents(visible, filters, saturday, sunday);

  return (
    <div className="flex flex-col gap-4">
      {relation === "past" ? (
        <p className="rounded-xl bg-chip px-3 py-3 text-base leading-snug">
          This weekend has passed.{" "}
          <Link to="/archive" className="font-semibold text-lake underline decoration-lake/40 underline-offset-2">
            All past weekends
          </Link>
        </p>
      ) : null}
      {relation === "upcoming" ? (
        <p className="rounded-xl bg-chip px-3 py-3 text-base leading-snug">
          The Friday roundup usually lands around noon CT. This list is already saved.
        </p>
      ) : null}

      <header>
        <p className="text-sm font-semibold tracking-wide text-pine uppercase">{kickers[relation]}</p>
        <h1 className="mt-1 font-display text-4xl leading-none text-ink">{formatWeekShort(saturday)}</h1>
        <p className="mt-2 text-base text-muted">
          {formatYear(saturday)} · times in CT
        </p>
        {weekend.generatedAt ? (
          <p className="mt-1 text-base text-muted">Listed {formatListedDay(weekend.generatedAt)}</p>
        ) : (
          <p className="mt-1 text-base text-muted">From that Friday's note. A few details weren't included.</p>
        )}
      </header>

      {weekend.weather ? (
        <section aria-labelledby="weather-heading" className="rounded-2xl border border-line bg-card p-4">
          <h2 id="weather-heading" className="text-sm font-semibold tracking-wide text-pine uppercase">
            Weather
          </h2>
          <div className="mt-3 grid grid-cols-2 gap-2">
            {[...weekend.weather.days]
              .sort((a, b) => a.date.localeCompare(b.date))
              .map((day) => (
                <div
                  key={day.date}
                  className={cx(
                    "rounded-xl px-3 py-3",
                    day.outdoorRecommended ? "bg-chip" : "border border-clay bg-clay/10",
                  )}
                >
                  <p className="text-sm font-semibold tracking-wide uppercase">{day.label}</p>
                  <p
                    className={cx(
                      "mt-2 text-base leading-snug font-semibold",
                      day.outdoorRecommended ? "" : "text-clay",
                    )}
                  >
                    {day.outdoorRecommended ? "Good to be outside" : "Plan indoor time"}
                  </p>
                  {day.notes ? <p className="mt-1 text-base leading-snug">{day.notes}</p> : null}
                  <p className="mt-2 text-sm leading-snug text-muted capitalize">
                    {day.condition}
                    {day.highF != null ? ` · ${Math.round(day.highF)}°` : ""}
                    {day.lowF != null ? ` · low ${Math.round(day.lowF)}°` : ""}
                  </p>
                </div>
              ))}
          </div>
          <p className="mt-3 text-base leading-relaxed">{weekend.weather.summary}</p>
          {weekend.weather.source ? (
            <p className="mt-2 text-sm text-muted">Source: {weekend.weather.source}</p>
          ) : null}
        </section>
      ) : (
        <p className="rounded-2xl border border-line bg-card px-4 py-3 text-base text-muted">
          No forecast with this one.
        </p>
      )}

      {weekend.easyPlan ? (
        <section aria-labelledby="easy-plan-heading" className="flex overflow-hidden rounded-2xl border border-line bg-card">
          <div className="w-1.5 shrink-0 bg-pine" aria-hidden="true" />
          <div className="px-4 py-4">
            <h2 id="easy-plan-heading" className="text-sm font-semibold tracking-wide text-pine uppercase">
              Easy plan
            </h2>
            <p className="mt-2 text-base leading-relaxed">{weekend.easyPlan}</p>
            <p className="mt-2 text-base leading-snug text-muted">
              If a stop here doesn't have a card below, it was only mentioned in the plan.
            </p>
          </div>
        </section>
      ) : (
        <p className="rounded-2xl border border-line bg-card px-4 py-3 text-base text-muted">
          No easy plan with this one.
        </p>
      )}

      <FilterBar weekend={weekend} filters={filters} onChange={setFilters} matchCount={visible.length} />

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-card px-4 py-6">
          <p className="text-base leading-relaxed">Nothing matches these filters.</p>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {groups.map((group) => (
            <section key={group.id} aria-labelledby={`${group.id}-heading`} className="scroll-mt-16">
              <h2 id={`${group.id}-heading`} className="scroll-mt-16 font-display text-2xl leading-none">
                {group.label}
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                {group.events.map((event) => (
                  <EventCard key={`${group.id}-${event.id}`} event={event} focusDate={group.date} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function groupEvents(
  events: WeekendEvent[],
  filters: Filters,
  saturday: string,
  sunday: string,
): { id: string; label: string; date: string | null; events: WeekendEvent[] }[] {
  if (filters.day === "sat") {
    return [{ id: "sat", label: dayLabel(saturday), date: saturday, events: sortForDay(events, saturday) }];
  }
  if (filters.day === "sun") {
    return [{ id: "sun", label: dayLabel(sunday), date: sunday, events: sortForDay(events, sunday) }];
  }
  return [
    {
      id: "sat",
      label: dayLabel(saturday),
      date: saturday,
      events: sortForDay(
        events.filter((event) => occursOn(event, saturday)),
        saturday,
      ),
    },
    {
      id: "sun",
      label: dayLabel(sunday),
      date: sunday,
      events: sortForDay(
        events.filter((event) => occursOn(event, sunday)),
        sunday,
      ),
    },
    {
      id: "unscheduled",
      label: "Day not listed",
      date: null,
      events: sortForDay(
        events.filter((event) => event.occurrences.length === 0),
        null,
      ),
    },
  ].filter((group) => group.events.length > 0);
}

function dayLabel(iso: string): string {
  return `${weekdayName(iso)}, ${formatMonthDay(iso)}`;
}
