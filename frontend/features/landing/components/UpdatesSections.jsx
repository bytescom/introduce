"use client";

import Image from "next/image";
import { ArrowRight } from "lucide-react";
import Reveal from "@/components/ui/Reveal";
import { BLOG, CHANGELOG } from "../data/content";

const EYEBROW =
  "inline-block text-[10px] sm:text-[11px] font-bold tracking-[0.32em] uppercase font-heading text-brand";

const SECTION =
  "deferred-section relative min-h-[60vh] flex items-center px-4 sm:px-6 lg:px-8 py-20 sm:py-28 md:py-32 overflow-hidden text-primary";

function SectionHeader({ eyebrow, title, linkLabel, href, linkClassName = "" }) {
  return (
    <div className="mx-auto mb-10 flex max-w-5xl flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="flex flex-col gap-3">
        <Reveal as="span" shift={6} className={EYEBROW}>
          {eyebrow}
        </Reveal>
        <h2 className="font-heading text-3xl font-bold tracking-tight text-primary sm:text-4xl">
          {title}
        </h2>
      </div>
      <a
        className={`inline-flex min-h-11 items-center gap-2 self-start font-heading text-sm font-semibold text-primary transition-colors hover:text-brand sm:self-auto ${linkClassName}`}
        href={href}
      >
        {linkLabel}
        <ArrowRight size={24} className="h-4 w-4" />
      </a>
    </div>
  );
}

export function BlogSection() {
  return (
    <section id="blog" aria-label={BLOG.eyebrow} className={SECTION}>
      <div className="relative z-10 w-full max-w-7xl mx-auto">
        <SectionHeader
          eyebrow={BLOG.eyebrow}
          title={BLOG.title}
          linkLabel={BLOG.linkLabel}
          href={BLOG.href}
        />

        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-6 md:grid-cols-3">
          {BLOG.posts.map((post, i) => (
            <Reveal key={post.href} shift={16} delay={i * 90}>
              <a className="group block h-full" href={post.href}>
                <article className="glass-card flex h-full flex-col overflow-hidden rounded-2xl transition-[box-shadow,transform] duration-300 ease-out group-hover:-translate-y-0.5">
                  <div className="relative aspect-[16/10] overflow-hidden bg-ui-gray/30">
                    <Image
                      alt={post.title}
                      fill
                      loading="lazy"
                      sizes="(max-width: 768px) 100vw, 384px"
                      src={post.cover}
                      className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                    />
                    <div className="absolute inset-x-0 bottom-0 h-px bg-ui-gray/50" />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <time
                      dateTime={post.date}
                      className="text-xs uppercase tracking-wider text-primary/45 tabular-nums"
                    >
                      {post.dateLabel}
                    </time>
                    <h3 className="mt-3 font-heading text-xl font-bold leading-[1.25] tracking-tight text-primary transition-colors duration-300 group-hover:text-primary/70">
                      {post.title}
                    </h3>
                    <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-primary/55">
                      {post.excerpt}
                    </p>
                  </div>
                </article>
              </a>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ChangelogSection() {
  return (
    <section id="changelog" aria-label={CHANGELOG.eyebrow} className={SECTION}>
      <div className="relative z-10 w-full max-w-7xl mx-auto">
        <SectionHeader
          eyebrow={CHANGELOG.eyebrow}
          title={CHANGELOG.title}
          linkLabel={CHANGELOG.linkLabel}
          href={CHANGELOG.href}
          linkClassName="shrink-0 whitespace-nowrap"
        />

        <ol className="mx-auto max-w-5xl border-t border-border">
          {CHANGELOG.entries.map((entry, i) => (
            <li key={entry.href} className="border-b border-border">
              <Reveal shift={16} delay={i * 90}>
                <a
                  className="group grid gap-2 py-6 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-8"
                  href={entry.href}
                >
                  <time
                    dateTime={entry.date}
                    className="pt-1 font-heading text-sm text-primary/45 tabular-nums"
                  >
                    {entry.dateLabel}
                  </time>
                  <div className="min-w-0">
                    <h3 className="font-heading text-xl font-bold leading-snug tracking-tight text-primary transition-colors duration-200 group-hover:text-brand">
                      {entry.title}
                    </h3>
                    <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-primary/55">
                      {entry.summary}
                    </p>
                  </div>
                </a>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
