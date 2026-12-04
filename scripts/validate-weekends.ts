import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { validateWeekendDir } from "../src/lib/validateRepo";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, "data", "weekends");
const issues = validateWeekendDir(dir);

if (issues.length > 0) {
  for (const issue of issues) {
    console.error(`${issue.file}: ${issue.message}`);
  }
  console.error(`\n${issues.length} problem${issues.length === 1 ? "" : "s"} in data/weekends.`);
  process.exit(1);
}

const index = JSON.parse(readFileSync(join(dir, "index.json"), "utf8")) as { weeks: string[] };
console.log(`Validated ${index.weeks.length} weekend${index.weeks.length === 1 ? "" : "s"} in data/weekends.`);
