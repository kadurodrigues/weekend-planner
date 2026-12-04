import { z } from "zod";
import { addDays, isSaturday } from "./dates";
import { chicagoOffset } from "./currentWeekend";

export const categorySchema = z.enum(["holiday", "concerts", "food", "outdoors", "day-trip"]);
export const kidFriendlySchema = z.enum(["yes", "with-caveats", "no", "unknown"]);
export const statusSchema = z.enum(["scheduled", "changed", "moved", "canceled"]);
export const indoorOutdoorSchema = z.enum(["indoor", "outdoor", "either", "unknown"]);

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD");
const hhmm = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Expected 24-hour HH:MM in America/Chicago");

export const occurrenceSchema = z.strictObject({
  date: isoDate,
  start: hhmm.nullable(),
  end: hhmm.nullable(),
  notes: z.string().nullable(),
});

export const priceSchema = z.strictObject({
  isFree: z.boolean().nullable(),
  adultMin: z.number().nonnegative().nullable(),
  adultMax: z.number().nonnegative().nullable(),
  childNote: z.string().nullable(),
  parkingNote: z.string().nullable(),
  display: z.string().min(1),
});

export const locationSchema = z.strictObject({
  name: z.string().min(1).nullable(),
  city: z.string().min(1).nullable(),
  address: z.string().min(1).nullable(),
  lat: z.number().gte(-90).lte(90).nullable(),
  lng: z.number().gte(-180).lte(180).nullable(),
  driveMinutesFromHome: z.number().int().nonnegative().nullable(),
});

export const imageSchema = z.strictObject({
  url: z.url(),
  alt: z.string().min(1),
});

export const eventSchema = z.strictObject({
  id: z.string().min(1),
  name: z.string().min(1),
  category: categorySchema,
  url: z.url().nullable(),
  image: imageSchema.nullable(),
  occurrences: z.array(occurrenceSchema),
  location: locationSchema,
  price: priceSchema.nullable(),
  kidFriendly: kidFriendlySchema,
  kidNotes: z.string().nullable(),
  indoorOutdoor: indoorOutdoorSchema,
  strollerFriendly: z.boolean().nullable(),
  ticketsRequired: z.boolean().nullable(),
  status: statusSchema,
  statusNotes: z.string().nullable(),
  summary: z.string().nullable(),
  tags: z.array(z.string().min(1)),
});

export const weatherDaySchema = z.strictObject({
  date: isoDate,
  label: z.enum(["Saturday", "Sunday"]),
  condition: z.string().min(1),
  highF: z.number().nullable(),
  lowF: z.number().nullable(),
  outdoorRecommended: z.boolean(),
  notes: z.string().nullable(),
});

export const weatherSchema = z.strictObject({
  summary: z.string().min(1),
  source: z.string().nullable(),
  days: z.array(weatherDaySchema).min(1),
});

function issue(ctx: z.core.$RefinementCtx, path: (string | number)[], message: string) {
  ctx.addIssue({ code: "custom", path, message });
}

