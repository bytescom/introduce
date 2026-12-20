"use client";

import { Camera, FileText, Palette } from "lucide-react";
import { cn } from "@/lib/cn";
import styles from "../studio.module.css";

/** Dark or light lettering, whichever reads on the given brand color. */
export function inkFor(hex) {
  const value = hex.replace("#", "");
  if (value.length < 6) return "#141414";
  const [r, g, b] = [0, 2, 4].map((at) => parseInt(value.slice(at, at + 2), 16));
  return r * 0.299 + g * 0.587 + b * 0.114 > 150 ? "#141414" : "#ffffff";
}

/**
 * What the brief found: the capture, the page copy and the brand.
 * One card is shown per source found.
 */
export default function SourceCards({ bundle, found }) {
  const { brand, page } = bundle;
  const accent = brand.colors[1] ?? brand.colors[0];
  const cards = [
    {
      key: "capture",
      node: (
        <figure className={cn(styles.card, styles.shot)}>
          <img src={bundle.poster.src} alt="" className="h-full w-full object-cover object-top" />
          <figcaption className="absolute inset-x-0 bottom-0 flex items-center gap-1.5 bg-gradient-to-t from-black/80 to-transparent px-3 pb-2 pt-8 text-[13px] font-semibold text-white">
            <Camera size={15} />
            Screenshot
          </figcaption>
        </figure>
      ),
    },
    {
      key: "page",
      node: (
        <section className={styles.card}>
          <h3 className={styles.cardHead}>
            <FileText size={16} className="text-muted" />
            Page content <span className="text-muted">({page.chars})</span>
          </h3>
          <div className={styles.cardBody}>
            <p className="line-clamp-3">{page.text}</p>
          </div>
        </section>
      ),
    },
    {
      key: "brand",
      node: (
        <section className={styles.card}>
          <h3 className={cn(styles.cardHead, "font-semibold")}>
            <Palette size={16} className="text-muted" />
            Brand Style
          </h3>
          <div className={cn(styles.cardBody, "flex flex-wrap items-center gap-2 text-primary")}>
            <span
              className={styles.tile}
              style={{ background: accent, color: inkFor(accent) }}
            >
              {brand.mark}
            </span>
            <span
              className={styles.tile}
              style={{
                background: "color-mix(in srgb, var(--color-primary) 9%, transparent)",
                color: accent,
              }}
            >
              {brand.mark}
            </span>
            {brand.colors.map((color, index) => (
              <span
                key={color}
                aria-hidden="true"
                className={styles.dot}
                style={{ "--c": color, "--d": 280 + index * 90 }}
              />
            ))}
            <span className="text-sm">{brand.font}</span>
          </div>
          <p className={styles.cardBody}>{brand.voice}</p>
        </section>
      ),
    },
  ];

  return cards.slice(0, found).map((card, index) => (
    <div key={card.key} className={styles.enter} style={{ "--d": index * 60 }}>
      {card.node}
    </div>
  ));
}
