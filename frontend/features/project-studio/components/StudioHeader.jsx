"use client";

import { Download, LoaderCircle, PanelLeftOpen, Settings, X } from "lucide-react";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import styles from "../studio.module.css";

const PANEL_BUTTON =
  "grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-xl border border-edge bg-control text-primary transition-colors hover:bg-control-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40";

const PILL =
  "inline-flex h-7 shrink-0 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-semibold";

function Status({ view, run }) {
  if (view === "ready") {
    return (
      <span className={cn(PILL, "bg-status-ready/15 text-status-ready")}>
        <span className="h-1.5 w-1.5 rounded-full bg-status-ready" />
        Ready
      </span>
    );
  }
  if (run === "cancelled") {
    return (
      <span className={cn(PILL, "bg-primary/10 text-muted")}>
        <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
        Cancelled
      </span>
    );
  }
  return (
    <span className={cn(PILL, "bg-status-rendering/15 text-status-rendering")}>
      <LoaderCircle size={13} className="animate-spin" />
      Generating
    </span>
  );
}

/** "Preview" with its state, then Settings and Export. */
export default function StudioHeader({
  view,
  run,
  panelVisible,
  onOpenPanel,
  onSettings,
  onExport,
  tip,
  onDismissTip,
}) {
  return (
    <header className={cn("app-head", "relative z-20 gap-2 sm:gap-3")}>
      <button
        type="button"
        aria-label="Show history"
        title="Show history"
        onClick={onOpenPanel}
        className={cn(PANEL_BUTTON, panelVisible ? "lg:hidden" : undefined)}
      >
        <PanelLeftOpen size={18} />
      </button>
      <h2 className="text-xl font-bold tracking-tight">Preview</h2>
      <Status view={view} run={run} />

      <div className="relative ml-auto flex items-center gap-2">
        <Button onClick={onSettings} aria-label="Settings">
          <Settings size={16} />
          <span className="hidden sm:inline">Settings</span>
        </Button>
        <Button onClick={onExport} disabled={view !== "ready"} aria-label="Export">
          <Download size={16} />
          <span className="hidden sm:inline">Export</span>
        </Button>

        {tip ? (
          <div
            role="note"
            className={cn(
              "absolute right-0 top-[calc(100%+0.65rem)] w-64 rounded-2xl bg-ink p-4 pr-11 text-on-ink shadow-lg",
              styles.tip,
            )}
          >
            <span
              aria-hidden="true"
              className="absolute -top-1 right-[8.75rem] h-2 w-2 rotate-45 bg-ink"
            />
            <p className="font-semibold">Logo, Music &amp; Watermark</p>
            <p className="mt-0.5 text-[13px] opacity-75">Tweak them anytime from here.</p>
            <button
              type="button"
              aria-label="Dismiss tip"
              onClick={onDismissTip}
              className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-lg opacity-70 transition-opacity hover:opacity-100"
            >
              <X size={14} />
            </button>
          </div>
        ) : null}
      </div>
    </header>
  );
}
