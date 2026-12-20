"use client";

import { Menu } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { useUI } from "@/store";
import AppSidebar from "./AppSidebar";

/**
 * Dashboard frame: navigation on the left, the page in a bordered card.
 * The card has a header bar, with the page title and its actions, over a
 * body that scrolls on its own. On narrow screens the sidebar is a drawer
 * and the bar starts with the button that opens it.
 */
export default function DashboardShell({ title, lead, actions, children }) {
  const { mobileNavOpen, openMobileNav, closeMobileNav } = useUI();

  return (
    <div data-dashboard className="app-shell">
      <div className="app-frame">
        <AppSidebar open={mobileNavOpen} onClose={closeMobileNav} />
        <main className="app-stage lg:my-2.5 lg:mr-2.5">
          <header className="app-head gap-2 lg:gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              className={buttonClass({ variant: "control", size: "icon", className: "lg:hidden" })}
              onClick={openMobileNav}
            >
              <Menu size={18} />
            </button>
            <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2.5">
              <h1 className="truncate text-xl font-bold tracking-tight">{title}</h1>
              {lead ? (
                <p className="hidden truncate text-sm text-muted sm:block">{lead}</p>
              ) : null}
            </div>
            {actions ? (
              <div className="ml-auto flex shrink-0 items-center gap-2">{actions}</div>
            ) : null}
          </header>
          <div className="app-body">{children}</div>
        </main>
      </div>
    </div>
  );
}
