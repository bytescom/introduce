"use client";

import { CircleCheck, FileSearch, LoaderCircle, Pencil } from "lucide-react";
import BrandMark from "@/components/ui/BrandMark";
import { cn } from "@/lib/cn";
import { BRIEF_LABEL, durationLabel, within } from "../data/pipeline";
import styles from "../studio.module.css";

function Step({ icon: Icon, label, state, time }) {
  return (
    <li className={styles.step}>
      <span className={styles.rail} aria-hidden="true">
        <BrandMark className="h-4 w-4" />
      </span>
      <div className="flex min-h-[3.4rem] items-center gap-3 rounded-2xl border border-edge bg-surface px-4 py-2">
        <Icon size={17} className={cn("shrink-0", state === "done" ? "text-muted" : "text-primary")} />
        <span className="min-w-0 flex-1 text-[15px] font-medium leading-snug">{label}</span>
        {time ? (
          <span className="shrink-0 text-sm tabular-nums text-muted">{time}</span>
        ) : null}
        {state === "running" ? (
          <LoaderCircle size={18} aria-label="In progress" className="shrink-0 animate-spin text-status-analyzing" />
        ) : state === "stopped" ? (
          <span aria-label="Stopped" className="h-2 w-2 shrink-0 rounded-full bg-status-danger/70" />
        ) : (
          <CircleCheck size={18} aria-label="Done" className="shrink-0 text-status-ready" />
        )}
      </div>
    </li>
  );
}

/**
 * The work behind the video, as History lists it: analyse, plan, animate, ready.
 * A row appears when its stage starts and its clock runs while it does.
 * `part` picks the first row (the analysis) or the rest, so the sources the
 * analysis found can be listed between them.
 */
export default function StepList({ mode, labels, stages, run, timings = [], part }) {
  const status = run.status;
  const finished = status === "complete" || status === "idle";
  const stopped = status === "cancelled";
  const live = (stage) => status === "running" && run.stage === stage;
  const stateOf = (isLive) => (isLive ? (stopped ? "stopped" : "running") : "done");

  if (part === "brief") {
    return (
      <ol className="flex flex-col gap-2.5">
        <Step
          icon={FileSearch}
          label={BRIEF_LABEL[mode]}
          state={stateOf(live(0))}
          time={durationLabel(live(0) ? run.elapsed : stages[0].duration)}
        />
      </ol>
    );
  }

  const showPlan = finished || run.stage >= 1;
  const showAnimate = finished || run.stage >= 2;
  const planTime = durationLabel(
    live(1) ? run.elapsed - stages[0].duration : timings[0] ?? stages[1].duration,
  );
  const animateTime = durationLabel(
    live(2) || live(3)
      ? within(stages, run.elapsed, 2, stages.length)
      : timings[1] ?? stages.slice(2).reduce((sum, stage) => sum + stage.duration, 0),
  );

  return (
    <ol className="flex flex-col gap-2.5">
      {showPlan ? (
        <Step icon={Pencil} label={labels[0]} state={stateOf(live(1))} time={planTime} />
      ) : null}
      {showAnimate ? (
        <Step
          icon={Pencil}
          label={labels[1]}
          state={stateOf(status === "running" && run.stage >= 2)}
          time={animateTime}
        />
      ) : null}
      {finished ? <Step icon={CircleCheck} label="Video ready to preview" state="done" /> : null}
    </ol>
  );
}
