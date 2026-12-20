"use client";

import { useRef, useState } from "react";
import { Check, Film, Music, Pause, Pencil, Play } from "lucide-react";
import { cn } from "@/lib/cn";
import { clock, pad } from "../data/pipeline";
import styles from "../studio.module.css";

/*
 * A fixed waveform for the score clip: 64 bars, 30–94% tall. Whole numbers
 * from exact arithmetic, so the server and the browser render the same bars.
 */
const WAVE = Array.from(
  { length: 64 },
  (_, index) => 30 + Math.round((64 * (((index * 37) % 89) + ((index * 61) % 97))) / 184),
);

const PENCIL =
  "grid h-6 w-6 shrink-0 cursor-pointer place-items-center rounded-md opacity-60 transition-opacity hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current";

const LABEL = "min-w-0 text-[13px] font-semibold leading-tight";
const SUB = "truncate text-xs leading-tight opacity-70";

/** Clips and score, on a ruler the playhead travels. Press or drag on it to seek. */
export default function Timeline({
  sections,
  time,
  duration,
  playing,
  unit,
  music,
  onToggle,
  onSeek,
  onMusic,
  onMusicSettings,
  onEdit,
}) {
  const track = useRef(null);
  const [dragging, setDragging] = useState(false);
  const current = sections.find((section) => time < section.end) ?? sections[sections.length - 1];

  function seekFrom(event) {
    const rect = track.current.getBoundingClientRect();
    onSeek(((event.clientX - rect.left) / rect.width) * duration);
  }

  const stop = (event) => event.stopPropagation();

  return (
    <div className={cn("shrink-0 rounded-[20px] border border-edge bg-surface p-3 sm:p-4", styles.timeline)}>
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={onToggle}
          aria-label={playing ? "Pause" : "Play"}
          className="grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full border border-edge bg-control text-primary transition-colors hover:bg-control-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
        >
          {playing ? (
            <Pause size={16} fill="currentColor" />
          ) : (
            <Play size={16} fill="currentColor" className="translate-x-px" />
          )}
        </button>
        <p className="font-mono text-sm tabular-nums">
          <span className="font-semibold text-primary">{clock(time)}</span>
          <span className="text-muted"> / {clock(duration)}</span>
        </p>
        <p className="ml-auto hidden truncate text-[13px] text-muted sm:block">
          {time > 0 ? `${unit} ${pad(current.index + 1)} · ${current.title}` : `Press play to preview ${sections.length} ${unit.toLowerCase()}${sections.length === 1 ? "" : "s"}`}
        </p>
      </div>

      <div className="mt-3 grid grid-cols-1 grid-rows-[auto_auto_auto] gap-x-3 gap-y-1.5 md:grid-cols-[7.5rem_1fr]">
        <div className="hidden md:block" aria-hidden="true" />
        <div className="hidden items-center gap-2 self-center pl-1 md:flex">
          <Film size={16} className="shrink-0 text-muted" />
          <div className="min-w-0">
            <p className={LABEL}>{unit === "Shot" ? "Shots" : "Sections"}</p>
            <p className={cn(SUB, "text-muted")}>
              {sections.length} {unit.toLowerCase()}{sections.length === 1 ? "" : "s"} · {clock(duration)}
            </p>
          </div>
        </div>
        <div className="hidden items-center gap-2 self-center pl-1 md:flex">
          <button
            type="button"
            role="checkbox"
            aria-checked={music}
            aria-label="Original score"
            onClick={onMusic}
            className={cn(
              "grid h-4 w-4 shrink-0 cursor-pointer place-items-center rounded border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40",
              music ? "border-status-ready bg-status-ready text-white" : "border-primary/30 bg-surface",
            )}
          >
            {music ? <Check size={12} strokeWidth={3} /> : null}
          </button>
          <div className="min-w-0">
            <p className={LABEL}>Music</p>
            <p className={cn(SUB, "text-muted")}>Original score</p>
          </div>
        </div>

        {/* A subgrid, so the labels on the left line up with the clips on the right. */}
        <div
          ref={track}
          className="relative row-span-3 grid cursor-crosshair grid-rows-subgrid touch-none select-none"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            setDragging(true);
            seekFrom(event);
          }}
          onPointerMove={(event) => {
            if (dragging) seekFrom(event);
          }}
          onPointerUp={(event) => {
            event.currentTarget.releasePointerCapture(event.pointerId);
            setDragging(false);
          }}
          onPointerCancel={() => setDragging(false)}
        >
          <div className={styles.playhead} style={{ left: `${duration ? (time / duration) * 100 : 0}%` }} />

          <div className="flex justify-between font-mono text-[11px] leading-4 text-muted">
            <span>{clock(0)}</span>
            <span>{clock(duration / 2)}</span>
            <span>{clock(duration)}</span>
          </div>

          <div className="flex gap-1">
            {sections.map((section, index) => (
              <div
                key={section.index}
                className={cn("relative min-w-0 overflow-hidden rounded-lg px-2.5 py-2", styles.clip)}
                data-active={time >= section.start && time < section.end && time > 0 ? "true" : undefined}
                style={{ flex: `${section.seconds} 1 0%` }}
              >
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-bold">{pad(index + 1)}</span>
                  <span className="font-mono text-[11px] opacity-70">{clock(section.seconds)}</span>
                  <button
                    type="button"
                    aria-label={`Edit ${unit.toLowerCase()} ${index + 1}`}
                    title="Edit"
                    className={cn(PENCIL, "ml-auto")}
                    onPointerDown={stop}
                    onClick={(event) => {
                      stop(event);
                      onEdit(index);
                    }}
                  >
                    <Pencil size={13} />
                  </button>
                </div>
                <p className="mt-1 line-clamp-2 text-xs leading-snug opacity-90">
                  <span className="font-semibold">{section.title}:</span> {section.note}
                </p>
              </div>
            ))}
          </div>

          <div
            className={cn("flex items-center gap-3 overflow-hidden rounded-lg px-3 py-1.5", styles.score)}
            style={{ opacity: music ? 1 : 0.4 }}
          >
            <p className="flex shrink-0 items-center gap-1.5 font-mono text-[11px]">
              <Music size={13} />
              Original score{music ? "" : " · muted"}
            </p>
            <span className={styles.wave} aria-hidden="true">
              {WAVE.map((height, index) => (
                <i key={index} style={{ height: `${height}%`, opacity: index / WAVE.length <= time / duration ? 0.9 : 0.3 }} />
              ))}
            </span>
            <button
              type="button"
              aria-label="Music settings"
              title="Music settings"
              className={PENCIL}
              onPointerDown={stop}
              onClick={(event) => {
                stop(event);
                onMusicSettings();
              }}
            >
              <Pencil size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
