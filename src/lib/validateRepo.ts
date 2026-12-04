import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { isSaturday } from "./dates";
import { indexSchema, weekendSchema, type Weekend } from "./schema";

export type ValidationIssue = { file: string; message: string };

function formatZodError(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.length ? issue.path.join(".") : "(root)";
    return `${path}: ${issue.message}`;
  });
}

function readJson(filePath: string): unknown {
  return JSON.parse(readFileSync(filePath, "utf8")) as unknown;
}

export function validateWeekendDir(dir: string): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  const parsed = new Map<string, Weekend>();

  let indexWeeks: string[] = [];
  try {
    const indexResult = indexSchema.safeParse(readJson(join(dir, "index.json")));
    if (!indexResult.success) {
      for (const message of formatZodError(indexResult.error)) {
        issues.push({ file: "index.json", message });
      }
    } else {
      indexWeeks = indexResult.data.weeks;
      if (new Set(indexWeeks).size !== indexWeeks.length) {
        issues.push({ file: "index.json", message: "weeks contains a duplicate date" });
      }
      const newestFirst = [...indexWeeks].sort((a, b) => (a < b ? 1 : a > b ? -1 : 0));
      if (newestFirst.some((week, index) => week !== indexWeeks[index])) {
        issues.push({
          file: "index.json",
          message: "weeks must be listed newest first",
        });
      }
      for (const week of indexWeeks) {
        if (!isSaturday(week)) {
          issues.push({ file: "index.json", message: `${week} is not a Saturday` });
        }
      }
    }
  } catch (error) {
    issues.push({
      file: "index.json",
      message: error instanceof Error ? error.message : "Could not read index.json",
    });
  }

  let filenames: string[];
  try {
    filenames = readdirSync(dir)
      .filter((name) => name.endsWith(".json") && name !== "index.json")
      .sort();
  } catch (error) {
    issues.push({
      file: dir,
      message: error instanceof Error ? error.message : "Could not read the weekends directory",
    });
    return issues;
  }

  const fileWeeks = filenames.map((name) => name.slice(0, -".json".length));
  const indexSet = new Set(indexWeeks);
  const fileSet = new Set(fileWeeks);

  for (const week of fileWeeks) {
    if (!indexSet.has(week)) {
      issues.push({ file: `${week}.json`, message: "file is missing from index.json weeks" });
    }
  }
  for (const week of indexWeeks) {
    if (!fileSet.has(week)) {
      issues.push({ file: "index.json", message: `${week} has no data/weekends/${week}.json file` });
    }
  }

  for (const name of filenames) {
    const weekFromName = name.slice(0, -".json".length);
    try {
      const result = weekendSchema.safeParse(readJson(join(dir, name)));
      if (!result.success) {
        for (const message of formatZodError(result.error)) {
          issues.push({ file: name, message });
        }
        continue;
      }
      parsed.set(result.data.weekOf, result.data);
      if (result.data.weekOf !== weekFromName) {
        issues.push({
          file: name,
          message: `weekOf is ${result.data.weekOf} but the filename is ${name}`,
        });
      }
    } catch (error) {
      issues.push({
        file: name,
        message: error instanceof Error ? error.message : "Could not read file",
      });
    }
  }

  const newest = indexWeeks[0];
  if (newest) {
    const weekend = parsed.get(newest);
    if (weekend && weekend.generatedAt == null) {
      issues.push({
        file: `${newest}.json`,
        message:
          "the newest week is the latest publish and must set generatedAt (which also requires weather and easyPlan). Nulls are only for older weeks whose roundup lacked those fields",
      });
    }
  }

  const seenIds = new Set<string>();
  for (const weekend of parsed.values()) {
    for (const event of weekend.events) {
      if (seenIds.has(event.id)) {
        issues.push({ file: `${weekend.weekOf}.json`, message: `duplicate event id ${event.id}` });
      }
      seenIds.add(event.id);
    }
  }

  return issues;
}
