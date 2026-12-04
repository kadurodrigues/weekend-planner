import { useEffect, useState } from "react";
import { ArchivePage } from "./components/ArchivePage";
import { EmptyState } from "./components/EmptyState";
import { WeekendView } from "./components/WeekendView";
import { weekends } from "./data/weekends";
import { formatWeekShort } from "./lib/dates";
import { pastWeekends, selectCurrentWeekend, upcomingWeekendSaturday, weekendRelation } from "./lib/currentWeekend";
import { Link, useRouter } from "./router";

export function App() {
  const { path } = useRouter();
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const update = () => setNow(new Date());
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  useEffect(() => {
    const weekendMatch = path.match(/^\/w\/(\d{4}-\d{2}-\d{2})$/);
    const weekend = weekendMatch ? weekends.find((week) => week.weekOf === weekendMatch[1]) : null;
    const current = selectCurrentWeekend(weekends, now);
    if (path === "/archive") document.title = "Archive · Weekend Planner";
    else if (weekend) document.title = `${formatWeekShort(weekend.weekOf)} · Weekend Planner`;
    else if (path === "/" && current) document.title = `${formatWeekShort(current.weekOf)} · Weekend Planner`;
    else document.title = "Weekend Planner";
  }, [path, now]);

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <div className="h-1.5 bg-pine" aria-hidden="true" />
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <div className="mx-auto flex w-full max-w-5xl flex-col px-4 pt-[max(0.75rem,env(safe-area-inset-top))] md:px-8">
        <header className="flex items-center justify-between gap-3 py-2">
          <Link to="/" className="min-h-11 py-2">
            <span className="block font-display text-xl leading-none text-pine">Weekend Planner</span>
            <span className="mt-1 block text-sm text-muted">Little Elm, TX</span>
          </Link>
          <nav aria-label="Sections">
            {path === "/" ? (
              <Link to="/archive" className="inline-flex min-h-11 items-center font-semibold text-lake">
                Archive
              </Link>
            ) : (
              <Link to="/" className="inline-flex min-h-11 items-center font-semibold text-lake">
                This weekend
              </Link>
            )}
          </nav>
        </header>
        <main id="content" className="pb-[max(2.5rem,env(safe-area-inset-bottom))]">
          <Page path={path} now={now} />
        </main>
      </div>
    </div>
  );
}

function Page({ path, now }: { path: string; now: Date }) {
  if (path === "/") {
    const current = selectCurrentWeekend(weekends, now);
    if (!current) {
      const saturday = upcomingWeekendSaturday(now);
      const hasArchive = pastWeekends(weekends, now).length > 0;
      return (
        <EmptyState
          title="No list for this weekend yet"
          body={`Waiting on the ${formatWeekShort(saturday)} list. The Friday roundup usually lands around noon CT. Weather, an easy plan, and the events show up here once that file is published.`}
          action={hasArchive ? { href: "/archive", label: "Browse past weekends" } : undefined}
        />
      );
    }
    return <WeekendView weekend={current} relation={weekendRelation(current.weekOf, now)} />;
  }

  if (path === "/archive") {
    return <ArchivePage weeks={pastWeekends(weekends, now)} />;
  }

  const match = path.match(/^\/w\/(\d{4}-\d{2}-\d{2})$/);
  if (match) {
    const weekend = weekends.find((week) => week.weekOf === match[1]);
    if (!weekend) {
      return (
        <EmptyState
          title="That weekend isn't saved"
          body="The archive only has weekends the Friday roundup already published."
          action={{ href: "/archive", label: "Back to the archive" }}
        />
      );
    }
    return <WeekendView weekend={weekend} relation={weekendRelation(weekend.weekOf, now)} />;
  }

  return (
    <EmptyState
      title="That page isn't here"
      body="The planner only has this weekend and the archive."
      action={{ href: "/", label: "This weekend" }}
    />
  );
}
