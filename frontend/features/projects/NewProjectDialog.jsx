"use client";

import { useCallback, useId, useRef, useState } from "react";
import { ArrowRight, Check, ChevronDown, Clapperboard, LayoutGrid, Link2 } from "lucide-react";
import AnchoredMenu from "@/components/ui/AnchoredMenu";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { MENU_ITEM, MENU_SURFACE } from "@/components/layout/AppSidebar";
import { cn } from "@/lib/cn";
import { createProject, DURATIONS, RATIOS } from "./data/sampleProjects";
import styles from "./projects.module.css";

const MODES = [
  { value: "motion", label: "Motion", icon: LayoutGrid, lead: "Motion graphics from your site or idea" },
  { value: "film", label: "Film", icon: Clapperboard, lead: "A live-action commercial" },
];

const EXAMPLES = {
  motion: ["notion.com", "linear.app", "cursor.com"],
  film: ["patagonia.com", "lecreuset.com"],
};

const LABEL = "mb-1.5 block text-[13px] font-semibold text-primary";

function ProjectFields({ id, mode: initialMode, onCreate, dialogRef }) {
  const [mode, setMode] = useState(initialMode);
  const [source, setSource] = useState("");
  const [notes, setNotes] = useState("");
  const [duration, setDuration] = useState(10);
  const [durationOpen, setDurationOpen] = useState(false);
  const durationAnchor = useRef(null);
  const closeDuration = useCallback(() => setDurationOpen(false), []);
  const [ratio, setRatio] = useState("16:9");
  const [error, setError] = useState("");
  const film = mode === "film";

  function submit(event) {
    event.preventDefault();
    if (!source.trim()) {
      setError("Enter a website address or describe your product.");
      return;
    }
    onCreate(
      createProject({
        mode,
        source: source.trim(),
        notes: notes.trim(),
        settings: { duration, aspectRatio: ratio },
      }),
    );
  }

  return (
    <form id={id} onSubmit={submit} noValidate className="flex flex-col gap-5">
      <div role="radiogroup" aria-label="Video type" className="grid grid-cols-2 gap-2">
        {MODES.map(({ value, label, icon: Icon, lead }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={mode === value}
            className={styles.modeCard}
            onClick={() => {
              setMode(value);
              setError("");
            }}
          >
            <span className={styles.modeTitle}>
              <Icon size={18} />
              {label}
            </span>
            <span className={styles.modeLead}>{lead}</span>
          </button>
        ))}
      </div>

      <label className="block">
        <span className={LABEL}>Website or product</span>
        <span className="relative block">
          <Link2
            size={18}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
          />
          <input
            data-autofocus
            type="text"
            inputMode="url"
            autoCapitalize="none"
            spellCheck={false}
            aria-invalid={!!error}
            aria-describedby={error ? `${id}-error` : undefined}
            placeholder={film ? "Describe your product, or paste a link" : "Paste your website, e.g. notion.com"}
            value={source}
            onChange={(event) => {
              setSource(event.target.value);
              setError("");
            }}
            className="app-field pl-10"
          />
        </span>
        <span className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="mr-0.5 text-[13px] text-muted">Try</span>
          {EXAMPLES[mode].map((domain) => (
            <button
              key={domain}
              type="button"
              className={styles.chip}
              onClick={() => {
                setSource(domain);
                setError("");
              }}
            >
              {domain}
            </button>
          ))}
        </span>
        {error ? (
          <p id={`${id}-error`} role="alert" className="mt-2 text-[13px] text-status-danger">
            {error}
          </p>
        ) : null}
      </label>

      <label className="block">
        <span className={LABEL}>
          Notes <span className="font-normal text-muted">(optional)</span>
        </span>
        <textarea
          rows={2}
          className="app-field"
          placeholder={film ? "Mood, setting, who it is for…" : "What should the video say? What should it avoid?"}
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
        />
      </label>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <span className={LABEL}>Duration</span>
          <div ref={durationAnchor} className="relative">
            <button
              type="button"
              aria-label={`Duration: ${duration} seconds`}
              aria-haspopup="menu"
              aria-expanded={durationOpen}
              className="app-field flex h-12 items-center justify-between gap-2 text-start cursor-pointer"
              onClick={() => setDurationOpen((prev) => !prev)}
            >
              <span>{duration} seconds</span>
              <ChevronDown
                size={16}
                className={cn(
                  "shrink-0 text-muted transition-transform duration-200",
                  durationOpen && "rotate-180",
                )}
              />
            </button>
            <AnchoredMenu
              anchorRef={durationAnchor}
              open={durationOpen}
              onClose={closeDuration}
              label="Duration"
              container={dialogRef}
              matchWidth
              className={MENU_SURFACE}
            >
              {DURATIONS.map((seconds) => {
                const chosen = duration === seconds;
                return (
                  <button
                    key={seconds}
                    type="button"
                    role="menuitemradio"
                    aria-checked={chosen}
                    className={cn(MENU_ITEM, chosen && "bg-primary/8 font-medium")}
                    onClick={() => {
                      setDuration(seconds);
                      closeDuration();
                    }}
                  >
                    <span>{seconds} seconds</span>
                    {chosen ? <Check size={16} className="ml-auto text-brand" /> : null}
                  </button>
                );
              })}
            </AnchoredMenu>
          </div>
        </div>
        <div>
          <span className={LABEL}>Aspect ratio</span>
          <div role="radiogroup" aria-label="Aspect ratio" className="app-segmented flex">
            {RATIOS.map(({ value, label }) => (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={ratio === value}
                title={label}
                className={cn("app-segment flex-1 px-2")}
                onClick={() => setRatio(value)}
              >
                {value}
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className="text-[13px] leading-relaxed text-muted">
        Preview build: the studio shows sample content until generation is connected.
      </p>
    </form>
  );
}

/** Starts a project: the studio opens and generation begins at once. */
export default function NewProjectDialog({ open, mode, onClose, onCreate }) {
  const formId = useId();
  const dialogRef = useRef(null);

  return (
    <Dialog
      dialogRef={dialogRef}
      open={open}
      onClose={onClose}
      title="New project"
      description="Start from a website or an idea."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form={formId}>
            Create project
            <ArrowRight size={17} />
          </Button>
        </>
      }
    >
      {open ? (
        <ProjectFields id={formId} mode={mode} onCreate={onCreate} dialogRef={dialogRef} />
      ) : null}
    </Dialog>
  );
}
