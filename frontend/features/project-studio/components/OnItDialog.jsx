"use client";

import { ListChecks } from "lucide-react";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { TASK_STEPS, durationLabel } from "../data/pipeline";

/**
 * The first thing a new project says: the job is under way, what it involves
 * and where to watch it happen. Shown once per project, on the browser that
 * made it.
 */
export default function OnItDialog({ open, mode, seconds, onClose }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="We're on it"
      description="Your video is being made. Watch it come together in History and on the stage card."
      className="w-[min(92vw,26rem)]"
      footer={
        <Button variant="primary" data-autofocus onClick={onClose}>
          Sounds good
        </Button>
      }
    >
      {open ? (
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold">
            <ListChecks size={16} aria-hidden="true" className="text-muted" />
            Create your video
            <span className="ml-auto text-[13px] font-normal tabular-nums text-muted">
              about {durationLabel(seconds * 1000)}
            </span>
          </p>
          <ol className="mt-4 flex flex-col gap-3">
            {TASK_STEPS[mode].map((label, index) => (
              <li key={label} className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-control font-editorial text-[13px] text-muted"
                >
                  {index + 1}
                </span>
                <span className="text-[15px] font-medium">{label}</span>
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </Dialog>
  );
}
