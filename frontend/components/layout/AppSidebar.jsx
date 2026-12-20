"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  LogOut,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  X,
  Zap,
} from "lucide-react";
import AnchoredMenu from "@/components/ui/AnchoredMenu";
import BrandMark from "@/components/ui/BrandMark";
import { buttonClass } from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import { useTheme } from "@/lib/useTheme";
import { useProjects, useUI } from "@/store";
import { ACCOUNT, NAV } from "./data/navigation";
import styles from "./dashboard.module.css";

const DESKTOP = "(min-width: 64rem)";

const THEMES = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

export const MENU_SURFACE = "app-menu min-w-52 py-1.5";
export const MENU_ITEM =
  "flex w-full items-center gap-2.5 px-3 py-2 text-sm text-primary hover:bg-primary/5 transition-colors cursor-pointer";

export default function AppSidebar({ open, onClose }) {
  const pathname = usePathname();
  const router = useRouter();
  const [theme, setTheme] = useTheme();
  const { composer, openNewProject } = useProjects();
  const { sidebarCollapsed, toggleSidebar } = useUI();
  const [desktop, setDesktop] = useState(true);
  const [menu, setMenu] = useState(false);
  const accountRef = useRef(null);
  const rail = sidebarCollapsed && desktop;
  const closeMenu = useCallback(() => setMenu(false), []);

  useEffect(() => {
    const query = window.matchMedia(DESKTOP);
    const sync = () => {
      setDesktop(query.matches);
    };
    sync();
    query.addEventListener("change", sync);
    return () => {
      query.removeEventListener("change", sync);
    };
  }, []);

  // The drawer closes after choosing a destination, and on Escape.
  useEffect(() => {
    onClose();
  }, [pathname, onClose]);
  useEffect(() => {
    if (!open && !desktop) setMenu(false);
  }, [open, desktop]);
  useEffect(() => {
    if (!open) return undefined;
    const dismiss = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [open, onClose]);

  return (
    <>
      {open ? (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="scrim-enter fixed inset-0 z-50 bg-black/50 lg:hidden"
        />
      ) : null}

      <aside className={styles.sidebar} data-open={open} data-rail={rail} aria-label="Main">
        <div className={styles.head}>
          {rail ? (
            <button
              type="button"
              className={styles.railExpand}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              onClick={toggleSidebar}
            >
              <span className={styles.railLogo}>
                <BrandMark className="h-6 w-6" />
              </span>
              <span className={styles.railOpenIcon} aria-hidden="true">
                <PanelLeftOpen size={18} />
              </span>
            </button>
          ) : (
            <>
              <Link href="/projects" className={styles.logo} onClick={onClose}>
                <BrandMark className="h-6 w-6" />
                <span className={styles.full}>introduce</span>
              </Link>
              <div className={cn("flex items-center gap-0.5", styles.actions)}>
                <button
                  type="button"
                  className={cn(styles.railButton, "hidden place-items-center lg:grid")}
                  aria-label="Collapse sidebar"
                  title="Collapse sidebar"
                  onClick={toggleSidebar}
                >
                  <PanelLeftClose size={18} />
                </button>
                <button
                  type="button"
                  className={cn(styles.railButton, "grid place-items-center lg:hidden")}
                  aria-label="Close navigation"
                  onClick={onClose}
                >
                  <X size={18} />
                </button>
              </div>
            </>
          )}
        </div>

        <div className={styles.body}>
          <nav className={styles.nav} aria-label="Sections">
            {NAV.map((item) => {
            const Icon = item.icon;
            const active = item.href
              ? pathname === item.href || pathname.startsWith(`${item.href}/`)
              : pathname === "/projects" && composer?.mode === item.create;
            const content = (
              <>
                <Icon size={18} />
                <span className={styles.full}>{item.label}</span>
                {item.badge ? (
                  <span className={cn(styles.badge, styles.full)}>
                    {item.badge}
                    <ChevronRight size={12} />
                  </span>
                ) : active ? (
                  <ChevronRight
                    size={15}
                    className={cn(styles.activeChevron, styles.full)}
                    aria-hidden="true"
                  />
                ) : null}
              </>
            );
            return item.href ? (
              <Link
                key={item.key}
                href={item.href}
                className={styles.item}
                aria-current={active ? "page" : undefined}
                onClick={onClose}
              >
                {content}
              </Link>
            ) : (
              <button
                key={item.key}
                type="button"
                className={styles.item}
                data-active={active || undefined}
                onClick={() => {
                  onClose();
                  if (pathname !== "/projects") router.push("/projects");
                  openNewProject(item.create);
                }}
              >
                {content}
              </button>
            );
            })}
          </nav>
        </div>

        <div className={styles.foot}>
          <div ref={accountRef} className="relative">
            <button
              type="button"
              className={styles.account}
              aria-haspopup="menu"
              aria-expanded={menu}
              onClick={() => setMenu((prev) => !prev)}
            >
              <span className={styles.avatar}>{ACCOUNT.initial}</span>
              <span className={cn("min-w-0 flex-1", styles.full)}>
                <span className="block truncate text-sm font-semibold">{ACCOUNT.name}</span>
                <span className="block truncate text-xs text-muted">{ACCOUNT.email}</span>
              </span>
              <ChevronDown
                size={16}
                className={cn(
                  "text-muted transition-transform duration-200",
                  menu && "rotate-180",
                  styles.full,
                )}
              />
            </button>

            <AnchoredMenu
              anchorRef={accountRef}
              open={menu}
              onClose={closeMenu}
              label="Account"
              placement="top"
              matchWidth
              className={MENU_SURFACE}
            >
              <p className="px-3 pb-1 pt-1.5 text-xs font-semibold uppercase tracking-wider text-muted">
                Theme
              </p>
              {THEMES.map(({ value, label, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  role="menuitemradio"
                  aria-checked={theme === value}
                  className={MENU_ITEM}
                  onClick={() => {
                    setTheme(value);
                    closeMenu();
                  }}
                >
                  <Icon size={18} className="text-muted" />
                  <span className="flex-1 text-start">{label}</span>
                  {theme === value ? <Check size={18} className="text-muted" /> : null}
                </button>
              ))}
              <hr className="my-1.5 border-edge" />
              <button
                type="button"
                className={MENU_ITEM}
                onClick={() => {
                  closeMenu();
                  onClose();
                  router.push("/billing");
                }}
              >
                Billing
              </button>
              <button
                type="button"
                className={MENU_ITEM}
                onClick={() => {
                  closeMenu();
                  onClose();
                  router.push("/");
                }}
              >
                <LogOut size={18} className="text-muted" />
                Log out
              </button>
            </AnchoredMenu>
          </div>

          <Link
            href="/billing"
            onClick={onClose}
            aria-label="Upgrade"
            className={buttonClass({
              variant: "control",
              size: "md",
              className: cn("w-full", styles.upgrade),
            })}
          >
            <span className={styles.full}>Upgrade</span>
            <Zap size={16} className={styles.rail} />
          </Link>
        </div>
      </aside>
    </>
  );
}
