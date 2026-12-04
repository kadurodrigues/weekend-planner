import { describe, expect, it } from "vitest";
import {
  chicagoCivilDate,
  isPastWeekend,
  selectCurrentWeekend,
  upcomingWeekendSaturday,
  weekendRelation,
} from "./currentWeekend";

const weeks = [
  { weekOf: "2026-12-05" },
  { weekOf: "2026-11-28" },
  { weekOf: "2026-11-21" },
  { weekOf: "2026-11-14" },
];

describe("upcoming weekend in America/Chicago", () => {
  it("uses the coming Saturday on Friday, including late evening that is already Saturday in UTC", () => {
    const noon = new Date("2026-12-04T18:37:00Z");
    expect(chicagoCivilDate(noon)).toEqual({ iso: "2026-12-04", weekday: "Fri" });
    expect(upcomingWeekendSaturday(noon)).toBe("2026-12-05");
    expect(weekendRelation("2026-12-05", noon)).toBe("current");
    expect(selectCurrentWeekend(weeks, noon)?.weekOf).toBe("2026-12-05");

    const lateFriday = new Date("2026-12-05T05:30:00Z");
    expect(chicagoCivilDate(lateFriday)).toEqual({ iso: "2026-12-04", weekday: "Fri" });
    expect(upcomingWeekendSaturday(lateFriday)).toBe("2026-12-05");
  });

  it("keeps Saturday and Sunday on the same weekend", () => {
    const saturday = new Date("2026-12-05T14:00:00Z");
    expect(chicagoCivilDate(saturday).weekday).toBe("Sat");
    expect(upcomingWeekendSaturday(saturday)).toBe("2026-12-05");

    const lateSunday = new Date("2026-12-07T05:30:00Z");
    expect(chicagoCivilDate(lateSunday)).toEqual({ iso: "2026-12-06", weekday: "Sun" });
    expect(upcomingWeekendSaturday(lateSunday)).toBe("2026-12-05");
    expect(isPastWeekend("2026-12-05", lateSunday)).toBe(false);
    expect(weekendRelation("2026-12-05", lateSunday)).toBe("current");
  });

  it("moves to the next Saturday on Monday and returns null when that file is missing", () => {
    const monday = new Date("2026-12-07T06:30:00Z");
    expect(chicagoCivilDate(monday)).toEqual({ iso: "2026-12-07", weekday: "Mon" });
    expect(upcomingWeekendSaturday(monday)).toBe("2026-12-12");
    expect(selectCurrentWeekend(weeks, monday)).toBeNull();
    expect(isPastWeekend("2026-12-05", monday)).toBe(true);
    expect(weekendRelation("2026-12-05", monday)).toBe("past");
  });

  it("shows an already published upcoming weekend on Monday through Thursday", () => {
    const monday = new Date("2026-11-23T18:00:00Z");
    expect(chicagoCivilDate(monday)).toEqual({ iso: "2026-11-23", weekday: "Mon" });
    expect(upcomingWeekendSaturday(monday)).toBe("2026-11-28");
    expect(selectCurrentWeekend(weeks, monday)?.weekOf).toBe("2026-11-28");
    expect(weekendRelation("2026-11-28", monday)).toBe("upcoming");
    expect(isPastWeekend("2026-11-21", monday)).toBe(true);
  });

  it("follows Central Daylight Time in summer", () => {
    const lateFriday = new Date("2026-07-11T04:30:00Z");
    expect(chicagoCivilDate(lateFriday)).toEqual({ iso: "2026-07-10", weekday: "Fri" });
    expect(upcomingWeekendSaturday(lateFriday)).toBe("2026-07-11");
  });

  it("stays on the pre-change Saturday across the spring-forward Sunday", () => {
    const sundayNight = new Date("2026-03-09T04:00:00Z");
    expect(chicagoCivilDate(sundayNight)).toEqual({ iso: "2026-03-08", weekday: "Sun" });
    expect(upcomingWeekendSaturday(sundayNight)).toBe("2026-03-07");
  });

  it("stays on the pre-change Saturday across the fall-back Sunday", () => {
    const sundayNight = new Date("2026-11-02T05:30:00Z");
    expect(chicagoCivilDate(sundayNight)).toEqual({ iso: "2026-11-01", weekday: "Sun" });
    expect(upcomingWeekendSaturday(sundayNight)).toBe("2026-10-31");
  });
});
