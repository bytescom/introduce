"use client";

import Image from "next/image";
import { FooterLanguageControl } from "./ThemeControls";
import { FOOTER, LOGO } from "../data/navigation";

const COLUMN_LINK = "text-sm text-on-ink/70 hover:text-brand transition-colors";

export default function SiteFooter({ locale, onLocale, onCookieSettings }) {
  return (
    <footer className="site-footer rounded-t-2xl sm:rounded-t-3xl md:rounded-t-4xl -mt-10 pt-14 sm:pt-20 md:pt-20 px-4 sm:px-6 lg:px-8 relative z-10 overflow-hidden">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col xl:flex-row xl:items-start gap-10 mb-10 sm:mb-14">
          <div className="shrink-0">
            <Image
              src={LOGO.src}
              alt={LOGO.alt}
              width={48}
              height={48}
              className="h-10 sm:h-12 w-auto mb-5"
            />
            <p className="text-on-ink/80 font-heading font-semibold text-lg sm:text-xl tracking-tight leading-snug">
              {FOOTER.tagline[0]}
              <br />
              <span className="tracking-tight text-2xl sm:text-3xl text-on-ink">
                {FOOTER.tagline[1]}
              </span>
            </p>
          </div>

          <div className="grid flex-1 grid-cols-2 gap-x-5 gap-y-9 md:grid-cols-[1fr_1.8fr_1.1fr_.7fr]">
            {FOOTER.columns.map((column) => (
              <div key={column.heading}>
                <h3 className="text-base font-bold text-on-ink tracking-tight mb-4">
                  {column.heading}
                </h3>
                <ul className="space-y-2">
                  {column.links.map((link) => {
                    const external = /^https?:/.test(link.href);
                    return (
                      <li key={link.href}>
                        <a
                          className={COLUMN_LINK}
                          href={link.href}
                          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                        >
                          {link.label}
                        </a>
                      </li>
                    );
                  })}
                  {column.cookieSettings ? (
                    <li>
                      <button
                        type="button"
                        onClick={onCookieSettings}
                        className={`${COLUMN_LINK} cursor-pointer`}
                      >
                        {column.cookieSettings}
                      </button>
                    </li>
                  ) : null}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4 border-t border-border dark:border-white/10 py-7">
          <p className="text-center text-xs text-on-ink/70">
            © {FOOTER.copyrightYear}{" "}
            <a
              href={`https://x.com/${FOOTER.founderHandle}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`@${FOOTER.founderHandle} on X`}
              className="font-semibold text-on-ink transition-colors hover:text-brand"
            >
              @{FOOTER.founderHandle}
            </a>. All rights reserved.
          </p>
          <div className="flex items-center gap-5">
            <FooterLanguageControl locale={locale} onLocale={onLocale} />
            <Image
              src={LOGO.src}
              alt={LOGO.alt}
              width={20}
              height={20}
              className="opacity-45"
            />
          </div>
        </div>
      </div>
      <div aria-hidden="true" className="landing-wordmark -mx-4 sm:-mx-6 lg:-mx-8 select-none">
        <svg className="block w-full" viewBox="0 0 1630 225" overflow="hidden">
          <defs>
            <linearGradient id="footer-wordmark-glass" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--wordmark-top)" />
              <stop offset="100%" stopColor="var(--wordmark-bottom)" />
            </linearGradient>
          </defs>
          <text
            className="font-heading"
            x="815"
            y="295"
            textAnchor="middle"
            fontSize="355"
            fontWeight="700"
            letterSpacing="-0.045em"
            fill="url(#footer-wordmark-glass)"
            stroke="var(--wordmark-stroke)"
            strokeWidth="1.5"
          >
            {FOOTER.wordmark}
          </text>
        </svg>
      </div>
    </footer>
  );
}
