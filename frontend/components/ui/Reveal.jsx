"use client";

import { useInView } from "@/features/landing/hooks/useInView";

export default function Reveal({ as: Tag = "div", shift = 12, delay = 0, fade = true, children, ...props }) {
  const [ref, visible] = useInView();
  return (
    <Tag
      {...props}
      ref={ref}
      style={{
        "--reveal-shift": `${shift}px`,
        "--reveal-delay": `${delay}ms`,
        "--reveal-opacity": fade ? 0 : 1,
      }}
      data-revealed={visible}
    >
      {children}
    </Tag>
  );
}
