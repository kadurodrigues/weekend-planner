import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { toJSONSchema } from "zod";
import { indexSchema, weekendSchema } from "./schema";
import { validateWeekendDir } from "./validateRepo";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const dataDir = join(root, "data", "weekends");

function loadWeek(weekOf: string): Record<string, unknown> {
  return JSON.parse(readFileSync(join(dataDir, `${weekOf}.json`), "utf8")) as Record<string, unknown>;
}

describe("weekend files", () => {
  it("validates the published data directory", () => {
    expect(validateWeekendDir(dataDir)).toEqual([]);
  });

  it("matches the documented JSON Schema files", () => {
    expect(toJSONSchema(weekendSchema)).toEqual(
      JSON.parse(readFileSync(join(root, "schema/weekend.schema.json"), "utf8")),
    );
    expect(toJSONSchema(indexSchema)).toEqual(
      JSON.parse(readFileSync(join(root, "schema/index.schema.json"), "utf8")),
    );
  });

  it("uses an organizer image only when the event page published one", () => {
    const current = weekendSchema.parse(loadWeek("2026-12-05"));
    const images = Object.fromEntries(current.events.map((event) => [event.id, event.image?.url ?? null]));
    expect(images["2026-12-05-merry-little-elm-christmas"]).toMatch(/^https:\/\//);
    expect(images["2026-12-05-dso-muppet-christmas-carol"]).toMatch(/^https:\/\//);
    expect(images["2026-12-05-alamo-prime-grandscape"]).toBeNull();
    expect(weekendSchema.parse(loadWeek("2026-11-14")).events[0].image).toBeNull();
    expect(weekendSchema.parse(loadWeek("2026-11-21")).events[0].image).toBeNull();
    expect(weekendSchema.parse(loadWeek("2026-11-28")).events[0].image).toBeNull();
  });

  it("keeps only the events named in the source roundups", () => {
    const names = (weekOf: string) => {
      const parsed = weekendSchema.parse(loadWeek(weekOf));
      return parsed.events.map((event) => event.name);
    };
    expect(names("2026-12-05")).toEqual([
      "A Merry Little Elm Christmas",
      "Holiday Hangar Hangout at the National Aviation Education Center",
      "Dallas Holiday Parade",
      "Klyde Warren Park Mayor's Tree Lighting",
      "DSO: The Muppet Christmas Carol in Concert",
      "Alamo Prime Steakhouse at Grandscape",
      "Bethlehem Revisited in Waxahachie",
    ]);
    expect(names("2026-11-28")).toEqual(["Santa's Christmas Market"]);
    expect(names("2026-11-21")).toEqual(["Southlake Tree Lighting"]);
    expect(names("2026-11-14")).toEqual(["Trains at NorthPark"]);
  });

  it("rejects a category outside the enum", () => {
    const week = loadWeek("2026-11-21");
    const events = week.events as Array<Record<string, unknown>>;
    events[0].category = "sports";
    expect(weekendSchema.safeParse(week).success).toBe(false);
  });

  it("rejects a generatedAt offset that is not America/Chicago", () => {
    const week = loadWeek("2026-12-05");
    week.generatedAt = "2026-12-04T18:37:00Z";
    const parsed = weekendSchema.safeParse(week);
    expect(parsed.success).toBe(false);
  });

  it("rejects a weekOf that is not Saturday", () => {
    const week = loadWeek("2026-11-14");
    week.weekOf = "2026-11-13";
    const events = week.events as Array<Record<string, unknown>>;
    events[0].id = "2026-11-13-trains-at-northpark";
    expect(weekendSchema.safeParse(week).success).toBe(false);
  });

  it("rejects unknown keys", () => {
    const week = loadWeek("2026-11-14");
    week.note = "extra";
    expect(weekendSchema.safeParse(week).success).toBe(false);
  });

  it("requires weather and an easy plan when generatedAt is set", () => {
    const week = loadWeek("2026-12-05");
    week.weather = null;
    week.easyPlan = null;
    const parsed = weekendSchema.safeParse(week);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const paths = parsed.error.issues.map((issue) => issue.path.join("."));
      expect(paths).toContain("weather");
      expect(paths).toContain("easyPlan");
    }
  });

  it("requires the newest indexed week to be a full publish", () => {
    const dir = mkdtempSync(join(tmpdir(), "weekends-"));
    try {
      cpSync(dataDir, dir, { recursive: true });
      const index = JSON.parse(readFileSync(join(dir, "index.json"), "utf8")) as { weeks: string[] };
      const newest = index.weeks[0];
      const file = join(dir, `${newest}.json`);
      const json = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
      json.generatedAt = null;
      json.weather = null;
      json.easyPlan = null;
      writeFileSync(file, JSON.stringify(json));
      const issues = validateWeekendDir(dir);
      expect(issues.some((issue) => issue.file === `${newest}.json` && /newest week/.test(issue.message))).toBe(
        true,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
