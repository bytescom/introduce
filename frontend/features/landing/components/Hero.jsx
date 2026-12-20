"use client";

import { useEffect, useRef } from "react";
import VideoComposer from "./VideoComposer";
import AnnouncementStrip from "./AnnouncementStrip";
import { HERO } from "../data/content";

export default function Hero() {
  const videoRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;

    function syncPlayback() {
      if (!visible || document.hidden || reduced.matches) {
        video.pause();
      } else if (video.paused) {
        video.muted = true;
        video.play().catch(() => {
          // A browser may require a user gesture before allowing playback.
        });
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(video);
    document.addEventListener("visibilitychange", syncPlayback);
    window.addEventListener("pageshow", syncPlayback);
    window.addEventListener("focus", syncPlayback);
    reduced.addEventListener("change", syncPlayback);
    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", syncPlayback);
      window.removeEventListener("pageshow", syncPlayback);
      window.removeEventListener("focus", syncPlayback);
      reduced.removeEventListener("change", syncPlayback);
    };
  }, []);

  return (
    <section
      aria-label="Hero"
      className="studio-hero relative isolate flex flex-col items-center justify-center overflow-hidden px-4 sm:px-6 lg:px-8"
    >
      <video
        ref={videoRef}
        className="studio-hero-video"
        src="/hero-loop.mp4"
        preload="none"
        muted
        loop
        playsInline
        aria-hidden="true"
        tabIndex={-1}
      />
      <div className="studio-hero-content relative z-10 flex w-full max-w-7xl flex-col items-center">
        <div className="studio-intro">
          <AnnouncementStrip />
          <h1>{HERO.headline} <span className="block">{HERO.brand}</span></h1>
          <p>{HERO.subline}</p>
        </div>

        <VideoComposer />
      </div>
    </section>
  );
}
