"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AudioLines,
  ChevronDown,
  CircleCheck,
  Clapperboard,
  Film,
  Layers,
  LoaderCircle,
  Rocket,
  RotateCcw,
  ScanEye,
  Telescope,
} from "lucide-react";
import Button, { buttonClass } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { pad } from "../data/pipeline";
import styles from "../studio.module.css";

const STAGE_ICONS = { scan: Telescope, plan: Rocket, film: Film, layers: Layers, music: AudioLines };
const TASK_ICONS = { view: ScanEye, cut: Clapperboard, music: AudioLines };

/** How much of a planning stage is spent thinking before its plan is written out. */
const THINKING = 0.55;

/** Four lines, one per stage: solid when finished, a band of light while it runs. */
function Stepper({ stages, index, progress }) {
  return (
    <div className="mt-6 grid grid-cols-4 gap-2 sm:gap-2.5" aria-hidden="true">
      {stages.map((stage, at) => {
        const done = at < index;
        const active = at === index;
        const width = done ? "100%" : active ? `${progress * 100}%` : "0%";
        return (
          <div key={stage.step} className="min-w-0">
            <div className={styles.segTrack}>
              <span className={styles.segFill} data-on={done || undefined} style={{ width }} />
              <span className={styles.segShine} data-on={active || undefined} style={{ width }} />
            </div>
            <p
              className={cn(
                "mt-3 text-center text-[13px] sm:text-sm",
                at > index ? "text-muted opacity-60" : at === index ? "font-bold text-primary" : "text-muted",
              )}
            >
              {stage.step}
            </p>
          </div>
        );
      })}
    </div>
  );
}

/** A section or source the stage writes: its number, state, title, note and length. */
function UnitRow({ unit, index, state, working, share }) {
  const [open, setOpen] = useState(false);
  // While the unit is being written, its note is wiped in from the left.
  const edge = Math.max(0, share * 100 - 9);
  const mask =
    working && !open
      ? `linear-gradient(90deg, #000 ${edge}%, #0000 ${share * 100}%)`
      : undefined;

  return (
    <li className={styles.row} data-state={state} style={{ "--d": index * 110 }}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="grid w-full grid-cols-[1.4rem_1.25rem_minmax(5.5rem,8.5rem)_minmax(0,1fr)_auto_1rem] items-center gap-2 px-3 py-2.5 text-start sm:gap-3"
      >
        <span className="font-editorial text-[15px] text-muted">{pad(index + 1)}</span>
        {state === "done" ? (
          <CircleCheck size={18} aria-label="Done" className={cn(styles.ring, "shrink-0")} data-state="done" />
        ) : working ? (
          <LoaderCircle
            size={17}
            aria-label="In progress"
            className="shrink-0 animate-spin text-status-analyzing"
          />
        ) : (
          <span className={cn(styles.ring, "block")} data-state="pending" />
        )}
        <span className={cn("truncate", state === "done" && "font-semibold")}>{unit.title}</span>
        <span
          className={cn("min-w-0 text-muted", styles.rowNote)}
          style={mask ? { WebkitMaskImage: mask, maskImage: mask } : undefined}
        >
          {unit.note}
        </span>
        {unit.seconds ? (
          <span className="text-[13px] tabular-nums text-muted">{unit.seconds.toFixed(1)}s</span>
        ) : null}
        <ChevronDown
          size={15}
          className={cn("justify-self-end text-muted transition-transform duration-200", open && "rotate-180")}
        />
      </button>
      {open ? (
        <p className="px-3 pb-3 pl-[4.4rem] text-[13px] leading-relaxed text-muted sm:pl-[4.9rem]">
          {unit.note}
        </p>
      ) : null}
    </li>
  );
}

