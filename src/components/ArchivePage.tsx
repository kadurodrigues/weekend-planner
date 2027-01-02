import { Link } from "../router";
import { formatWeekRange } from "../lib/dates";
import type { Weekend } from "../lib/schema";

export function ArchivePage({ weeks }: { weeks: Weekend[] }) {
  return (
    <div>
      <header>
        <p className="text-sm font-semibold tracking-wide text-pine uppercase">Archive</p>
        <h1 className="mt-1 font-display text-4xl leading-none">Past weekends</h1>
        <p className="mt-3 text-base leading-relaxed text-muted">
          Weekends we've already had, newest first. Open one to look through that list again.
        </p>
      </header>

      {weeks.length === 0 ? (
        <p className="mt-6 rounded-2xl border border-dashed border-line bg-card px-4 py-6 text-base leading-relaxed">
          No past weekends yet. This page fills in after a weekend ends.
        </p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {weeks.map((weekend) => (
            <li key={weekend.weekOf}>
              <Link
                to={`/w/${weekend.weekOf}`}
                className="flex min-h-11 flex-col rounded-2xl border border-line bg-card px-4 py-4"
              >
                <span className="font-display text-2xl leading-tight">{formatWeekRange(weekend.weekOf)}</span>
                <span className="mt-1 text-base">
                  {weekend.events.length === 1
                    ? weekend.events[0].name
                    : `${weekend.events.length} events`}
                </span>
                <span className="mt-1 text-base text-muted">
                  {weekend.weather?.summary ??
                    weekend.events.find((event) => event.summary)?.summary ??
                    "A shorter list from that Friday."}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
