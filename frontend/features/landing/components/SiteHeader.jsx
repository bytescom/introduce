"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  Clapperboard,
  Menu as MenuIcon,
  Newspaper,
  Plug,
  Shapes,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";
import { useHeaderScroll, useLockBodyScroll } from "../hooks/useScroll";
import { LOGO, MOBILE_MENU, MORE_MENU, PRODUCTS_MENU } from "../data/navigation";
import { ThemeControls } from "./ThemeControls";

const MENU_ICONS = {
  shapes: Shapes,
  clapperboard: Clapperboard,
  plug: Plug,
  newspaper: Newspaper,
};

const NAV_LINK =
  "transition-colors cursor-pointer text-primary hover:text-primary/70";
const DROPDOWN_TRIGGER =
  "flex h-6 items-center gap-0.5 rounded-full text-primary transition-colors hover:text-primary/70 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30";
const DROPDOWN_PANEL =
  "absolute left-1/2 top-full z-50 -translate-x-1/2 pt-3 transition-[opacity,translate] duration-200 ease-[var(--ease-fluid)] motion-reduce:transition-none data-[open=false]:invisible data-[open=false]:-translate-y-1 data-[open=false]:opacity-0";
const MENU_ITEM =
  "flex gap-3 rounded-lg p-3 transition-colors hover:bg-bg focus-visible:bg-bg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30";

/* Hovering a nav group opens its dropdown after this pause, so a plain click still toggles. */
const HOVER_OPEN_MS = 120;

function Chevron({ open }) {
  return (
    <span className="flex h-6 w-6 items-center justify-center">
      <ChevronDown
        size={14}
        className={cn(
          "transition-transform duration-200 motion-reduce:transition-none",
          open && "rotate-180",
        )}
      />
    </span>
  );
}

