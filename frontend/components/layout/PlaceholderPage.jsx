import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import DashboardShell from "./DashboardShell";

/** A dashboard page whose feature is not built yet. */
export default function PlaceholderPage({ icon: Icon, title, lead }) {
  return (
    <DashboardShell title={title}>
      <div className="flex h-full flex-col items-center justify-center gap-3 px-6 pb-16 text-center">
        <span className="mb-2 grid h-16 w-16 place-items-center rounded-2xl border border-[var(--lg-border)] bg-[var(--lg-surface)] text-muted backdrop-blur-xl shadow-[var(--lg-shadow),var(--lg-specular)]">
          <Icon size={26} />
        </span>
        <p className="max-w-sm text-[15px] leading-relaxed text-muted">{lead}</p>
        <Link href="/projects" className={buttonClass({ variant: "control" })}>
          Back to projects
        </Link>
      </div>
    </DashboardShell>
  );
}
