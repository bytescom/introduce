"use client";

import { useEffect, useId, useRef } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import Button from "./Button";

/**
 * Modal on the native <dialog> element, so focus is trapped and Escape closes it.
 * A press on the backdrop calls onClose.
 */
export default function Dialog({
  open,
  onClose,
  title,
  description,
  className,
  children,
  footer,
  dialogRef,
}) {
  const internalRef = useRef(null);
  const ref = dialogRef ?? internalRef;
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // The dialog would otherwise focus its close button.
      dialog.querySelector("[data-autofocus]")?.focus({ preventScroll: true });
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      className={cn(
        "app-dialog max-h-[min(88dvh,52rem)] w-[min(92vw,34rem)] open:flex open:flex-col",
        className,
      )}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="flex items-start justify-between gap-4 border-b border-edge px-6 py-5">
        <div className="min-w-0">
          <h2 id={titleId} className="text-lg font-bold">
            {title}
          </h2>
          {description ? <p className="mt-1 text-sm text-muted">{description}</p> : null}
        </div>
        <Button variant="quiet" size="icon-sm" aria-label="Close" onClick={onClose}>
          <X size={18} />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-5">{children}</div>
      {footer ? (
        <div className="flex items-center justify-end gap-2 border-t border-edge px-6 py-4">
          {footer}
        </div>
      ) : null}
    </dialog>
  );
}
