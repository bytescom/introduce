"use client";

import { useEffect, useState } from "react";

export function relativeTime(date, now = Date.now()) {
  const seconds = Math.round((now - date) / 1000);
  if (seconds < 45) return "just now";
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.round(hours / 24)}d ago`;
}

/** "2m ago". Empty until mount, so the server and the first client render match. */
export default function RelativeTime({ date, className }) {
  const [label, setLabel] = useState("");

  useEffect(() => {
    const update = () => setLabel(relativeTime(date));
    update();
    const id = setInterval(update, 30_000);
    return () => clearInterval(id);
  }, [date]);

  return <span className={className}>{label}</span>;
}
