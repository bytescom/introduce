"use client";

import Link from "next/link";
import { useRef } from "react";
import { ChevronDown, Upload } from "lucide-react";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { cn } from "@/lib/cn";
import { DURATIONS, RATIOS, ratioFor } from "@/features/projects/data/sampleProjects";
import { inkFor } from "./SourceCards";

const HEADING = "text-sm font-semibold";
const LABEL = "mb-1.5 block text-[13px] font-semibold text-primary";

function Row({ title, lead, checked, onToggle, children }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-semibold">{title}</p>
        {lead ? <p className="mt-0.5 text-[13px] leading-snug text-muted">{lead}</p> : null}
        {children}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        className="app-switch"
        onClick={onToggle}
      />
    </div>
  );
}

/** Logo, music, watermark and format. Each change applies to the preview at once. */
export default function SettingsDialog({ open, onClose, project, bundle, logo, onLogo, onChange }) {
  const { settings } = project;
  const picker = useRef(null);
  const accent = bundle.brand.colors[1] ?? bundle.brand.colors[0];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Settings"
      description="Logo, music and watermark. Changes apply to the preview at once."
      footer={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      {open ? (
        <div className="flex flex-col gap-6">
          <section>
            <h3 className={HEADING}>Logo</h3>
            <div className="mt-3 flex flex-wrap items-center gap-3">
              <span
                className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl border border-edge text-2xl font-bold"
                style={{ background: accent, color: inkFor(accent) }}
              >
                {logo ? <img src={logo} alt="" className="h-full w-full bg-white object-contain" /> : bundle.brand.mark}
              </span>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => picker.current.click()}>
                  <Upload size={15} />
                  Upload a logo
                </Button>
                {logo ? (
                  <Button size="sm" variant="ghost" onClick={() => onLogo(null)}>
                    Use the site logo
                  </Button>
                ) : null}
              </div>
              <input
                ref={picker}
                type="file"
                accept="image/*"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) onLogo(file);
                  event.target.value = "";
                }}
              />
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <h3 className={HEADING}>Audio</h3>
            <Row
              title="Music"
              lead="An original score written to the cut"
              checked={settings.music}
              onToggle={() => onChange({ music: !settings.music })}
            />
            <Row
              title="Voiceover"
              lead="A narration read by AI"
              checked={settings.voiceover}
              onToggle={() => onChange({ voiceover: !settings.voiceover })}
            />
          </section>

          <section className="flex flex-col gap-4">
            <h3 className={HEADING}>Watermark</h3>
            <Row
              title="introduce watermark"
              lead={
                <>
                  Shown in the corner of the video.{" "}
                  <Link href="/billing" className="font-medium text-brand hover:underline">
                    Removed on paid plans
                  </Link>
                  .
                </>
              }
              checked={settings.watermark}
              onToggle={() => onChange({ watermark: !settings.watermark })}
            />
          </section>

          <section className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL} htmlFor="setting-duration">
                Duration
              </label>
              <span className="relative block">
                <select
                  id="setting-duration"
                  className="app-field pr-9"
                  value={settings.duration}
                  onChange={(event) => onChange({ duration: Number(event.target.value) })}
                >
                  {DURATIONS.map((seconds) => (
                    <option key={seconds} value={seconds}>
                      {seconds} seconds
                    </option>
                  ))}
                </select>
                <ChevronDown
                  size={16}
                  className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
                />
              </span>
            </div>
            <div>
              <span className={LABEL}>Aspect ratio</span>
              <div role="radiogroup" aria-label="Aspect ratio" className="app-segmented flex">
                {RATIOS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={settings.aspectRatio === value}
                    title={label}
                    className={cn("app-segment flex-1 px-2")}
                    onClick={() => onChange({ aspectRatio: value })}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <p className="text-[13px] text-muted">
            The video is {settings.duration} seconds in {ratioFor(settings.aspectRatio).label.toLowerCase()}{" "}
            ({settings.aspectRatio}).
          </p>
        </div>
      ) : null}
    </Dialog>
  );
}
