"use client";

import { useEffect, useState } from "react";

/** Locks page scrolling while `locked` is true (menus, lightbox). */
export function useLockBodyScroll(locked) {
  useEffect(() => {
    if (!locked) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [locked]);
}

export function useHeaderScroll(threshold = 20) {
  const [scrolled, setScrolled] = useState(false);
  const [scrollingDown, setScrollingDown] = useState(false);

  useEffect(() => {
    let previous = Math.max(0, window.scrollY);
    setScrolled(previous > threshold);
    const update = () => {
      // Ignore overscroll bounce and small trackpad reversals.
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.max(0, Math.min(window.scrollY, max));
      setScrolled(y > threshold);
      if (y > 0 && Math.abs(y - previous) < 6) return;
      setScrollingDown(y > previous);
      previous = y;
    };
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [threshold]);

  return { scrolled, scrollingDown };
}
