"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize, Minimize, SlidersHorizontal } from "lucide-react";
import BrandMark from "@/components/ui/BrandMark";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { cn } from "@/lib/cn";
import { ratioFor, sectionsOf } from "@/features/projects/data/sampleProjects";
import { usePlayer } from "../hooks/usePlayer";
import { pad } from "../data/pipeline";
import { FilmComposition, MotionComposition } from "./Composition";
import Timeline from "./Timeline";
import styles from "../studio.module.css";

const CONTROL =
  "grid cursor-pointer place-items-center rounded-[1.2cqh] bg-[#1b1b1bcc] text-white backdrop-blur-md transition-colors hover:bg-[#1b1b1be6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70";

/**
 * The Ready view: the video on its canvas, and the timeline under it.
 * Space, the arrow keys and the timeline itself drive the playhead.
 */
export default function ReadyPanel({ project, bundle, autoplay, logo, onMusic, onEdit, onSettings }) {
  const { settings } = project;
  const sections = sectionsOf(project);
  const ratio = ratioFor(settings.aspectRatio);
  const unit = project.mode === "film" ? "Shot" : "Section";
  const brand = project.name.split(/[.\s]/)[0];
  const { time, playing, seek, toggle } = usePlayer(settings.duration, { autoplay });
  const wrap = useRef(null);
  const [fullscreen, setFullscreen] = useState(false);
  const [theater, setTheater] = useState(false);
  const [editing, setEditing] = useState(null);
  const [draft, setDraft] = useState("");
  const expanded = fullscreen || theater;

  useEffect(() => {
    const sync = () => setFullscreen(document.fullscreenElement === wrap.current);
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  async function expand() {
    if (theater) {
      setTheater(false);
      return;
    }
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await wrap.current.requestFullscreen();
    } catch {
      // An embedded browser may refuse fullscreen: fill the window instead.
      setTheater(true);
    }
  }

  function onKeyDown(event) {
    if (event.key === " " || event.key === "k") {
      event.preventDefault();
      toggle();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      seek(time + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      seek(time - 1);
    } else if (event.key === "Escape") {
      setTheater(false);
    }
  }

  const scene = { mark: bundle.brand.mark, brandName: brand.charAt(0).toUpperCase() + brand.slice(1), logo, sections, time };

  return (
    <div className={cn("flex h-full min-h-0 flex-col gap-3 px-4 pb-4 pt-1 sm:gap-4 sm:px-6 sm:pb-5", styles.ready)}>
      <div
        ref={wrap}
        data-expanded={expanded || undefined}
        className={cn(
          "relative flex min-h-0 flex-1 items-center justify-center",
          styles.canvasWrap,
          theater && "fixed inset-0 z-50 p-4",
        )}
      >
        <div
          tabIndex={0}
          role="region"
          aria-label="Video preview"
          onKeyDown={onKeyDown}
          className={styles.canvas}
          style={{ aspectRatio: ratio.css, width: `min(100cqw, calc(100cqh * ${ratio.number}))` }}
        >
          <div className="absolute inset-0" style={{ background: bundle.canvas.bg }}>
            {project.mode === "film" ? (
              <FilmComposition {...scene} canvas={bundle.canvas} poster={bundle.poster.src} duration={settings.duration} />
            ) : (
              <MotionComposition {...scene} canvas={bundle.canvas} />
            )}
          </div>

          <div className="absolute right-[2.2cqh] top-[2.2cqh] flex gap-[1.2cqh]">
            <button
              type="button"
              aria-label="Logo, music and watermark"
              title="Logo, music & watermark"
              onClick={onSettings}
              className={CONTROL}
              style={{ width: "6.4cqh", height: "6.4cqh" }}
            >
              <SlidersHorizontal style={{ width: "3cqh", height: "3cqh" }} />
            </button>
            <button
              type="button"
              aria-label={expanded ? "Exit full screen" : "Full screen"}
              title={expanded ? "Exit full screen" : "Full screen"}
              onClick={expand}
              className={CONTROL}
              style={{ width: "6.4cqh", height: "6.4cqh" }}
            >
              {expanded ? (
                <Minimize style={{ width: "3cqh", height: "3cqh" }} />
              ) : (
                <Maximize style={{ width: "3cqh", height: "3cqh" }} />
              )}
            </button>
          </div>

          {settings.watermark ? (
            <span
              className="absolute bottom-[2.6cqh] right-[2.6cqh] flex items-center gap-[1.3cqh] rounded-[1.2cqh] bg-[#6d6d6dd9] px-[2cqh] py-[1.1cqh] font-bold text-white"
              style={{ fontSize: "2.7cqh" }}
            >
              <span
                className="grid place-items-center rounded-[0.5cqh] bg-[#262626]"
                style={{ width: "4.2cqh", height: "4.2cqh" }}
              >
                <BrandMark style={{ width: "2.6cqh", height: "2.6cqh" }} />
              </span>
              introduce.ai
            </span>
          ) : null}
        </div>
      </div>

      <Timeline
        sections={sections}
        time={time}
        duration={settings.duration}
        playing={playing}
        unit={unit}
        music={settings.music}
        onToggle={toggle}
        onSeek={seek}
        onMusic={() => onMusic(!settings.music)}
        onMusicSettings={onSettings}
        onEdit={(index) => {
          setDraft(sections[index].note);
          setEditing(index);
        }}
      />

      <Dialog
        open={editing !== null}
        onClose={() => setEditing(null)}
        title={editing === null ? "Edit" : `${unit} ${pad(editing + 1)} · ${sections[editing].title}`}
        description="Say what this part should do. The note is kept with the project."
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                const note = draft.trim();
                if (note) onEdit(editing, note);
                setEditing(null);
              }}
            >
              Save
            </Button>
          </>
        }
      >
        {editing !== null ? (
          <textarea
            data-autofocus
            aria-label={`${unit} note`}
            rows={5}
            className="app-field"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
          />
        ) : null}
      </Dialog>
    </div>
  );
}
