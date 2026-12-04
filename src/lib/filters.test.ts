import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { defaultFilters, eventMatches } from "./filters";
import { weekendSchema } from "./schema";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const weekend = weekendSchema.parse(
  JSON.parse(readFileSync(join(root, "data/weekends/2026-12-05.json"), "utf8")),
);

function matching(filters: Partial<typeof defaultFilters>): string[] {
  return weekend.events
    .filter((event) => eventMatches(event, weekend, { ...defaultFilters, ...filters }))
    .map((event) => event.id);
}

describe("event filters", () => {
  it("keeps toddler-friendly events on the strict yes tag", () => {
    expect(matching({ kidFriendlyOnly: true })).toEqual([
      "2026-12-05-merry-little-elm-christmas",
      "2026-12-05-holiday-hangar-hangout",
      "2026-12-05-klyde-warren-tree-lighting",
      "2026-12-05-bethlehem-revisited",
    ]);
  });

  it("treats free and under $20 from the price fields, and hides a missing price", () => {
    expect(matching({ price: "free" })).toEqual([
      "2026-12-05-merry-little-elm-christmas",
      "2026-12-05-dallas-holiday-parade",
      "2026-12-05-klyde-warren-tree-lighting",
      "2026-12-05-bethlehem-revisited",
    ]);
    expect(matching({ price: "under-20" })).toEqual([
      "2026-12-05-merry-little-elm-christmas",
      "2026-12-05-holiday-hangar-hangout",
      "2026-12-05-dallas-holiday-parade",
      "2026-12-05-klyde-warren-tree-lighting",
      "2026-12-05-bethlehem-revisited",
    ]);
  });

  it("filters by Saturday, Sunday, and drive time when that number is known", () => {
    expect(matching({ day: "sat" })).toEqual([
      "2026-12-05-merry-little-elm-christmas",
      "2026-12-05-holiday-hangar-hangout",
      "2026-12-05-dallas-holiday-parade",
      "2026-12-05-dso-muppet-christmas-carol",
      "2026-12-05-alamo-prime-grandscape",
    ]);
    expect(matching({ day: "sun" })).toEqual([
      "2026-12-05-klyde-warren-tree-lighting",
      "2026-12-05-dso-muppet-christmas-carol",
      "2026-12-05-bethlehem-revisited",
    ]);
    expect(matching({ distance: 20 })).toEqual(["2026-12-05-alamo-prime-grandscape"]);
    expect(matching({ distance: 60 }).sort()).toEqual([
      "2026-12-05-alamo-prime-grandscape",
      "2026-12-05-bethlehem-revisited",
    ]);
  });
});
