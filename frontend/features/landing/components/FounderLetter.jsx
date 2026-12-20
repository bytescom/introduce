"use client";

import Image from "next/image";
import Reveal from "@/components/ui/Reveal";
import { FOUNDER_LETTER } from "../data/content";

const BODY_TEXT = "font-sans text-base leading-relaxed text-primary/75 sm:text-[17px] sm:leading-[1.75]";

export default function FounderLetter() {
  const { eyebrow, title, intro, paragraphs, pullquote, closing, author, seal } =
    FOUNDER_LETTER;

  return (
    <section
      aria-label={eyebrow}
      className="deferred-section relative min-h-[60vh] flex items-center px-4 sm:px-6 lg:px-8 py-20 sm:py-28 md:py-32 overflow-hidden text-primary"
    >
      <div className="relative z-10 w-full max-w-7xl mx-auto">
        <div className="marketing-scroll-reveal relative mx-auto flex max-w-3xl flex-col gap-5 rounded-card border border-border bg-surface px-6 py-10 shadow-[0_36px_90px_-64px_rgb(40_41_43_/_0.5)] sm:px-12 sm:py-14 md:px-16 dark:border-white/10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-2.5 rounded-[1.25rem] border border-dashed border-primary/10 sm:inset-4"
          />

          <Reveal
            as="span"
            shift={6}
            className="inline-block text-[10px] sm:text-[11px] font-bold tracking-[0.32em] uppercase font-heading text-brand"
          >
            {eyebrow}
          </Reveal>

          <h2 className="editorial-headline flex flex-col items-start text-start text-3xl sm:text-4xl md:text-5xl leading-[1.02] tracking-tight">
            <Reveal as="span" shift={12} fade={false} className="block font-heading font-bold text-primary">
              {title[0]} <em className="font-editorial">{title[1]}</em> {title[2]}
            </Reveal>
          </h2>

          <p className="font-sans text-base text-primary/50 sm:text-lg">{intro}</p>

          <div className="mt-3 h-px w-20 bg-primary/15" />

          <div className="flex flex-col gap-5">
            {paragraphs.map((text) => (
              <p key={text.slice(0, 24)} className={BODY_TEXT}>
                {text}
              </p>
            ))}
            <blockquote cite={FOUNDER_LETTER.cite} className="m-0">
              <p className={BODY_TEXT}>{pullquote}</p>
            </blockquote>
            {closing.map((text) => (
              <p key={text.slice(0, 24)} className={BODY_TEXT}>
                {text}
              </p>
            ))}
          </div>

          <div className="mt-6 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <Image
                src={author.photo}
                alt={author.name}
                width={48}
                height={48}
                className="h-12 w-12 rounded-full object-cover ring-1 ring-primary/10"
              />
              <div>
                <p className="font-heading text-base font-semibold text-primary">
                  <cite className="not-italic">{author.name}</cite>
                </p>
                <p className="font-sans text-sm text-primary/50">{author.role}</p>
              </div>
            </div>

            {/* Round "Founder's letter" stamp */}
            <div
              aria-hidden="true"
              className="hidden h-24 w-24 -rotate-6 items-center justify-center rounded-full border border-primary/15 sm:flex"
            >
              <div className="flex h-[86%] w-[86%] flex-col items-center justify-center gap-1 rounded-full border border-dashed border-primary/15 text-center">
                <span className="font-heading text-[8px] font-bold uppercase tracking-[0.18em] text-primary/30">
                  {seal[0]}
                </span>
                <span className="text-[7px] uppercase tracking-[0.16em] text-primary/25">
                  {seal[1]}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