/** A list heading and its counter, over a line that fills as the stage does. */
function ListHead({ stage, bundle, children }) {
  return (
    <div className="flex items-center justify-between gap-3 pb-3">
      <p className="flex min-w-0 items-center gap-2 text-[12px] font-medium tracking-[0.14em] text-muted md:text-[13px]">
        {stage.list}
        {bundle ? (
          <>
            <span className="flex items-center gap-1">
              {bundle.brand.colors.slice(0, 3).map((color) => (
                <span
                  key={color}
                  className="h-3 w-3 rounded-full ring-1 ring-primary/10"
                  style={{ background: color }}
                />
              ))}
            </span>
            <span className="tracking-normal">{bundle.bpm} BPM</span>
          </>
        ) : null}
      </p>
      {children}
    </div>
  );
}

function Rows({ units, done, unit, parallel }) {
  return (
    <ul className="mt-2 flex flex-col gap-0.5">
      {units.map((item, at) => {
        const state = at < done ? "done" : at === done ? "active" : "pending";
        return (
          <UnitRow
            key={item.title}
            unit={item}
            index={at}
            state={state}
            working={parallel ? state !== "done" : state === "active"}
            share={Math.min(1, Math.max(0, unit - at))}
          />
        );
      })}
    </ul>
  );
}

/** The planning stage: thinking out loud under shimmering lines, then the plan, row by row. */
function Planning({ stage, progress }) {
  const units = stage.units;
  const thinking = progress < THINKING;
  const writing = Math.min(1, Math.max(0, (progress - THINKING) / (1 - THINKING)));
  const done = Math.floor(writing * units.length);
  const thought =
    stage.thoughts[
      Math.min(stage.thoughts.length - 1, Math.floor((progress / THINKING) * stage.thoughts.length))
    ];

  return (
    <div className="mt-7">
      <ListHead stage={stage}>
        {thinking ? (
          <span className={styles.thinking}>Thinking</span>
        ) : (
          <p className="shrink-0 text-[12px] font-bold tracking-[0.08em] md:text-[13px]">
            {Math.min(done, units.length)} / {units.length} {stage.counter}
          </p>
        )}
      </ListHead>

      {thinking ? (
        <div key="thought" className={cn(styles.thought, styles.enter)} role="status">
          <div className={styles.shimmers} aria-hidden="true">
            <span style={{ "--w": "76%" }} />
            <span style={{ "--w": "94%" }} />
            <span style={{ "--w": "58%" }} />
          </div>
          <p key={thought} className={cn(styles.thoughtText, styles.swap)}>
            {thought}
          </p>
        </div>
      ) : (
        <div key="plan" className={styles.swap}>
          <div className={styles.line}>
            <span style={{ width: `${writing * 100}%` }} />
          </div>
          <Rows units={units} done={done} unit={writing * units.length} />
        </div>
      )}
    </div>
  );
}

