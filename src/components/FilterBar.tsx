import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Category, Weekend } from "../lib/schema";
import { defaultFilters, type Filters } from "../lib/filters";
import { cx } from "../lib/format";

const categoryLabels: Record<Category, string> = {
  holiday: "Holiday",
  concerts: "Concerts",
  food: "Food",
  outdoors: "Outdoors",
  "day-trip": "Day trip",
};

const categoryOrder: Category[] = ["holiday", "concerts", "food", "outdoors", "day-trip"];

export function FilterBar({
  weekend,
  filters,
  onChange,
  matchCount,
}: {
  weekend: Weekend;
  filters: Filters;
  onChange: (next: Filters) => void;
  matchCount: number;
}) {
  const categories = categoryOrder.filter((category) =>
    weekend.events.some((event) => event.category === category),
  );
  const hasDistance = weekend.events.some((event) => event.location.driveMinutesFromHome != null);
  const filtered =
    filters.day !== "both" ||
    filters.category !== "all" ||
    filters.kidFriendlyOnly ||
    filters.price !== "any" ||
    filters.distance !== "any";
  const wide = useWideScreen();
  const [open, setOpen] = useState(false);
  const expanded = wide || open;
  const countLabel = `${matchCount} of ${weekend.events.length} events`;

  return (
    <>
      <div
        className={cx(
          "-mx-4 border-b border-line bg-paper/95 px-4 backdrop-blur-sm md:-mx-8 md:px-8",
          wide ? "py-2 md:static" : "sticky top-0 z-10",
        )}
      >
        {wide ? (
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-sm font-semibold tracking-wide text-pine uppercase">Filters</h2>
            <div className="flex items-center gap-3 text-sm text-muted">
              <span>{countLabel}</span>
              {filtered ? <ClearButton onClick={() => onChange(defaultFilters)} /> : null}
            </div>
          </div>
        ) : (
          <button
            type="button"
            aria-expanded={open}
            onClick={() => setOpen((current) => !current)}
            className="flex min-h-11 w-full items-center justify-between gap-3 text-left"
          >
            <span className="text-base font-semibold">
              Filters · {countLabel}
            </span>
            <span className="text-base font-semibold text-lake">{open ? "Hide" : "Show"}</span>
          </button>
        )}
      </div>

      {expanded ? (
        <div className="flex flex-col gap-1.5 py-3">
          {!wide && filtered ? (
            <div className="flex justify-end">
              <ClearButton onClick={() => onChange(defaultFilters)} />
            </div>
          ) : null}
          <Segmented
            label="Day"
            value={filters.day}
            options={[
              { value: "both", label: "Sat & Sun" },
              { value: "sat", label: "Sat" },
              { value: "sun", label: "Sun" },
            ]}
            onChange={(day) => onChange({ ...filters, day })}
          />
          <div className="flex flex-wrap gap-1.5">
            <Segmented
              label="Category"
              value={filters.category}
              options={[
                { value: "all" as const, label: "All" },
                ...categories.map((category) => ({ value: category, label: categoryLabels[category] })),
              ]}
              onChange={(category) => onChange({ ...filters, category })}
            />
            <button
              type="button"
              aria-pressed={filters.kidFriendlyOnly}
              onClick={() => onChange({ ...filters, kidFriendlyOnly: !filters.kidFriendlyOnly })}
              className={cx(
                "min-h-11 rounded-full px-3 text-base",
                filters.kidFriendlyOnly ? "bg-chip-on font-semibold text-on-pine" : "bg-chip font-medium text-ink",
              )}
            >
              Toddler-friendly
            </button>
          </div>
          <Segmented
            label="Price"
            value={filters.price}
            options={[
              { value: "any", label: "Any price" },
              { value: "free", label: "Free" },
              { value: "under-20", label: "Under $20" },
            ]}
            onChange={(price) => onChange({ ...filters, price })}
          />
          {hasDistance ? (
            <Segmented
              label="Drive from Little Elm"
              value={filters.distance}
              options={[
                { value: "any", label: "Any drive" },
                { value: 20, label: "≤20 min" },
                { value: 40, label: "≤40 min" },
                { value: 60, label: "≤60 min" },
              ]}
              onChange={(distance) => onChange({ ...filters, distance })}
            />
          ) : null}
          {filters.distance !== "any" ? (
            <p className="text-sm leading-snug text-muted">Hides events with no drive time.</p>
          ) : null}
          {filters.price !== "any" ? (
            <p className="text-sm leading-snug text-muted">Hides events with no price.</p>
          ) : null}
        </div>
      ) : null}
    </>
  );
}

function ClearButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="min-h-11 font-semibold text-lake underline decoration-lake/40 underline-offset-2"
    >
      Clear
    </button>
  );
}

function useWideScreen(): boolean {
  const [wide, setWide] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches,
  );
  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    const update = () => setWide(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return wide;
}

function Segmented<T extends string | number>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const selected = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  const move = (event: KeyboardEvent<HTMLDivElement>, delta: number) => {
    event.preventDefault();
    const next = (selected + delta + options.length) % options.length;
    onChange(options[next].value);
    refs.current[next]?.focus();
  };

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="flex flex-wrap gap-1.5"
      onKeyDown={(event) => {
        if (event.key === "ArrowRight" || event.key === "ArrowDown") move(event, 1);
        if (event.key === "ArrowLeft" || event.key === "ArrowUp") move(event, -1);
      }}
    >
      {options.map((option, index) => {
        const checked = option.value === value;
        return (
          <button
            key={String(option.value)}
            ref={(node) => {
              refs.current[index] = node;
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={cx(
              "min-h-11 rounded-full px-3 text-base",
              checked ? "bg-chip-on font-semibold text-on-pine" : "bg-chip font-medium text-ink",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
