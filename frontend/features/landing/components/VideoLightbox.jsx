"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Link2,
  Maximize,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useLockBodyScroll } from "../hooks/useScroll";
import { posterPath, videoSrc } from "../data/showcase";

const CONTROL =
  "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-primary transition-[background-color,transform] hover:bg-primary/8 active:scale-90 outline-none focus-visible:ring-2 focus-visible:ring-primary/30";
const FLOATING =
  "interactive-control absolute z-10 inline-flex size-12 cursor-pointer items-center justify-center rounded-full border border-primary/15 bg-surface text-primary shadow-glass-sm max-sm:hidden dark:border-white/10";
const LINK_CHIP =
  "interactive-control group inline-flex h-9 min-w-0 max-w-full shrink items-center gap-2 rounded-full border border-primary/15 bg-bg ps-3 pe-2.5 text-sm text-primary hover:border-primary/35 dark:border-white/10";
const MAKE_ONE =
  "interactive-control inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-medium text-on-ink hover:opacity-90 max-sm:flex-1 dark:ring-1 dark:ring-white/10";

const formatTime = (seconds) => {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
};

function SiteLink({ domain }) {
  const href = `https://${domain}`;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={LINK_CHIP}>
      <Link2 size={15} className="shrink-0 text-muted" />
      <span className="truncate">{domain}</span>
      <ArrowUpRight
        size={15}
        className="shrink-0 text-muted transition-transform duration-200 ease-fluid group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5"
      />
    </a>
  );
}

function Length({ value }) {
  return (
    <dl className="flex shrink-0 gap-5 text-sm">
      <div className="flex flex-col">
        <dt className="text-xs leading-4 text-muted">Length</dt>
        <dd className="font-medium leading-5 tabular-nums text-primary">{value}</dd>
      </div>
    </dl>
  );
}

/** Opens sign-up, unless the caller takes the example itself with `onMakeOne`. */
function MakeOne({ item, onMakeOne }) {
  if (onMakeOne) {
    return (
      <button type="button" className={cn(MAKE_ONE, "cursor-pointer")} onClick={() => onMakeOne(item)}>
        Make one like this
        <ArrowRight size={16} />
      </button>
    );
  }
  return (
    <a className={MAKE_ONE} href="/signup">
      Make one like this
      <ArrowRight size={16} />
    </a>
  );
}

