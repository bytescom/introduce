"use client";

import { useState } from "react";
import { Check, ChevronDown, Coins, Lock, Zap } from "lucide-react";
import { cn } from "@/lib/cn";
import { AUTO_MODEL, MODEL_GROUPS, creditLabel, modelFor, rateLabel } from "../data/models";
import { isPaid } from "../data/options";
import { Spark } from "./Spark";
import styles from "../create.module.css";

function Rate({ model, seconds }) {
  return (
    <span
      className={styles.rate}
      title={`${model.rate} credits per second of video · ${creditLabel(seconds, model)} for ${seconds} seconds`}
    >
      <Coins size={12} aria-hidden="true" />
      {rateLabel(model)}
    </span>
  );
}

/**
 * Auto first, then the models by group behind an "Advanced models" fold.
 * On the free plan only Auto and the free model can be picked; the rest are
 * marked "Paid plans" and ask for an upgrade.
 * `compact` leaves out the hints, for the shorter list in Settings.
 */
export default function ModelMenu({ value, plan, seconds, onPick, onLocked, compact = false }) {
  const [open, setOpen] = useState(true);
  const locked = (id) => !isPaid(plan) && id !== AUTO_MODEL.free;

  return (
    <div className={styles.modelMenu} data-compact={compact || undefined}>
      <button
        type="button"
        aria-pressed={value === "auto"}
        data-selected={value === "auto" || undefined}
        className={styles.option}
        onClick={() => onPick("auto")}
      >
        <Zap size={18} className={styles.optionIcon} aria-hidden="true" />
        <span className={styles.optionText}>
          <span className={styles.optionHead}>
            <span className={styles.optionName}>Auto</span>
            {value === "auto" ? <Check size={16} className={styles.check} aria-hidden="true" /> : null}
          </span>
        </span>
      </button>

      <button
        type="button"
        aria-expanded={open}
        className={styles.fold}
        onClick={() => setOpen(!open)}
      >
        <ChevronDown
          size={13}
          aria-hidden="true"
          className={cn("transition-transform duration-200", open && "rotate-180")}
        />
        Advanced models
        <span aria-hidden="true" className={styles.rule} />
      </button>

      {open
        ? MODEL_GROUPS.map((group) => (
            <div key={group.id} role="group" aria-label={group.label} className={styles.group}>
              <p className={styles.groupHead}>
                {group.label}
                <span aria-hidden="true" className={styles.rule} />
              </p>
              <div className={styles.options}>
                {group.models.map((id) => {
                  const model = modelFor(id);
                  const selected = model.id === value;
                  const isLocked = locked(model.id);
                  return (
                    <button
                      key={model.id}
                      type="button"
                      aria-pressed={selected}
                      data-selected={selected || undefined}
                      data-locked={isLocked || undefined}
                      className={styles.option}
                      onClick={() => (isLocked ? onLocked("model") : onPick(model.id))}
                    >
                      <Spark size={18} className={styles.optionIcon} />
                      <span className={styles.optionText}>
                        <span className={styles.optionHead}>
                          <span className={styles.optionName}>{model.label}</span>
                          {isLocked ? (
                            <span className={styles.paid}>
                              <Lock size={11} aria-hidden="true" />
                              Paid plans
                            </span>
                          ) : (
                            <Rate model={model} seconds={seconds} />
                          )}
                          {selected ? (
                            <Check size={16} className={styles.check} aria-hidden="true" />
                          ) : null}
                        </span>
                        {model.recommended ? (
                          <span className={styles.recommended}>Recommended</span>
                        ) : null}
                        {compact ? null : <span className={styles.hint}>{model.hint}</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        : null}
    </div>
  );
}
