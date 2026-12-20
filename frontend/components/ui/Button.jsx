import { cn } from "@/lib/cn";

const BASE =
  "interactive-control inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl font-medium transition-[background-color,border-color,color,opacity,filter] duration-200 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 disabled:pointer-events-none disabled:opacity-50";

const VARIANTS = {
  control:
    "border border-[var(--lg-border)] bg-[var(--lg-control)] text-primary shadow-[var(--lg-specular)] hover:bg-[var(--lg-control-hover)]",
  primary:
    "border border-white/25 bg-brand text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_8px_22px_-8px_rgba(244,109,59,0.55)] hover:brightness-110",
  ghost: "text-primary hover:bg-primary/5",
  quiet: "text-muted hover:bg-primary/5 hover:text-primary",
  danger:
    "border border-white/20 bg-status-danger text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3)] hover:brightness-110",
};

const SIZES = {
  sm: "h-8 px-3 text-[13px]",
  md: "h-10 px-4",
  lg: "h-12 px-5 text-[15px]",
  icon: "h-10 w-10",
  "icon-sm": "h-8 w-8",
  "icon-lg": "h-11 w-11",
};

/** Class list for a dashboard button. Use it on links that should look like one. */
export function buttonClass({ variant = "control", size = "md", className } = {}) {
  return cn(BASE, VARIANTS[variant], SIZES[size], className);
}

export default function Button({ variant, size, className, type = "button", ...props }) {
  return <button type={type} className={buttonClass({ variant, size, className })} {...props} />;
}