/** Custom player: seek bar, play/pause, time, mute and fullscreen. */
function Player({ item }) {
  const videoRef = useRef(null);
  const trackRef = useRef(null);
  const frameRef = useRef(null);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [now, setNow] = useState(0);
  const [duration, setDuration] = useState(item.seconds);
  const [buffered, setBuffered] = useState(0);
  const [fullscreen, setFullscreen] = useState(false);

  // Sound-on autoplay only works inside the click that opened the lightbox;
  // fall back to a muted start when the browser blocks it.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const attempt = video.play();
    if (attempt) {
      attempt.catch(() => {
        video.muted = true;
        setMuted(true);
        video.play().catch(() => setPlaying(false));
      });
    }
  }, []);

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const seekFromPointer = useCallback(
    (event) => {
      const track = trackRef.current;
      const video = videoRef.current;
      if (!track || !video || !Number.isFinite(video.duration)) return;
      const rect = track.getBoundingClientRect();
      const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
      video.currentTime = ratio * video.duration;
      setNow(video.currentTime);
    },
    [],
  );

  const onTrackPointerDown = (event) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    seekFromPointer(event);
  };

  const progress = duration ? (now / duration) * 100 : 0;
  const loaded = duration ? (buffered / duration) * 100 : 0;

  return (
    <div dir="ltr" className="@container">
      <div
        ref={frameRef}
        dir="ltr"
        className="@container relative rounded-2xl overflow-hidden select-none"
        style={{ aspectRatio: `${item.ratio} / 1` }}
      >
        <video
          ref={videoRef}
          src={videoSrc(item)}
          poster={posterPath(item)}
          playsInline
          loop
          preload="auto"
          className="w-full h-full object-contain"
          onLoadedMetadata={(event) => {
            if (Number.isFinite(event.currentTarget.duration)) {
              setDuration(event.currentTarget.duration);
            }
          }}
          onTimeUpdate={(event) => {
            const video = event.currentTarget;
            setNow(video.currentTime);
            setBuffered(video.buffered.length ? video.buffered.end(video.buffered.length - 1) : 0);
          }}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onVolumeChange={(event) => setMuted(event.currentTarget.muted)}
        />
      </div>

      <div className="grid grid-cols-[auto_1fr_auto] items-center gap-x-2 px-0.5 pt-1.5">
        <div
          role="slider"
          tabIndex={0}
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration)}
          aria-valuenow={Math.round(now)}
          aria-valuetext={`${formatTime(now)} / ${formatTime(duration)}`}
          ref={trackRef}
          className="group col-span-3 flex h-7 cursor-pointer touch-none items-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-primary/30 @sm:col-span-1 @sm:col-start-2 @sm:row-start-1"
          onPointerDown={onTrackPointerDown}
          onPointerMove={(event) => {
            if (event.buttons === 1) seekFromPointer(event);
          }}
          onKeyDown={(event) => {
            const video = videoRef.current;
            if (!video) return;
            if (event.key === "ArrowRight") video.currentTime = Math.min(video.duration, video.currentTime + 5);
            if (event.key === "ArrowLeft") video.currentTime = Math.max(0, video.currentTime - 5);
          }}
        >
          <div className="relative mx-1.5 h-1 w-full rounded-full bg-primary/12">
            <div
              className="absolute inset-y-0 start-0 w-0 rounded-full bg-primary/15"
              style={{ width: `${loaded}%` }}
            />
            <div
              className="absolute inset-y-0 start-0 w-0 rounded-full bg-brand"
              style={{ width: `${progress}%` }}
            />
            <div
              className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full transition-transform group-hover:scale-115 size-3.5 bg-surface ring-2 ring-primary"
              style={{ left: `${progress}%` }}
            />
          </div>
        </div>

        <div className="col-start-1 row-start-2 flex items-center @sm:row-start-1">
          <button
            type="button"
            aria-label={playing ? "Pause" : "Play"}
            className={CONTROL}
            onClick={() => {
              const video = videoRef.current;
              if (!video) return;
              if (video.paused) video.play().catch(() => {});
              else video.pause();
            }}
          >
            {playing ? <Pause size={24} className="size-[18px]" /> : <Play size={24} className="size-[18px]" />}
          </button>
          <span className="shrink-0 px-1 text-xs tabular-nums text-muted">
            {formatTime(now)} / {formatTime(duration)}
          </span>
        </div>

        <div className="col-start-3 row-start-2 flex items-center @sm:row-start-1">
          <button
            type="button"
            aria-label={muted ? "Unmute" : "Mute"}
            className={CONTROL}
            onClick={() => {
              const video = videoRef.current;
              if (!video) return;
              video.muted = !video.muted;
            }}
          >
            {muted ? <VolumeX size={24} className="size-[18px]" /> : <Volume2 size={24} className="size-[18px]" />}
          </button>
          <button
            type="button"
            aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            className={CONTROL}
            onClick={() => {
              const frame = frameRef.current;
              if (!frame) return;
              if (document.fullscreenElement) document.exitFullscreen();
              else frame.requestFullscreen?.().catch(() => {});
            }}
          >
            <Maximize size={24} className="size-[18px]" />
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Full-screen overlay that plays one showcase video with its details beside it.
 * Steps through the cards currently in the grid.
 * `onMakeOne` is optional: with it, "Make one like this" hands the example to
 * the caller instead of opening sign-up.
 */
