import { Lock } from "lucide-react";
import { cn } from "@/lib/cn";
import styles from "../create.module.css";

/** The "Pro" tag that marks what a free plan cannot use. */
export default function ProBadge({ className }) {
  return (
    <span className={cn(styles.pro, className)}>
      <Lock size={10} strokeWidth={2.5} aria-hidden="true" />
      Pro
    </span>
  );
}
