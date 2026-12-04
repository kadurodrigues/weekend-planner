import indexJson from "../../data/weekends/index.json";
import type { Weekend, WeekendIndex } from "../lib/schema";

const files = import.meta.glob("../../data/weekends/20*.json", {
  eager: true,
  import: "default",
}) as Record<string, Weekend>;

const index = indexJson as WeekendIndex;
const byWeek = new Map(Object.values(files).map((weekend) => [weekend.weekOf, weekend]));

export const weekends: Weekend[] = index.weeks.map((weekOf) => {
  const weekend = byWeek.get(weekOf);
  if (!weekend) {
    throw new Error(`Index lists ${weekOf} but that weekend file was not bundled.`);
  }
  return weekend;
});

if (byWeek.size !== weekends.length) {
  throw new Error("A weekend file is missing from data/weekends/index.json.");
}
