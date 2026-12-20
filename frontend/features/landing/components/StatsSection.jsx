import { STATS } from "../data/content";

export default function StatsSection() {
  return (
    <section aria-label="introduce by the numbers" className="px-4 sm:px-6 lg:px-8">
      <dl className="marketing-scroll-reveal mx-auto grid max-w-5xl gap-4 md:grid-cols-3">
        {STATS.map((stat) => (
          <div
            key={stat.label}
            className="flex flex-col items-center gap-3 rounded-card border border-border bg-surface px-6 py-8 text-center shadow-glass-sm dark:border-white/10"
          >
            <dt className="font-heading text-[11px] font-bold uppercase tracking-[0.24em] text-muted">
              {stat.label}
            </dt>
            <dd className="font-heading text-5xl font-semibold tracking-tight text-primary tabular-nums lg:text-6xl">
              {stat.value}
            </dd>
            {stat.unit ? <dd className="text-sm text-muted">{stat.unit}</dd> : null}
          </div>
        ))}
      </dl>
    </section>
  );
}