export default function SiteHeader({ theme, onTheme, locale, onLocale, onCookieSettings }) {
  const { scrolled, scrollingDown } = useHeaderScroll();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [panel, setPanel] = useState(null);
  function openCookieSettings() {
    setPanel(null);
    setMobileOpen(false);
    onCookieSettings();
  }
  const navRef = useRef(null);
  useLockBodyScroll(mobileOpen);

  // Hovering a group opens its dropdown after a short pause; leaving cancels it.
  const hoverTimer = useRef(null);
  const scheduleOpen = useCallback((name) => {
    clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setPanel(name), HOVER_OPEN_MS);
  }, []);
  const cancelOpen = useCallback(() => clearTimeout(hoverTimer.current), []);
  useEffect(() => () => clearTimeout(hoverTimer.current), []);

  // Dropdowns close on an outside press or Escape.
  useEffect(() => {
    if (!panel) return undefined;
    const onPointerDown = (event) => {
      if (navRef.current?.contains(event.target) || event.target.closest('[role="menu"]')) return;
      setPanel(null);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setPanel(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [panel]);

  // Close either navigation mode when crossing the desktop breakpoint.
  useEffect(() => {
    const query = window.matchMedia("(min-width: 48rem)");
    const reset = () => {
      cancelOpen();
      setPanel(null);
      setMobileOpen(false);
    };
    query.addEventListener("change", reset);
    return () => query.removeEventListener("change", reset);
  }, [cancelOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const dismiss = (event) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    document.addEventListener("keydown", dismiss);
    return () => document.removeEventListener("keydown", dismiss);
  }, [mobileOpen]);

  return (
    <header
      className="studio-header"
      data-condensed={scrolled && !mobileOpen}
      data-visible={scrollingDown || mobileOpen || panel !== null}
    >
      <div className="studio-bar">
        <a className="studio-logo" href="/">
          <Image src={LOGO.src} alt="" width={28} height={28} />
          {LOGO.label}
        </a>

        <nav
          ref={navRef}
          onClick={(event) => {
            cancelOpen();
            if (event.target.closest("a")) setPanel(null);
          }}
          className="studio-nav hidden md:flex"
        >
          {/* Products: link plus a hover/click dropdown */}
          <div
            className="studio-product relative flex items-center"
            onMouseEnter={() => scheduleOpen("products")}
            onMouseLeave={cancelOpen}
          >
            <a className={NAV_LINK} href="#features">
              Products
            </a>
            <button
              type="button"
              aria-label="Products menu"
              aria-expanded={panel === "products"}
              aria-controls="navbar-products-panel"
              className={DROPDOWN_TRIGGER}
              onClick={() => setPanel(panel === "products" ? null : "products")}
            >
              <Chevron open={panel === "products"} />
            </button>
            <div id="navbar-products-panel" data-open={panel === "products"} className={DROPDOWN_PANEL}>
              <ul className="app-menu w-max max-w-[26rem] p-2">
                {PRODUCTS_MENU.map((item) => {
                  const Icon = MENU_ICONS[item.icon];
                  return (
                    <li key={item.label}>
                      <a className={cn(MENU_ITEM, "items-start")} href={item.href}>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-bg text-primary mt-0.5">
                          <Icon size={18} />
                        </span>
                        <span className="flex flex-col gap-0.5">
                          <span className="font-heading text-sm font-semibold text-primary">
                            {item.label}
                          </span>
                          <span className="text-sm font-normal leading-snug text-muted">
                            {item.description}
                          </span>
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>

          <a className={NAV_LINK} href="#showcase">
            Showcase
          </a>
          <a className={NAV_LINK} href="#pricing">
            Pricing
          </a>
          <a className={cn(NAV_LINK, "hidden xl:inline")} href="#mcp">
            MCP
          </a>

          {/* More: links that do not fit the bar */}
          <div
            className="relative flex items-center gap-0.5"
            onMouseEnter={() => scheduleOpen("more")}
            onMouseLeave={cancelOpen}
          >
            <button
              type="button"
              aria-expanded={panel === "more"}
              aria-controls="navbar-more-panel"
              className={DROPDOWN_TRIGGER}
              onClick={() => setPanel(panel === "more" ? null : "more")}
            >
              More
              <Chevron open={panel === "more"} />
            </button>
            <div id="navbar-more-panel" data-open={panel === "more"} className={DROPDOWN_PANEL}>
              <ul className="app-menu w-max max-w-[26rem] p-2">
                {MORE_MENU.map((item) => {
                  const Icon = MENU_ICONS[item.icon];
                  return (
                    <li key={item.label} className={item.desktopOnly ? "xl:hidden" : undefined}>
                      <a className={cn(MENU_ITEM, "items-center")} href={item.href}>
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-bg text-primary">
                          <Icon size={18} />
                        </span>
                        <span className="flex flex-col gap-0.5">
                          <span className="font-heading text-sm font-semibold text-primary">
                            {item.label}
                          </span>
                        </span>
                      </a>
                    </li>
                  );
                })}
                <li className="flex gap-3 border-t border-border px-2 pt-3 pb-1">
                  <ThemeControls theme={theme} onTheme={onTheme} locale={locale} onLocale={onLocale} />
                </li>
                <li>
                  <button type="button" className={MENU_ITEM} onClick={openCookieSettings}>
                    Cookie Settings
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </nav>

        <div className="studio-actions">
          <a className="hidden md:inline-flex" href="/login">Log in</a>
          <a className="hidden md:inline-flex" href="/signup">Sign Up</a>
          <button
            type="button"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden w-11 h-11 flex items-center justify-center rounded-lg transition-colors text-primary hover:bg-primary/5"
          >
            <span className="inline-flex">
              {mobileOpen ? <X size={20} /> : <MenuIcon size={20} />}
            </span>
          </button>
        </div>
      </div>

      {mobileOpen ? (
        <div className="md:hidden absolute inset-x-4 top-full mt-2 max-h-[calc(100dvh-7rem)] overflow-y-auto app-menu rounded-2xl menu-enter">
          <div className="px-6 py-6 flex flex-col gap-4">
            {MOBILE_MENU.map((group, index) => (
              <div key={group.heading ?? index} className="flex flex-col gap-2">
                {group.heading ? (
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted">
                    {group.heading}
                  </p>
                ) : null}
                {group.links.map((link) => (
                  <a
                    key={link.href}
                    className="text-primary text-base font-medium py-1"
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            ))}

            <div className="flex items-center gap-3 py-1">
              <ThemeControls
                theme={theme}
                onTheme={onTheme}
                locale={locale}
                onLocale={onLocale}
                languageFirst
              />
            </div>

            <button type="button" className="text-start text-sm" onClick={openCookieSettings}>
              Cookie Settings
            </button>
            <div className="flex flex-col gap-2.5 pt-2 border-t border-ui-gray/50">
              <a
                className="interactive-control inline-flex h-10 w-full items-center justify-center rounded-full border border-primary/15 bg-surface px-5 text-sm font-medium text-primary shadow-[0_1px_3px_rgb(0_0_0/0.06)] hover:border-primary/30 hover:shadow-[0_4px_12px_-3px_rgb(0_0_0/0.14)] cursor-pointer"
                href="/login"
                onClick={() => setMobileOpen(false)}
              >
                Log in
              </a>
              <a
                className="interactive-control inline-flex h-10 w-full items-center justify-center rounded-full bg-ink px-5 text-sm font-medium text-on-ink shadow-[0_2px_8px_-2px_rgb(0_0_0/0.25)] hover:shadow-[0_6px_16px_-4px_rgb(0_0_0/0.3)] cursor-pointer dark:ring-1 dark:ring-white/10"
                href="/signup"
                onClick={() => setMobileOpen(false)}
              >
                Sign Up
              </a>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