export default function VideoLightbox({ items, index, onNavigate, onClose, onMakeOne }) {
  const dialogRef = useRef(null);
  useLockBodyScroll(true);
  const item = items[index];
  const count = items.length;

  const step = useCallback(
    (delta) => onNavigate((index + delta + count) % count),
    [index, count, onNavigate],
  );

  useEffect(() => {
    dialogRef.current?.focus();
    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight" && event.target?.getAttribute?.("role") !== "slider") step(1);
      if (event.key === "ArrowLeft" && event.target?.getAttribute?.("role") !== "slider") step(-1);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose, step]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div
      className="app-modal-scrim fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 scrim-enter"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={item.name}
        tabIndex={-1}
        className="relative w-full sm:mx-4 sm:mx-20 lg:w-fit outline-none modal-enter"
      >
        <div className="app-modal-panel relative flex w-full flex-col overflow-hidden max-h-[calc(100dvh-1rem)] p-2 sm:max-h-[calc(100dvh-2rem)]">
          <div className="min-h-0 overflow-y-auto overscroll-contain">
            <div className="flex flex-col lg:flex-row lg:gap-2">
              <div
                className="mx-auto w-full max-w-[calc((100dvh-17rem)*var(--ratio))] lg:mx-0 lg:w-[min(calc((100dvh-7.75rem)*var(--ratio)),calc(100vw-31rem))] lg:max-w-none lg:shrink-0"
                style={{ "--ratio": item.ratio }}
              >
                <Player key={`${item.kind}-${item.file}`} item={item} />
              </div>

              {/* Compact details under the player on small screens */}
              <div className="lg:hidden">
                <div className="flex flex-col gap-3 px-2 pb-1.5 pt-3 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
                  <div className="flex min-w-0 items-center justify-between gap-3 sm:justify-start">
                    <h2 className="min-w-0 truncate font-heading text-lg font-semibold text-primary sm:text-xl lg:text-2xl">
                      {item.name}
                    </h2>
                    <span className="hidden sm:contents">
                      <SiteLink domain={item.domain} />
                    </span>
                    <button
                      type="button"
                      aria-label="Close"
                      onClick={onClose}
                      className="interactive-control inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-primary/15 bg-surface text-primary sm:hidden dark:border-white/10"
                    >
                      <X size={18} />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:hidden">
                    <SiteLink domain={item.domain} />
                    <Length value={item.duration} />
                  </div>
                  <div className="flex shrink-0 items-center gap-2 sm:gap-6">
                    <span className="hidden sm:contents">
                      <Length value={item.duration} />
                    </span>
                    <MakeOne item={item} onMakeOne={onMakeOne} />
                    <div className="ms-auto flex shrink-0 items-center gap-2 sm:hidden">
                      <button
                        type="button"
                        aria-label="Previous video"
                        onClick={() => step(-1)}
                        className="interactive-control inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-primary/15 bg-surface text-primary sm:hidden dark:border-white/10"
                      >
                        <ChevronLeft size={18} />
                      </button>
                      <button
                        type="button"
                        aria-label="Next video"
                        onClick={() => step(1)}
                        className="interactive-control inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-primary/15 bg-surface text-primary sm:hidden dark:border-white/10"
                      >
                        <ChevronRight size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Details column on desktop */}
              <div className="hidden w-68 flex-col gap-4 px-4 pb-1.5 pt-4 lg:flex">
                <h2 className="min-w-0 truncate font-heading text-lg font-semibold text-primary sm:text-xl lg:text-2xl">
                  {item.name}
                </h2>
                <div className="flex">
                  <SiteLink domain={item.domain} />
                </div>
                <div className="border-t border-border pt-4">
                  <Length value={item.duration} />
                </div>
                <div className="mt-auto flex">
                  <MakeOne item={item} onMakeOne={onMakeOne} />
                </div>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className={cn(FLOATING, "start-full top-0 ms-4")}
        >
          <X size={20} />
        </button>
        <button
          type="button"
          aria-label="Previous video"
          onClick={() => step(-1)}
          className={cn(FLOATING, "end-full top-1/2 me-4 -translate-y-1/2")}
        >
          <ChevronLeft size={22} />
        </button>
        <button
          type="button"
          aria-label="Next video"
          onClick={() => step(1)}
          className={cn(FLOATING, "start-full top-1/2 ms-4 -translate-y-1/2")}
        >
          <ChevronRight size={22} />
        </button>
      </div>
    </div>,
    document.body,
  );
}
