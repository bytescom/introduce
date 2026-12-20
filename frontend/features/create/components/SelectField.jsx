"use client";

import { useCallback, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import AnchoredMenu from "@/components/ui/AnchoredMenu";
import { cn } from "@/lib/cn";
import ProBadge from "./ProBadge";
import styles from "../create.module.css";

/**
 * A button that shows the current choice and opens the others in a list under
 * itself. An option may carry an icon, a muted hint and a lock: a locked one
 * calls `onLocked` instead of being chosen.
 * `full` stretches the button and its list to the width of their line.
 * `container` is the ref of the dialog the field sits in, if any.
 */
export default function SelectField({
  label,
  value,
  options,
  onChange,
  onLocked,
  full = false,
  container,
}) {
  const anchor = useRef(null);
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const current = options.find((option) => option.value === value) ?? options[0];
  const Icon = current.icon;

  return (
    <div ref={anchor} className={cn("relative", full ? "flex" : "inline-flex")}>
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${label}: ${current.label}${current.hint ? `, ${current.hint}` : ""}`}
        data-full={full || undefined}
        className={styles.select}
        onClick={() => setOpen(!open)}
      >
        {Icon ? <Icon size={16} aria-hidden="true" className="shrink-0" /> : null}
        <span className={styles.selectLabel}>{current.label}</span>
        {current.hint ? (
          <span className={styles.selectHint}>· {current.hint}</span>
        ) : null}
        <ChevronDown size={16} aria-hidden="true" className={styles.selectChevron} />
      </button>

      <AnchoredMenu
        anchorRef={anchor}
        open={open}
        onClose={close}
        label={label}
        container={container}
        matchWidth={full}
        className={styles.selectMenu}
      >
        {options.map((option) => {
          const chosen = option.value === value;
          const OptionIcon = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              role="menuitemradio"
              aria-checked={chosen}
              className={styles.selectOption}
              onClick={() => {
                close();
                if (option.locked) onLocked?.();
                else onChange(option.value);
              }}
            >
              {OptionIcon ? (
                <OptionIcon size={16} aria-hidden="true" className={styles.selectOptionIcon} />
              ) : null}
              <span>{option.label}</span>
              {option.hint ? (
                <span className={styles.selectOptionHint}>· {option.hint}</span>
              ) : null}
              {option.locked ? <ProBadge className="ml-1" /> : null}
              {chosen ? <Check size={16} aria-hidden="true" className={styles.check} /> : null}
            </button>
          );
        })}
      </AnchoredMenu>
    </div>
  );
}
