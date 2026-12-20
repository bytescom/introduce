"use client";

import { cn } from "@/lib/cn";
import { pad } from "../data/pipeline";
import { inkFor } from "./SourceCards";
import styles from "../studio.module.css";

const clamp01 = (value) => Math.min(1, Math.max(0, value));
/** How far through a run from `start` that lasts `length`. */
const phase = (time, start, length) => clamp01((time - start) / length);
const easeOut = (value) => 1 - Math.pow(1 - value, 3);
/** Ease-out with a small overshoot, for things that land. */
const easeBack = (value) => 1 + 2.70158 * Math.pow(value - 1, 3) + 1.70158 * Math.pow(value - 1, 2);

/**
 * A motion-graphics video in three sections: the headline rises, a card from
 * the product lands, then the mark and call to action. Sizes are relative to
 * the canvas, so the same composition fills any aspect ratio.
 */
export function MotionComposition({ canvas, mark, brandName, logo, sections, time }) {
  const [first, second, third] = sections.map((section) =>
    phase(time, section.start, section.seconds),
  );
  const drift = easeOut(phase(time, 0, 1.4));
  const offsets = [];
  let count = 0;
  canvas.headline.forEach((line) => {
    offsets.push(count);
    count += line.split(" ").length;
  });

  const sub = easeOut(phase(first, 0.04 + 0.085 * count + 0.2, 0.24));
  const headOut = easeOut(phase(second, 0, 0.12));
  const flash = second > 0 ? 1 - phase(second, 0, 0.14) : 0;

  const cardIn = easeBack(phase(second, 0.03, 0.3));
  const cardOut = easeOut(phase(third, 0, 0.14));
  const cardOpacity = easeOut(phase(second, 0.03, 0.14));

  const markIn = easeBack(phase(third, 0.08, 0.36));
  const nameIn = easeOut(phase(third, 0.3, 0.2));
  const ctaIn = easeBack(phase(third, 0.46, 0.24));
  const shine = phase(third, 0.64, 0.3);

  return (
    <>
      <div
        className={styles.lattice}
        style={{
          "--dot": canvas.dot,
          backgroundPosition: `${drift * 5.5}cqh ${drift * 5.5}cqh`,
        }}
      />

      {flash > 0 ? (
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle at 50% 55%, ${canvas.accent}80, transparent 62%)`,
            opacity: flash * 0.55,
          }}
        />
      ) : null}

      {/* Section 1: the headline rises a word at a time */}
      <div
        className="absolute inset-0 flex flex-col items-center justify-center px-[6cqw]"
        style={{ opacity: 1 - headOut, transform: `translateY(${-8 * headOut}cqh)` }}
      >
        {canvas.headline.map((line, at) => (
          <span
            key={line}
            className={cn(styles.clipText, "block text-center font-bold leading-[1.1] tracking-[-0.03em]")}
            style={{ color: canvas.ink, fontSize: "min(10.5cqh, 9.5cqw)" }}
          >
            {line.split(" ").map((word, index) => {
              const rise = easeOut(phase(first, 0.04 + 0.085 * (offsets[at] + index), 0.2));
              return (
                <span
                  key={word + index}
                  className="inline-block will-change-transform"
                  style={{ transform: `translateY(${(1 - rise) * 115}%)`, marginRight: "0.24em" }}
                >
                  {word}
                </span>
              );
            })}
          </span>
        ))}
        <p
          className="mt-[2.2cqh] text-center"
          style={{
            color: canvas.ink,
            opacity: sub,
            transform: `translateY(${(1 - sub) * 40}%)`,
            fontSize: "min(4.6cqh, 4.4cqw)",
          }}
        >
          {canvas.subline}
        </p>
      </div>

      {/* Section 2: a card from the product lands */}
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{ opacity: cardOpacity * (1 - cardOut), transform: `scale(${1 - 0.08 * cardOut})` }}
      >
        <div
          className="flex flex-col"
          style={{
            width: "min(72cqw, 124cqh)",
            padding: "4.2cqh 4.6cqh",
            gap: "2.2cqh",
            borderRadius: "1.6cqh",
            border: `2px solid ${canvas.accent}`,
            background: canvas.panel,
            boxShadow: "0 5cqh 12cqh -4cqh #0000004d",
            color: canvas.ink,
            transform: `translateY(${(1 - cardIn) * -7}cqh) scale(${0.86 + 0.14 * cardIn})`,
          }}
        >
          <p className="truncate font-bold" style={{ fontSize: "4.6cqh" }}>
            {canvas.card.title}
          </p>
          {canvas.card.rows.map((row, index) => {
            const slide = easeOut(phase(second, 0.34 + 0.13 * index, 0.22));
            return (
              <span
                key={row}
                className="flex items-center"
                style={{
                  fontSize: "3.5cqh",
                  padding: "1.7cqh 2.2cqh",
                  borderRadius: "1cqh",
                  background: `${canvas.accent}14`,
                  opacity: slide,
                  transform: `translateX(${(1 - slide) * -4}cqw)`,
                }}
              >
                <span
                  className="grid shrink-0 place-items-center font-bold"
                  style={{
                    width: "3.3cqh",
                    height: "3.3cqh",
                    borderRadius: "50%",
                    background: canvas.accent,
                    color: "#fff",
                    fontSize: "2cqh",
                    marginRight: "1.6cqh",
                  }}
                >
                  {index + 1}
                </span>
                <span className="truncate">{row}</span>
              </span>
            );
          })}
        </div>
      </div>

      {/* Section 3: the mark and the call to action */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pb-[6cqh]">
        <span
          className="grid place-items-center font-bold"
          style={{
            width: "17cqh",
            height: "17cqh",
            borderRadius: "3.8cqh",
            background: canvas.accent,
            color: inkFor(canvas.accent),
            fontSize: "min(9cqh, 9cqw)",
            opacity: phase(third, 0.08, 0.12),
            transform: `scale(${0.4 + 0.6 * markIn})`,
          }}
        >
          {logo ? (
            <img alt="" src={logo} style={{ width: "74%", height: "74%", objectFit: "contain" }} />
          ) : (
            mark
          )}
        </span>
        <p
          className="mt-[3.4cqh] font-bold tracking-[-0.02em]"
          style={{ color: canvas.ink, fontSize: "min(5.2cqh, 7cqw)", opacity: nameIn }}
        >
          {brandName}
        </p>
        <span
          className="relative mt-[2.6cqh] overflow-hidden font-bold"
          style={{
            padding: "2.2cqh 5cqh",
            borderRadius: "99px",
            background: canvas.accent,
            color: inkFor(canvas.accent),
            fontSize: "min(3.8cqh, 4.6cqw)",
            opacity: phase(third, 0.46, 0.1),
            transform: `scale(${0.7 + 0.3 * ctaIn})`,
          }}
        >
          {canvas.cta}
          {shine > 0 && shine < 1 ? (
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0"
              style={{
                width: "40%",
                transform: `translateX(${-120 + shine * 420}%)`,
                background: "linear-gradient(100deg, transparent, #ffffffb3, transparent)",
              }}
            />
          ) : null}
        </span>
      </div>
    </>
  );
}

/* Each shot frames the poster differently. All of them crop past the mark in the poster's corner. */
const SHOTS = [
  { from: 1.16, to: 1.24, origin: "50% 50%" },
  { from: 1.4, to: 1.26, origin: "60% 60%" },
  { from: 1.22, to: 1.32, origin: "50% 16%" },
];

/**
 * A Film commercial: the poster frame, reframed for every shot like a cut,
 * with the shot's title in the lower third and the mark to close.
 */
export function FilmComposition({ canvas, mark, brandName, logo, poster, sections, time, duration }) {
  const at = sections.findIndex((section) => time < section.end);
  const index = at === -1 ? sections.length - 1 : at;
  const section = sections[index];
  const shot = SHOTS[index % SHOTS.length];
  const through = phase(time, section.start, section.seconds);
  const caption = easeOut(phase(through, 0.06, 0.14)) * (1 - phase(through, 0.9, 0.1));
  const close = easeOut(phase(time, duration * 0.84, duration * 0.1));

  return (
    <>
      <img
        src={poster}
        alt=""
        className="absolute inset-0 h-full w-full object-cover"
        style={{
          transform: `scale(${shot.from + (shot.to - shot.from) * through})`,
          transformOrigin: shot.origin,
        }}
      />
      <div className={styles.scrim} />

      <div
        className="absolute bottom-[9cqh] left-[7cqw] flex items-center gap-[2.4cqw]"
        style={{ opacity: caption, transform: `translateX(${(1 - caption) * -3}cqw)` }}
      >
        <span
          className="shrink-0"
          style={{ width: "max(0.9cqw, 3px)", height: "11cqh", borderRadius: "99px", background: canvas.accent }}
        />
        <div>
          <p
            className="font-mono"
            style={{ color: canvas.accent, fontSize: "2.3cqh", letterSpacing: "0.18em" }}
          >
            SHOT {pad(index + 1)}
          </p>
          <p className="font-bold" style={{ color: canvas.ink, fontSize: "6cqh", lineHeight: 1.15 }}>
            {section.title}
          </p>
        </div>
      </div>

      {/* The mark closes the film */}
      <div
        className="absolute inset-0 flex flex-col items-center justify-center"
        style={{ background: canvas.bg, opacity: close * 0.94 }}
      >
        <span
          className="grid place-items-center font-bold"
          style={{
            width: "17cqh",
            height: "17cqh",
            borderRadius: "3.8cqh",
            background: canvas.accent,
            color: inkFor(canvas.accent),
            fontSize: "min(9cqh, 9cqw)",
          }}
        >
          {logo ? (
            <img alt="" src={logo} style={{ width: "74%", height: "74%", objectFit: "contain" }} />
          ) : (
            mark
          )}
        </span>
        <p
          className="mt-[3.4cqh] font-bold tracking-[-0.02em]"
          style={{ color: canvas.ink, fontSize: "min(5.2cqh, 7cqw)" }}
        >
          {brandName}
        </p>
      </div>
    </>
  );
}