export const weekendSchema = z
  .strictObject({
    weekOf: isoDate,
    generatedAt: z.iso.datetime({ offset: true }).nullable(),
    timezone: z.literal("America/Chicago"),
    home: z.strictObject({
      city: z.literal("Little Elm"),
      state: z.literal("TX"),
    }),
    weather: weatherSchema.nullable(),
    easyPlan: z.string().min(1).nullable(),
    events: z.array(eventSchema),
  })
  .superRefine((week, ctx) => {
    if (!isSaturday(week.weekOf)) {
      issue(ctx, ["weekOf"], "weekOf must be the Saturday of that weekend (YYYY-MM-DD)");
    }

    const sunday = addDays(week.weekOf, 1);
    const ids = new Set<string>();

    if (week.generatedAt) {
      const offset = week.generatedAt.match(/([+-]\d{2}:\d{2})$/)?.[1];
      const instant = new Date(week.generatedAt);
      if (!offset || Number.isNaN(instant.getTime())) {
        issue(ctx, ["generatedAt"], "generatedAt must be an ISO timestamp with a numeric offset");
      } else {
        const chicago = chicagoOffset(instant);
        if (offset !== chicago) {
          issue(
            ctx,
            ["generatedAt"],
            `offset ${offset} does not match America/Chicago (${chicago}) at that instant`,
          );
        }
      }
      if (!week.weather) {
        issue(ctx, ["weather"], "weather is required when generatedAt is set");
      }
      if (!week.easyPlan) {
        issue(ctx, ["easyPlan"], "easyPlan is required when generatedAt is set");
      }
    }

    if (week.weather) {
      const labels = new Set<string>();
      for (const [index, day] of week.weather.days.entries()) {
        if (labels.has(day.label)) {
          issue(ctx, ["weather", "days", index, "label"], `duplicate ${day.label} weather day`);
        }
        labels.add(day.label);
        const expected = day.label === "Saturday" ? week.weekOf : sunday;
        if (day.date !== expected) {
          issue(
            ctx,
            ["weather", "days", index, "date"],
            `${day.label} date must be ${expected}`,
          );
        }
      }
      if (week.generatedAt && (!labels.has("Saturday") || !labels.has("Sunday"))) {
        issue(ctx, ["weather", "days"], "a Friday publish must include Saturday and Sunday");
      }
    }

    for (const [index, event] of week.events.entries()) {
      if (ids.has(event.id)) {
        issue(ctx, ["events", index, "id"], "duplicate event id");
      }
      ids.add(event.id);

      const idPattern = new RegExp(`^${week.weekOf}-[a-z0-9]+(?:-[a-z0-9]+)*$`);
      if (!idPattern.test(event.id)) {
        issue(
          ctx,
          ["events", index, "id"],
          `id must look like ${week.weekOf}-short-name (lowercase, hyphenated)`,
        );
      }

      if (!event.location.name && !event.location.city) {
        issue(ctx, ["events", index, "location"], "location needs a venue name or a city");
      }

      if (event.url && !/^https?:\/\//.test(event.url)) {
        issue(ctx, ["events", index, "url"], "url must start with http:// or https://");
      }
      if (event.image && !event.image.url.startsWith("https://")) {
        issue(ctx, ["events", index, "image", "url"], "image url must be https");
      }

      if (event.status === "scheduled" && event.statusNotes) {
        issue(ctx, ["events", index, "statusNotes"], "statusNotes must be null when status is scheduled");
      }
      if (event.status !== "scheduled" && !event.statusNotes) {
        issue(ctx, ["events", index, "statusNotes"], "statusNotes is required when status is not scheduled");
      }

      if (event.price) {
        const { isFree, adultMin, adultMax } = event.price;
        if (isFree === true && adultMin != null && adultMin > 0) {
          issue(
            ctx,
            ["events", index, "price", "adultMin"],
            "adultMin must be 0 or null when isFree is true; put paid upgrades in display",
          );
        }
        if (adultMin != null && adultMax != null && adultMax < adultMin) {
          issue(ctx, ["events", index, "price", "adultMax"], "adultMax cannot be less than adultMin");
        }
      }

      for (const [occurrenceIndex, occurrence] of event.occurrences.entries()) {
        if (occurrence.date !== week.weekOf && occurrence.date !== sunday) {
          issue(
            ctx,
            ["events", index, "occurrences", occurrenceIndex, "date"],
            `date must be Saturday ${week.weekOf} or Sunday ${sunday}`,
          );
        }
        if (occurrence.start && occurrence.end && occurrence.start >= occurrence.end) {
          issue(
            ctx,
            ["events", index, "occurrences", occurrenceIndex, "end"],
            "end must be after start",
          );
        }
      }
    }
  });

export const indexSchema = z.strictObject({
  weeks: z.array(isoDate),
});

export type Weekend = z.infer<typeof weekendSchema>;
export type WeekendEvent = Weekend["events"][number];
export type Category = z.infer<typeof categorySchema>;
export type KidFriendly = z.infer<typeof kidFriendlySchema>;
export type WeekendIndex = z.infer<typeof indexSchema>;
