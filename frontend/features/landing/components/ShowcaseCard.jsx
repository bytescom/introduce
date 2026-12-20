"use client";

import { useEffect, useRef, useState } from "react";
import { Play } from "lucide-react";
import { cn } from "@/lib/cn";
import { posterPath, videoSrc } from "../data/showcase";

const CARD =
  "@container group flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-card border border-[var(--lg-border)] bg-[var(--lg-surface)] text-start shadow-[var(--lg-shadow),var(--lg-specular)] transition-[translate,scale,box-shadow,background-color] duration-[350ms] ease-fluid hover:-translate-y-1 hover:scale-[1.01] hover:bg-[var(--lg-surface-strong)]";

/**
 * The clip mounts lazily and plays muted while on
 * screen, with the poster showing until it is ready.
 */
export default function ShowcaseCard({ item, tall = false, className, onOpen }) {
  const mediaRef = useRef(null);
  const videoRef = useRef(null);
  const onScreen = useRef(false);
  const [clipMounted, setClipMounted] = useState(false);

  useEffect(() => {
    const media = mediaRef.current;
    if (!media || typeof IntersectionObserver === "undefined") return undefined;

    const mountWhenNear = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setClipMounted(true);
          mountWhenNear.disconnect();
        }
      },
      { rootMargin: "120px 0px" },
    );
    const watchVisibility = new IntersectionObserver(
      ([entry]) => {
        onScreen.current = entry.intersectionRatio >= 0.2;
        const video = videoRef.current;
        if (!video) return;
        if (onScreen.current) video.play().catch(() => {});
        else video.pause();
      },
      { threshold: 0.2 },
    );

    mountWhenNear.observe(media);
    watchVisibility.observe(media);
    return () => {
      mountWhenNear.disconnect();
      watchVisibility.disconnect();
    };
  }, []);

  // React does not reflect `muted` as an attribute, so set the property directly.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    if (video.readyState >= 2 && onScreen.current) video.play().catch(() => {});
  }, [clipMounted]);

  const ready = (event) => {
    const video = event.currentTarget;
    video.muted = true;
    if (onScreen.current) video.play().catch(() => {});
  };

  return (
    <button type="button" className={cn(CARD, className)} onClick={onOpen}
    >
      <div
        ref={mediaRef}
        className={cn(
          "relative aspect-(--ratio) w-full overflow-hidden bg-[#1a1a1a]",
          tall && "lg:aspect-auto lg:min-h-0 lg:flex-1",
        )}
        style={{ "--ratio": item.ratio }}
      >
        <img
          alt=""
          loading="lazy"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover"
          src={posterPath(item)}
        />
        {clipMounted ? (
          <video
            ref={videoRef}
            src={videoSrc(item)}
            loop
            playsInline
            preload="metadata"
            onLoadedData={ready}
            className="absolute inset-0 h-full w-full object-cover"
          />
        ) : null}
        <span className="absolute bottom-2.5 start-2.5 flex h-5 items-center rounded-md bg-black/70 px-2 text-[11px] leading-none tabular-nums text-white">
          {item.duration}
        </span>
        <span
          aria-hidden="true"
          className="absolute bottom-2.5 end-2.5 flex size-8 items-center justify-center rounded-full bg-white text-ink opacity-0 transition-opacity duration-[350ms] ease-fluid group-hover:opacity-100 group-focus-visible:opacity-100"
        >
          <Play size={24} className="size-3.5 translate-x-px" />
        </span>
      </div>

      <div className="flex flex-col gap-1.5 border-t border-black/[0.06] px-[18px] pb-5 pt-4 dark:border-white/10">
        <div className="flex flex-col gap-0.5 @[16rem]:flex-row @[16rem]:items-baseline @[16rem]:justify-between @[16rem]:gap-3">
          <span className="truncate font-heading text-base font-semibold text-primary underline decoration-primary/25 underline-offset-4">
            {item.name}
          </span>
          <span className="shrink-0 text-[11px] text-muted">{item.domain}</span>
        </div>
        <p className="line-clamp-2 text-pretty text-sm font-medium text-primary/72 @[16rem]:line-clamp-1">
          {item.description}
        </p>
      </div>
    </button>
  );
}
