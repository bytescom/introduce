import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
      <p className="font-heading text-[11px] font-bold uppercase tracking-[0.32em] text-brand">
        404
      </p>
      <h1 className="text-3xl font-bold tracking-tight text-primary sm:text-4xl">
        This page isn’t part of the build
      </h1>
      <p className="max-w-md text-sm leading-relaxed text-primary/60">
        The home page and the dashboard exist. Links to pricing, the showcase,
        the blog and other sections point at routes that haven’t been built.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          className="interactive-control inline-flex h-10 items-center rounded-full bg-ink px-6 text-sm font-medium text-on-ink dark:ring-1 dark:ring-white/10"
          href="/"
        >
          Back to the home page
        </Link>
        <Link
          className="interactive-control inline-flex h-10 items-center rounded-full border border-primary/15 bg-surface px-6 text-sm font-medium text-primary dark:ring-1 dark:ring-white/10"
          href="/projects"
        >
          Open the dashboard
        </Link>
      </div>
    </div>
  );
}
