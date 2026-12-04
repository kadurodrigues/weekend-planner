import { Link } from "../router";

export function EmptyState({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: { href: string; label: string };
}) {
  return (
    <div className="rounded-2xl border border-dashed border-line bg-card px-4 py-8">
      <h1 className="font-display text-3xl leading-tight text-ink">{title}</h1>
      <p className="mt-3 text-base leading-relaxed text-muted">{body}</p>
      {action ? (
        <Link
          to={action.href}
          className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-pine px-4 font-semibold text-on-pine"
        >
          {action.label}
        </Link>
      ) : null}
    </div>
  );
}
