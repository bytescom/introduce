"use client";

import { useCallback, useEffect, useState } from "react";
import { ChevronDown, Shuffle } from "lucide-react";
import VideoLightbox from "@/features/landing/components/VideoLightbox";
import { posterPath, showcaseItems } from "@/features/landing/data/showcase";
import { cn } from "@/lib/cn";
import styles from "../create.module.css";

/** Four examples at a time: two portrait and two landscape motion graphics. */
const TALL = 2;
const WIDE = 2;

/**
 * Four examples drawn at random. With `previous`, the ones already shown are
 * left out while there are enough others to take their place.
 */
function draw(previous = []) {
  const motion = showcaseItems.filter((item) => item.kind === "motion");
  const pick = (pool, count) => {
    const fresh = pool.filter((item) => !previous.some((seen) => seen.file === item.file));
    const left = [...(fresh.length >= count ? fresh : pool)];
    return Array.from({ length: Math.min(count, left.length) }, () =>
      left.splice(Math.floor(Math.random() * left.length), 1)[0],
    );
  };
  return [
    ...pick(motion.filter((item) => item.ratio < 1), TALL),
    ...pick(motion.filter((item) => item.ratio >= 1), WIDE),
  ];
}

/**
 * "Examples" under the composer: a centred label between two rules that opens
 * a grid of example videos. A tile opens the video viewer; Shuffle deals four
 * more. `onMakeOne` receives the example to start a video from.
 */
export default function ExamplesWall({ open, onToggle, onMakeOne }) {
  const [items, setItems] = useState(null);
  const [shown, setShown] = useState(null);
  const close = useCallback(() => setShown(null), []);

  // The draw is random, so it happens in the browser and the server HTML has no tiles.
  useEffect(() => {
    setItems(draw());
  }, []);

  const visible = open ? items : null;

  return (
    <section aria-label="Examples" className={styles.wall}>
      <div className={styles.wallHead}>
        <span aria-hidden="true" className={styles.wallRule} />
        <button
          type="button"
          aria-expanded={open}
          aria-controls="create-examples"
          className={styles.wallLabel}
          onClick={onToggle}
        >
          Examples
          <ChevronDown
            size={13}
            aria-hidden="true"
            className={cn("transition-transform duration-200", !open && "-rotate-90")}
          />
        </button>
        <span aria-hidden="true" className={styles.wallRule} />
        {visible ? (
          <button type="button" className={styles.shuffle} onClick={() => setItems(draw(items))}>
            <Shuffle size={13} aria-hidden="true" />
            Shuffle
          </button>
        ) : null}
      </div>

      {visible ? (
        <div id="create-examples" className={styles.wallGrid}>
          {visible.map((item, index) => (
            <button
              key={`${item.kind}-${item.file}`}
              type="button"
              aria-label={`Play the ${item.name} example`}
              className={cn(styles.tile, item.ratio >= 1 && styles.tileWide)}
              onClick={() => setShown(index)}
            >
              <img src={posterPath(item)} alt="" loading="lazy" decoding="async" />
              <span className={styles.tileLabel}>{item.name}</span>
            </button>
          ))}
        </div>
      ) : null}

      {shown !== null && items ? (
        <VideoLightbox
          items={items}
          index={shown}
          onNavigate={setShown}
          onClose={close}
          onMakeOne={(item) => {
            setShown(null);
            onMakeOne(item);
          }}
        />
      ) : null}
    </section>
  );
}
