"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Activity, ArrowLeft, PanelLeftClose } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { HISTORY, TASK_STEPS } from "../data/pipeline";
import styles from "../studio.module.css";
import PromptBox, { Attachment } from "./PromptBox";
import SourceCards from "./SourceCards";
import StepList from "./StepList";
import TaskCard from "./TaskCard";

/**
 * History: what the brief found, the work behind the video and the user's
 * follow-ups, newest at the bottom, above a prompt box.
 * On narrow screens it is a drawer that opens from the left.
 */
export default function StudioSidebar({
  project,
  bundle,
  stages,
  run,
  view,
  notes,
  found,
  open,
  hidden,
  onClose,
  onSend,
}) {
  const scroll = useRef(null);
  const [scrolled, setScrolled] = useState(false);
  const status =
    view === "ready" ? "Ready" : run.status === "cancelled" ? "Cancelled" : "Generating…";
  const finished = run.status === "complete" || run.status === "idle";
  const rows =
    found + notes.length + (run.stage >= 1 || finished ? 1 : 0) + (run.stage >= 2 || finished ? 1 : 0);

  // Keep the newest entry in view as the history grows.
  useEffect(() => {
    const node = scroll.current;
    if (!node) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollTo({ top: node.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [rows, view]);

  return (
    <>
      {open ? (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="scrim-enter fixed inset-0 z-50 bg-black/50 lg:hidden"
        />
      ) : null}

      <aside className={styles.panel} data-open={open} data-hidden={hidden} aria-label="History">
        <header className="flex h-[4.25rem] shrink-0 items-center gap-2 px-3">
          <Link
            href="/projects"
            aria-label="Back to projects"
            className={buttonClass({ variant: "control", size: "icon-lg", className: "rounded-full" })}
          >
            <ArrowLeft size={19} />
          </Link>
          <h1 className="min-w-0 flex-1 truncate text-base font-bold" title={project.name}>
            {project.name}
          </h1>
          <button
            type="button"
            aria-label="Hide history"
            title="Hide history"
            className={buttonClass({ variant: "quiet", size: "icon" })}
            onClick={onClose}
          >
            <PanelLeftClose size={19} />
          </button>
        </header>

        <div className="flex h-10 shrink-0 items-center gap-2 pl-5 pr-5 text-sm">
          <Activity size={16} className="text-muted" />
          <h2 className="font-semibold">History</h2>
          <span className="ml-auto text-muted">{status}</span>
        </div>

        <div
          ref={scroll}
          data-scrolled={scrolled || undefined}
          onScroll={(event) => setScrolled(event.currentTarget.scrollTop > 6)}
          className={cn("app-scroll min-h-0 flex-1 overflow-y-auto py-2 pl-[3.25rem] pr-4", styles.history)}
        >
          <div className="flex flex-col gap-3">
            {/* The brief the project was made from, when it was written rather than linked */}
            {project.notes || project.attachments?.length ? (
              <div className={cn("flex justify-end", styles.enter)}>
                <p className={cn(styles.note, "max-w-[90%]")}>
                  {project.attachments?.length ? (
                    <span className="mb-1.5 flex flex-wrap gap-1.5">
                      {project.attachments.map((file, index) => (
                        <span key={`${file.name}-${index}`} className={styles.file}>
                          {file.name}
                        </span>
                      ))}
                    </span>
                  ) : null}
                  {project.notes}
                </p>
              </div>
            ) : null}

            {/* One rail ties the assistant's work together: the job, what the analysis found, then the rest */}
            <div className={styles.feed}>
              <TaskCard
                title="Create your video"
                steps={TASK_STEPS[project.mode]}
                done={finished ? TASK_STEPS[project.mode].length : Math.min(2, run.stage)}
                running={run.status === "running"}
                stopped={run.status === "cancelled"}
              />
              <StepList mode={project.mode} stages={stages} run={run} part="brief" />
              <SourceCards bundle={bundle} found={found} />

              {notes.map((note) => (
                <div key={note.id} className={cn("flex justify-end", styles.enter)}>
                  <p className={cn(styles.note, "max-w-[90%]")}>
                    {note.files.length > 0 ? (
                      <span className="mb-1.5 flex flex-wrap gap-1.5">
                        {note.files.map((file, index) => (
                          <Attachment key={file.name + index} file={file} />
                        ))}
                      </span>
                    ) : null}
                    {note.text}
                  </p>
                </div>
              ))}

              <StepList
                mode={project.mode}
                labels={HISTORY[project.mode]}
                stages={stages}
                run={run}
                timings={project.timings}
                part="work"
              />
            </div>

            {finished ? (
              <p className={cn("pl-1 text-[15px] leading-relaxed", styles.enter)}>
                Your video is ready. Preview it on the right.
              </p>
            ) : null}
          </div>
        </div>

        <PromptBox onSend={onSend} />
      </aside>
    </>
  );
}
