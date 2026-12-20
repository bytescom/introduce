"use client";

import { useRef, useState } from "react";
import { Check, ChevronDown, Languages, Monitor, Moon, Sun } from "lucide-react";
import AnchoredMenu from "@/components/ui/AnchoredMenu";
import { cn } from "@/lib/cn";
import { LANGUAGES } from "../data/navigation";

export const MENU_SURFACE = "app-menu min-w-40 py-1";

const PILL =
  "inline-flex h-9 w-16 items-center justify-center rounded-full border border-border bg-surface/80 text-primary shadow-sm transition-[border-color,background-color,box-shadow] duration-200 hover:border-primary/20 hover:bg-surface hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 focus-visible:ring-offset-2 focus-visible:ring-offset-soft-white";

const THEMES = [
  { value: "system", label: "System", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

function LanguageMenuItems({ locale, onLocale, onPick }) {
  return LANGUAGES.map((language) => (
    <button
      key={language.code}
      type="button"
      role="menuitemradio"
      aria-checked={locale === language.code}
      className="flex w-full items-center justify-between gap-3 px-3 py-2 text-sm text-primary hover:bg-bg transition-colors"
      onClick={() => {
        onLocale(language.code);
        onPick();
      }}
    >
      <span className="inline-flex items-center gap-2">
        <span aria-hidden="true" className="text-base leading-none">
          {language.flag}
        </span>
        {language.label}
      </span>
      {locale === language.code ? <Check size={18} className="text-muted" /> : null}
    </button>
  ));
}

const LANGUAGE_MENU_CLASS = cn(MENU_SURFACE, "overflow-y-auto overscroll-contain");
const LANGUAGE_MENU_MAX_HEIGHT = "min(24rem, calc(100dvh - 8rem))";

/**
 * Theme and language pill buttons with their dropdown menus.
 * The desktop header shows theme first; the mobile menu shows language first.
 */
export function ThemeControls({
  theme,
  onTheme,
  locale,
  onLocale,
  languageFirst = false,
  languageClassName = "",
}) {
  const [open, setOpen] = useState(null);
  const themeRef = useRef(null);
  const localeRef = useRef(null);
  const themeWrapRef = useRef(null);
  const localeWrapRef = useRef(null);
  const close = () => setOpen(null);
  const ThemeIcon = THEMES.find((t) => t.value === theme)?.icon ?? Monitor;

  const themeButton = (
    <div className="relative" ref={themeWrapRef}>
      <button
        ref={themeRef}
        type="button"
        aria-label="Theme"
        aria-haspopup="menu"
        aria-expanded={open === "theme"}
        onClick={() => setOpen(open === "theme" ? null : "theme")}
        className={PILL}
      >
        <ThemeIcon size={18} />
      </button>
    </div>
  );

  const languageButton = (
    <div className="relative" ref={localeWrapRef}>
      <button
        ref={localeRef}
        type="button"
        aria-label="Language"
        aria-haspopup="menu"
        aria-expanded={open === "language"}
        onClick={() => setOpen(open === "language" ? null : "language")}
        className={cn(PILL, "disabled:opacity-50", languageClassName)}
      >
        <Languages size={18} />
      </button>
    </div>
  );

  return (
    <>
      {languageFirst ? (
        <>
          {languageButton}
          {themeButton}
        </>
      ) : (
        <>
          {themeButton}
          {languageButton}
        </>
      )}

      <AnchoredMenu
        anchorRef={themeWrapRef}
        open={open === "theme"}
        onClose={close}
        label="Theme"
        className={MENU_SURFACE}
      >
        {THEMES.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            role="menuitemradio"
            aria-checked={theme === value}
            className="flex w-full items-center gap-2.5 px-3 py-2 text-sm text-primary hover:bg-bg transition-colors cursor-pointer"
            onClick={() => {
              onTheme(value);
              close();
            }}
          >
            <Icon size={18} className="text-muted" />
            <span className="flex-1 text-start">{label}</span>
            {theme === value ? <Check size={18} className="text-muted" /> : null}
          </button>
        ))}
      </AnchoredMenu>

      <AnchoredMenu
        anchorRef={localeWrapRef}
        open={open === "language"}
        onClose={close}
        label="Language"
        className={LANGUAGE_MENU_CLASS}
        maxHeight={LANGUAGE_MENU_MAX_HEIGHT}
      >
        <LanguageMenuItems locale={locale} onLocale={onLocale} onPick={close} />
      </AnchoredMenu>
    </>
  );
}

/** Footer variant: a text button with the current language that opens upward. */
export function FooterLanguageControl({ locale, onLocale }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const current = LANGUAGES.find((l) => l.code === locale) ?? LANGUAGES[0];
  const close = () => setOpen(false);

  return (
    <div className="relative">
      <button
        ref={ref}
        type="button"
        aria-label="Language"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-primary disabled:opacity-50 !text-on-ink/70 hover:!text-brand"
      >
        <Languages size={16} />
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="text-base leading-none">
            {current.flag}
          </span>
          {current.label}
        </span>
        <ChevronDown
          size={14}
          className={cn("transition-transform", open && "rotate-180")}
        />
      </button>
      <AnchoredMenu
        anchorRef={ref}
        open={open}
        onClose={close}
        label="Language"
        placement="top"
        className={LANGUAGE_MENU_CLASS}
        maxHeight={LANGUAGE_MENU_MAX_HEIGHT}
      >
        <LanguageMenuItems locale={locale} onLocale={onLocale} onPick={close} />
      </AnchoredMenu>
    </div>
  );
}
