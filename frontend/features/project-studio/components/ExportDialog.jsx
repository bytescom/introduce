"use client";

import { useState } from "react";
import { Download } from "lucide-react";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { cn } from "@/lib/cn";
import { ratioFor } from "@/features/projects/data/sampleProjects";

const RESOLUTIONS = ["720p", "1080p", "4K"];
const LABEL = "mb-1.5 block text-[13px] font-semibold text-primary";

/** Export options for the finished video. */
export default function ExportDialog({ open, project, onClose, onExport }) {
  const [resolution, setResolution] = useState("1080p");
  const { settings } = project;
  const details = [
    ["Format", "MP4 · H.264"],
    ["Size", `${resolution} · ${ratioFor(settings.aspectRatio).label}`],
    ["Duration", `${settings.duration} seconds`],
    ["Watermark", settings.watermark ? "Shown" : "None"],
  ];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Export"
      description="Download the video as an MP4."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={onExport}>
            <Download size={16} />
            Export video
          </Button>
        </>
      }
    >
      {open ? (
        <div className="flex flex-col gap-5">
          <div>
            <span className={LABEL}>Resolution</span>
            <div role="radiogroup" aria-label="Resolution" className="app-segmented flex">
              {RESOLUTIONS.map((value) => (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={resolution === value}
                  className={cn("app-segment flex-1")}
                  onClick={() => setResolution(value)}
                >
                  {value}
                </button>
              ))}
            </div>
          </div>

          <dl className="divide-y divide-edge rounded-2xl border border-edge bg-stage">
            {details.map(([name, value]) => (
              <div key={name} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm">
                <dt className="text-muted">{name}</dt>
                <dd className="font-medium">{value}</dd>
              </div>
            ))}
          </dl>

          <p className="text-[13px] leading-relaxed text-muted">
            Exporting hands the video to the render service. It is not connected in this build yet.
          </p>
        </div>
      ) : null}
    </Dialog>
  );
}
