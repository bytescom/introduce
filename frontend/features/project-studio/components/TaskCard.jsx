"use client";

import { useState } from "react";
import { ChevronDown, CircleCheck, ListChecks, LoaderCircle } from "lucide-react";
import BrandMark from "@/components/ui/BrandMark";
import { cn } from "@/lib/cn";
import styles from "../studio.module.css";

/**
 * History's first card: the whole job as three numbered steps, with how many
 * are done. It opens and closes from its header; the logo tile sits on the
 * History rail beside it.
 */
export default function TaskCard({ title, steps, done, running, stopped }) {
  const [open, setOpen] = useState(true);

  return (
    <section className={styles.taskCard} aria-label={title}>
      <span className={styles.rail} aria-hidden="true">
        <BrandMark className="h-4 w-4" />
      </span>

      <button
        type="button"
        aria-expanded={open}
        className={styles.taskHead}
        onClick={() => setOpen(!open)}
      >
        <span className={styles.taskIcon}>
          <ListChecks size={17} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-semibold leading-tight">{title}</span>
          <span className="mt-0.5 block text-[13px] tabular-nums text-muted">
            {done}/{steps.length}
          </span>
        </span>
        {running ? (
          <LoaderCircle size={17} aria-label="In progress" className="shrink-0 animate-spin text-status-analyzing" />
        ) : stopped ? (
          <span aria-label="Stopped" className="h-2 w-2 shrink-0 rounded-full bg-status-danger/70" />
        ) : (
          <CircleCheck size={18} aria-label="Done" className="shrink-0 text-status-ready" />
        )}
        <ChevronDown
          size={16}
          aria-hidden="true"
          className={cn("shrink-0 text-muted transition-transform duration-200", open && "rotate-180")}
        />
      </button>

      {open ? (
        <ol className={styles.taskSteps}>
          {steps.map((label, index) => {
            const state = index < done ? "done" : index === done && running ? "active" : "pending";
            return (
              <li key={label} data-state={state} className={styles.taskStep} style={{ "--d": index * 70 }}>
                {state === "done" ? (
                  <CircleCheck size={18} aria-label="Done" className="shrink-0 text-status-ready" />
                ) : state === "active" ? (
                  <LoaderCircle size={17} aria-label="In progress" className="shrink-0 animate-spin text-status-analyzing" />
                ) : (
                  <span className={cn(styles.ring, "block")} data-state="pending" />
                )}
                <span>
                  {index + 1}. {label}
                </span>
              </li>
            );
          })}
        </ol>
      ) : null}
    </section>
  );
}
