"use client";

import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import { LOCKS } from "../data/options";

/**
 * Offers Pro when a free plan reaches for something it cannot use.
 * `feature` names what was reached for, or null when the dialog is closed.
 */
export default function UpgradeDialog({ feature, onClose }) {
  const router = useRouter();

  return (
    <Dialog
      open={feature !== null}
      onClose={onClose}
      title="Upgrade to Pro"
      description={LOCKS[feature]}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Not now
          </Button>
          <Button
            variant="primary"
            onClick={() => {
              onClose();
              router.push("/billing");
            }}
          >
            Upgrade
            <ArrowRight size={16} />
          </Button>
        </>
      }
    >
      <p className="text-[15px] leading-relaxed text-muted">
        Pro also makes videos up to 90 seconds in 21 languages, with no watermark and every model
        to choose from.
      </p>
    </Dialog>
  );
}
