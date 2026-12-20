"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Playhead for the preview. The clock runs on requestAnimationFrame while
 * playing; `seek` moves it and `toggle` starts or stops it.
 */
export function usePlayer(duration, { autoplay = false } = {}) {
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const current = useRef(0);
  const auto = useRef(false);

  const seek = useCallback(
    (next) => {
      const at = Math.min(duration, Math.max(0, next));
      current.current = at;
      setTime(at);
    },
    [duration],
  );

  const play = useCallback(() => {
    // Playing a finished video starts it from the top.
    if (current.current >= duration) {
      current.current = 0;
      setTime(0);
    }
    setPlaying(true);
  }, [duration]);

  const pause = useCallback(() => setPlaying(false), []);
  const toggle = useCallback(() => (playing ? pause() : play()), [playing, pause, play]);

  useEffect(() => {
    if (!playing) return undefined;
    let frame = 0;
    let last = performance.now();
    const tick = (now) => {
      // A frame that arrives late (a hidden tab, a stall) moves the clock by a little, not by the whole gap.
      const step = Math.min(0.1, (now - last) / 1000);
      last = now;
      const next = Math.min(duration, current.current + step);
      current.current = next;
      setTime(next);
      if (next >= duration) {
        setPlaying(false);
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, duration]);

  // A shorter video leaves the playhead inside it.
  useEffect(() => {
    if (current.current > duration) seek(duration);
  }, [duration, seek]);

  // A video that has just been made plays once on its own, unless motion is reduced.
  useEffect(() => {
    if (!autoplay || auto.current) return;
    auto.current = true;
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) play();
  }, [autoplay, play]);

  return { time, playing, seek, toggle };
}