/** The last stage: a short checklist whose running task is lit. */
function Working({ units, done }) {
  return (
    <div className="mt-7">
      <ListHead stage={{ list: "Working" }} />
      <ul className="flex flex-col gap-1.5">
        {units.map((task, at) => {
          const state = at < done ? "done" : at === done ? "active" : "pending";
          const Icon = TASK_ICONS[task.icon];
          return (
            <li
              key={task.title}
              data-state={state}
              className={styles.task}
              style={{ "--d": at * 90 }}
            >
              <Icon size={17} aria-hidden="true" className="shrink-0" />
              <span className="min-w-0 flex-1 truncate">{task.title}</span>
              {state === "done" ? (
                <CircleCheck size={18} aria-label="Done" className="shrink-0 text-status-ready" />
              ) : state === "active" ? (
                <LoaderCircle
                  size={17}
                  aria-label="In progress"
                  className="shrink-0 animate-spin text-status-rendering"
                />
              ) : (
                <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-60" />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function StageBody({ stage, stages, index, units, done, progress, unit, bundle }) {
  const Icon = STAGE_ICONS[stage.icon];
  // Sections are written side by side, so their line steps with each one finished.
  const lined = stage.parallel ? done / Math.max(1, units.length) : progress;

  return (
    <div className="p-5 sm:p-7 md:p-8">
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="flex items-baseline gap-2 font-editorial">
            <span
              key={index}
              className={cn(
                styles.numeral,
                "text-[1.75rem] leading-none text-status-rendering md:text-[2.1rem]",
              )}
            >
              {pad(index + 1)}
            </span>
            <span className="text-muted">of {pad(stages.length)}</span>
          </p>
          <div key={index} className={styles.swap}>
            <h2 className="mt-3 text-[1.5rem] font-bold leading-tight tracking-tight md:text-[1.9rem]">
              {stage.title}
            </h2>
            <p className="mt-1 font-editorial text-[15px] text-muted md:text-base">{stage.tagline}</p>
          </div>
        </div>
        <span className={cn(styles.state, "mt-1 hidden shrink-0 sm:inline-flex")}>In progress</span>
      </div>

      <Stepper stages={stages} index={index} progress={progress} />

      {stage.view === "thinking" ? (
        <Planning key={index} stage={stage} progress={progress} />
      ) : stage.view === "tasks" ? (
        <Working key={index} units={units} done={done} />
      ) : (
        <div key={index} className={cn("mt-7", styles.swap)}>
          <ListHead stage={stage} bundle={index === 2 ? bundle : null}>
            <p className="shrink-0 text-[12px] font-bold tracking-[0.08em] md:text-[13px]">
              {done} / {units.length} {stage.counter}
            </p>
          </ListHead>
          <div className={styles.line}>
            <span style={{ width: `${lined * 100}%` }} />
          </div>
          <Rows units={units} done={done} unit={unit} parallel={stage.parallel} />
        </div>
      )}
    </div>
  );
}

/**
 * The Generating view: a banner with its cancel button, then the stage card
 * that steps through the stages, each with its own way of showing the work.
 */
export default function GenerationPanel({ project, stages, bundle, run, onCancel, onRestart }) {
  const index = run.stage;
  const stage = stages[index];
  const cancelled =
    run.status === "cancelled" || (run.status === "idle" && project.status === "cancelled");
  const leaving = run.status === "complete";
  const Icon = STAGE_ICONS[stage.icon];

  return (
    <div className="app-scroll h-full overflow-y-auto px-4 pb-6 sm:px-6">
      <div
        className={cn("flex min-h-full flex-col gap-4 pt-1", styles.stageWrap)}
        data-leaving={leaving || undefined}
      >
        <div
          className={cn(
            "flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-edge bg-surface px-4 py-3 sm:px-5",
            styles.banner,
          )}
        >
          <p className="flex items-center gap-3 text-[15px] font-semibold">
            {cancelled ? null : <span className={styles.liveDot} />}
            {cancelled ? "Generation stopped" : "Generation in progress"}
          </p>
          {cancelled ? (
            <Button variant="primary" onClick={onRestart}>
              <RotateCcw size={16} />
              Start again
            </Button>
          ) : (
            <Button onClick={onCancel}>Cancel generation</Button>
          )}
        </div>

        <div className="mx-auto flex w-full max-w-[56rem] items-start gap-3 pt-6 sm:gap-4 md:pt-10">
          <span
            aria-hidden="true"
            className={cn(styles.stageIcon, "hidden h-[2.9rem] w-[2.9rem] place-items-center rounded-full sm:grid")}
          >
            <Icon key={index} size={19} />
          </span>

          <section className={styles.stageCard} aria-label="Generation stages">
            {cancelled ? (
              <div className="p-5 sm:p-7 md:p-8">
                <h2 className="text-[1.5rem] font-bold leading-tight tracking-tight md:text-[1.9rem]">
                  Generation cancelled
                </h2>
                <p className="mt-1 max-w-lg font-editorial text-[15px] text-muted md:text-base">
                  Nothing is lost. Start again whenever you like, or ask for a change first.
                </p>
                <div className="mt-7 flex flex-wrap gap-2">
                  <Button variant="primary" onClick={onRestart}>
                    <RotateCcw size={16} />
                    Start again
                  </Button>
                  <Link href="/projects" className={buttonClass()}>
                    Back to projects
                  </Link>
                </div>
              </div>
            ) : (
              <StageBody
                key={index}
                stage={stage}
                stages={stages}
                index={index}
                units={stage.units}
                done={run.done[index]}
                progress={run.progress}
                unit={run.unit}
                bundle={bundle}
              />
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
