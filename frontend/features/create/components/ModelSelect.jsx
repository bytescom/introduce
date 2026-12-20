"use client";

import { useCallback, useRef, useState } from "react";
import { ChevronDown, Zap } from "lucide-react";
import AnchoredMenu from "@/components/ui/AnchoredMenu";
import { cn } from "@/lib/cn";
import { modelFor, rateLabel } from "../data/models";
import ModelMenu from "./ModelMenu";
import { Spark } from "./Spark";
import styles from "../create.module.css";

/**
 * The Model control: a button that opens the model menu.
 * In the toolbar it reads "Model" until a model is chosen, then that model's
 * name. With `full` (in Settings) it is a wide select that names the model
 * and its rate, and the list leaves out the hints to stay short.
 * `container` is the ref of the dialog the control sits in, if any.
 */
export default function ModelSelect({
  value,
  plan,
  seconds,
  onChange,
  onLocked,
  full = false,
  container,
}) {
  const anchor = useRef(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const model = modelFor(value);
  const name = model ? model.label : "Auto";

  return (
    <div ref={anchor} className={cn("relative", full ? "flex" : "inline-flex")}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Model: ${name}`}
        title={model ? `Model: ${model.label} · ${rateLabel(model)}` : "Model: Auto"}
        data-full={full || undefined}
        className={full ? styles.select : styles.tool}
        onClick={() => setOpen(!open)}
      >
        {model ? <Spark size={16} /> : <Zap size={16} aria-hidden="true" />}
        <span className={full ? undefined : styles.toolModelLabel}>
          {full ? name : model ? model.label : "Model"}
        </span>
        {full && model ? <span className={styles.selectHint}>· {rateLabel(model)}</span> : null}
        {full ? <ChevronDown size={16} aria-hidden="true" className={styles.selectChevron} /> : null}
      </button>

      <AnchoredMenu
        anchorRef={anchor}
        open={open}
        onClose={close}
        label="Choose generation model"
        container={container}
        matchWidth={full}
        maxHeight="34rem"
        className={styles.selectMenu}
      >
        <ModelMenu
          compact={full}
          value={value}
          plan={plan}
          seconds={seconds}
          onPick={(id) => {
            close();
            onChange(id);
          }}
          onLocked={(feature) => {
            close();
            onLocked(feature);
          }}
        />
      </AnchoredMenu>
    </div>
  );
}
