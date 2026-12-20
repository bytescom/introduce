"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  FileMusic,
  Music,
  RectangleHorizontal,
  RectangleVertical,
  Square,
  Upload,
  X,
} from "lucide-react";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import {
  ASPECTS,
  DURATION,
  FREE_LANGUAGE,
  SCREEN_LANGUAGE,
  TRACK,
  VOICES,
  isPaid,
  languageOptions,
} from "../data/options";
import ModelSelect from "./ModelSelect";
import ProBadge from "./ProBadge";
import SelectField from "./SelectField";
import styles from "../create.module.css";

const ASPECT_ICONS = {
  "16:9": RectangleHorizontal,
  "9:16": RectangleVertical,
  "1:1": Square,
};

/** An on/off switch. A locked one keeps its value and calls `onLocked`. */
function Switch({ label, checked, locked, onChange, onLocked }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-disabled={locked || undefined}
      aria-label={label}
      className="app-switch"
      onClick={() => (locked ? onLocked() : onChange(!checked))}
    />
  );
}

/** A heading, its hint and what is switched on at the right, over the controls it owns. */
function Section({ title, hint, action, children }) {
  return (
    <section>
      <div className={styles.sectionHead} data-spaced={children ? "true" : undefined}>
        <div className={styles.sectionText}>
          <h3 className={styles.sectionTitle}>{title}</h3>
          {hint ? <p className={styles.sectionHint}>{hint}</p> : null}
        </div>
        {action ? <div className={styles.sectionAction}>{action}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** The uploaded music track: a drop zone until one is chosen, then its name. */
function TrackField({ track, onTrack }) {
  const picker = useRef(null);
  const [over, setOver] = useState(false);
  const [error, setError] = useState("");

  function take(file) {
    if (!file) return;
    const extension = file.name.split(".").pop().toLowerCase();
    if (!TRACK.extensions.includes(extension)) {
      setError("Choose an MP3, WAV or M4A file.");
    } else if (file.size > TRACK.maxBytes) {
      setError("Keep the file under 20 MB.");
    } else {
      setError("");
      onTrack(file);
    }
  }

  return (
    <div className={styles.stack}>
      <input
        ref={picker}
        type="file"
        accept=".mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/x-m4a"
        hidden
        onChange={(event) => {
          take(event.target.files[0]);
          event.target.value = "";
        }}
      />
      {track ? (
        <div className={styles.track}>
          <FileMusic size={18} aria-hidden="true" className="shrink-0 text-muted" />
          <span className={styles.trackName} title={track.name}>
            {track.name}
          </span>
          <button type="button" className={styles.trackButton} onClick={() => picker.current.click()}>
            Replace
          </button>
          <button type="button" className={styles.trackButton} onClick={() => onTrack(null)}>
            Remove
          </button>
        </div>
      ) : (
        <button
          type="button"
          data-over={over || undefined}
          className={styles.drop}
          onClick={() => picker.current.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setOver(false);
            take(event.dataTransfer.files[0]);
          }}
        >
          <Upload size={18} aria-hidden="true" className="mb-0.5 text-muted" />
          Drop a track here, or browse
          <span className={styles.dropHint}>MP3, WAV or M4A · up to 20 MB</span>
        </button>
      )}
      {error ? (
        <p role="alert" className={styles.formError}>
          {error}
        </p>
      ) : null}
      <p className={styles.rights}>Use music you have the rights to.</p>
    </div>
  );
}

/**
 * Settings for the next video: what it is written with, how long it is, its
 * shape and language, and its watermark, web search, music and voiceover.
 * Every change applies at once, so closing is all it takes to keep them.
 * `plan` decides what is offered and what is locked.
 */
export default function SettingsModal({
  open,
  onClose,
  plan,
  settings,
  track,
  onChange,
  onTrack,
  onLocked,
}) {
  const ref = useRef(null);
  const titleId = useId();
  const paid = isPaid(plan);
  const score = settings.musicSource !== "upload";
  const fill = ((settings.duration - DURATION.min) / Math.max(1, DURATION.max - DURATION.min)) * 100;
  const lockLanguage = (value) => !paid && value !== FREE_LANGUAGE;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={cn("app-dialog", styles.dialog)}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.dialogHead}>
        <h2 id={titleId} className={styles.dialogTitle}>
          Settings
        </h2>
        <Button variant="quiet" size="icon-sm" aria-label="Close" onClick={onClose}>
          <X size={18} />
        </Button>
      </div>

      {open ? (
        <div className={cn("app-scroll", styles.dialogBody)}>
          <div className={styles.column}>
            <Section title="Model">
              <ModelSelect
                full
                container={ref}
                value={settings.model}
                plan={plan}
                seconds={settings.duration}
                onChange={(model) => onChange({ model })}
                onLocked={() => onLocked("model")}
              />
            </Section>

            <Section title="Duration">
              <div className={styles.durationRow}>
                <span>How long should it be?</span>
                <span className={styles.durationValue}>{settings.duration}s</span>
              </div>
              <input
                type="range"
                aria-label="Duration in seconds"
                aria-disabled={!paid || undefined}
                data-fixed={!paid || undefined}
                min={DURATION.min}
                max={DURATION.max}
                step={DURATION.step}
                value={settings.duration}
                title={
                  paid
                    ? undefined
                    : `Videos are up to ${DURATION.freeMax} seconds on the Free plan`
                }
                style={{ "--fill": `${fill}%` }}
                className={styles.range}
                onChange={(event) => {
                  const next = Number(event.target.value);
                  if (paid) onChange({ duration: next });
                  else if (next > DURATION.freeMax) onLocked("duration");
                }}
              />
              <div aria-hidden="true" className={styles.rangeEnds}>
                <span>{DURATION.min}s</span>
                <span>{DURATION.max}s</span>
              </div>
              <div className={styles.presets}>
                {DURATION.presets.map((seconds) => (
                  <button
                    key={seconds}
                    type="button"
                    aria-pressed={settings.duration === seconds}
                    className={styles.preset}
                    onClick={() =>
                      paid ? onChange({ duration: seconds }) : onLocked("duration")
                    }
                  >
                    {seconds}s
                    {paid ? null : <ProBadge />}
                  </button>
                ))}
              </div>
            </Section>

            <Section title="Aspect">
              <SelectField
                label="Aspect"
                container={ref}
                value={settings.aspectRatio}
                options={ASPECTS.map((aspect) => ({
                  ...aspect,
                  hint: aspect.value,
                  icon: ASPECT_ICONS[aspect.value],
                }))}
                onChange={(aspectRatio) => onChange({ aspectRatio })}
              />
            </Section>

            <Section title="Screen Text Language" hint="The words shown inside the video.">
              <SelectField
                label="Screen text language"
                container={ref}
                value={settings.language}
                options={languageOptions(lockLanguage)}
                onChange={(language) => onChange({ language })}
                onLocked={() => onLocked("language")}
              />
            </Section>
          </div>

          <div className={styles.column}>
            <Section
              title="Watermark"
              hint="Toggle the introduce.ai badge on exports."
              action={
                <>
                  {paid ? null : <ProBadge />}
                  <Switch
                    label="Watermark"
                    checked={settings.watermark}
                    locked={!paid}
                    onChange={(watermark) => onChange({ watermark })}
                    onLocked={() => onLocked("watermark")}
                  />
                </>
              }
            />

            <Section
              title="Web Search"
              hint="Pull fresh facts from the web"
              action={
                <>
                  {paid ? null : <ProBadge />}
                  <Switch
                    label="Web Search"
                    checked={settings.webSearch}
                    locked={!paid}
                    onChange={(webSearch) => onChange({ webSearch })}
                    onLocked={() => onLocked("webSearch")}
                  />
                </>
              }
            />

            <Section
              title="Music"
              hint="The score and its sound effects"
              action={
                <Switch
                  label="Music"
                  checked={settings.music}
                  onChange={(music) => onChange({ music })}
                />
              }
            >
              {settings.music ? (
                <div className={styles.stack}>
                  <div role="radiogroup" aria-label="Music source" className={styles.segments}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={score}
                      className={styles.segment}
                      onClick={() => onChange({ musicSource: "score" })}
                    >
                      <Music size={16} aria-hidden="true" />
                      Original score
                    </button>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={!score}
                      className={styles.segment}
                      onClick={() => (paid ? onChange({ musicSource: "upload" }) : onLocked("music"))}
                    >
                      <Upload size={16} aria-hidden="true" />
                      Your music
                      {paid ? null : <ProBadge />}
                    </button>
                  </div>
                  {score || !paid ? null : <TrackField track={track} onTrack={onTrack} />}
                </div>
              ) : null}
            </Section>

            <Section
              title="Voiceover"
              hint="The language and voice of the spoken narration."
              action={
                <Switch
                  label="Voiceover"
                  checked={settings.voiceover}
                  onChange={(voiceover) => onChange({ voiceover })}
                />
              }
            >
              {settings.voiceover ? (
                <div className={styles.stack}>
                  <SelectField
                    full
                    label="Voiceover language"
                    container={ref}
                    value={settings.voiceLanguage}
                    options={[
                      { value: SCREEN_LANGUAGE, label: "Same as screen text" },
                      ...languageOptions(lockLanguage),
                    ]}
                    onChange={(voiceLanguage) => onChange({ voiceLanguage })}
                    onLocked={() => onLocked("language")}
                  />
                  <div role="radiogroup" aria-label="Voice" className={styles.segments}>
                    {VOICES.map(({ value, label }) => (
                      <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={settings.voice === value}
                        className={styles.segment}
                        onClick={() => onChange({ voice: value })}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </Section>
          </div>
        </div>
      ) : null}
    </dialog>
  );
}
