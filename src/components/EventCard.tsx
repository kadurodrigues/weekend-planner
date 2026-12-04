import { useState } from "react";
import { formatMonthDay, weekdayName } from "../lib/dates";
import { formatDrive, formatTimeRange, placeLine } from "../lib/format";
import type { Category, WeekendEvent } from "../lib/schema";

const categoryLabels: Record<Category, string> = {
  holiday: "Holiday",
  concerts: "Concerts",
  food: "Food",
  outdoors: "Outdoors",
  "day-trip": "Day trip",
};

const kidLabels = {
  yes: "Toddler-friendly",
  "with-caveats": "Toddler-OK with caveats",
  no: "Not for the toddler",
} as const;

const settingLabels = {
  indoor: "Indoors",
  outdoor: "Outdoors",
  either: "Indoor or outdoor",
} as const;

const statusLabels = {
  changed: "Changed",
  moved: "Moved",
  canceled: "Canceled",
} as const;

export function EventCard({ event, focusDate }: { event: WeekendEvent; focusDate: string | null }) {
  const occurrence = focusDate
    ? event.occurrences.find((item) => item.date === focusDate)
    : undefined;
  const time = occurrence ? formatTimeRange(occurrence.start, occurrence.end) : null;
  const when = occurrence
    ? [`${weekdayName(occurrence.date)}, ${formatMonthDay(occurrence.date)}`, time].filter(Boolean).join(" · ")
    : "Day not listed";
  const place = placeLine(event.location.name, event.location.city);
  const notes = [event.summary, event.statusNotes, event.kidNotes].filter(
    (note): note is string => Boolean(note),
  );
  const uniqueNotes = notes.filter((note, index) => notes.indexOf(note) === index);
  const others = focusDate ? event.occurrences.filter((item) => item.date !== focusDate) : [];
  const facts = [
    event.kidFriendly === "unknown" ? null : kidLabels[event.kidFriendly],
    event.indoorOutdoor === "unknown" ? null : settingLabels[event.indoorOutdoor],
    event.strollerFriendly == null ? null : event.strollerFriendly ? "Strollers OK" : "Strollers not a fit",
    event.ticketsRequired ? "Tickets required" : null,
  ].filter((fact): fact is string => Boolean(fact));

  const accent =
    event.status === "moved" ? "bg-lake" : event.status === "scheduled" ? null : "bg-clay";
  const [imageFailed, setImageFailed] = useState(false);
  const image = event.image && !imageFailed ? event.image : null;

  return (
    <article
      className={`flex h-full flex-col overflow-hidden rounded-2xl border border-line bg-card ${
        event.status === "canceled" ? "opacity-70" : ""
      }`}
    >
      {image ? (
        <img
          src={image.url}
          alt={image.alt}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="aspect-[16/9] w-full object-cover"
          onError={() => setImageFailed(true)}
        />
      ) : null}
      <div className="flex flex-1">
      {accent ? <div className={`w-1.5 shrink-0 ${accent}`} aria-hidden="true" /> : null}
      <div className="flex min-w-0 flex-1 flex-col p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold tracking-wide text-pine uppercase">
          {categoryLabels[event.category]}
        </p>
        {event.status !== "scheduled" ? (
          <p className="rounded-full bg-chip px-2.5 py-1 text-sm font-semibold text-ink">
            {statusLabels[event.status]}
          </p>
        ) : null}
      </div>
      <h3
        className={`mt-1 text-xl leading-snug font-semibold ${
          event.status === "canceled" ? "line-through" : ""
        }`}
      >
        {event.name}
      </h3>
      <p className="mt-2 text-base leading-snug">{when}</p>
      {occurrence?.notes ? <p className="mt-1 text-base leading-snug text-muted">{occurrence.notes}</p> : null}
      {others.map((item) => {
        const otherTime = formatTimeRange(item.start, item.end);
        return (
          <p key={`${item.date}-${item.start ?? ""}`} className="mt-1 text-base text-muted">
            Also {weekdayName(item.date)}
            {otherTime ? `, ${otherTime}` : ""}
          </p>
        );
      })}
      {place ? <p className="mt-2 text-base">{place}</p> : null}
      <p className={`mt-1 text-base ${event.price ? "font-semibold" : "text-muted"}`}>
        {event.price ? event.price.display : "Price not listed"}
      </p>
      {event.location.driveMinutesFromHome != null ? (
        <p className="mt-1 text-base">{formatDrive(event.location.driveMinutesFromHome)}</p>
      ) : null}
      {facts.length ? <p className="mt-2 text-base leading-snug text-muted">{facts.join(" · ")}</p> : null}
      {uniqueNotes.map((note) => (
        <p key={note} className="mt-2 text-base leading-relaxed">
          {note}
        </p>
      ))}
      {event.url ? (
        <div className="mt-auto pt-4">
          <a
            href={event.url}
            target="_blank"
            rel="noreferrer"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-pine px-4 font-semibold text-on-pine"
          >
            Open event page
          </a>
        </div>
      ) : null}
      </div>
      </div>
    </article>
  );
}
