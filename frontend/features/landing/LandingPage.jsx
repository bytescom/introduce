"use client";

import { useCallback, useState } from "react";
import SiteHeader from "./components/SiteHeader";
import Hero from "./components/Hero";
import ShowcaseSection from "./components/ShowcaseSection";
import HeaderDetails from "./components/HeaderDetails";
import SiteFooter from "./components/SiteFooter";
import CookieConsent from "./components/CookieConsent";
import { useTheme } from "@/lib/useTheme";

/** Fixed backdrop: soft brand glow, a fine dot field and a faint grid. */
function AmbientBackground() {
  return (
    <div aria-hidden="true" className="hidden dark:block fixed inset-0 overflow-hidden pointer-events-none z-0">
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at 18% 24%, rgba(232,93,41,0.055), transparent 25%), radial-gradient(ellipse at 84% 72%, rgba(40,41,43,0.035), transparent 28%), radial-gradient(circle, rgba(40,41,43,0.09) 1px, transparent 1px)",
          backgroundSize: "auto, auto, 12px 12px",
        }}
      />
      <div
        className="absolute inset-0 opacity-60"
        style={{
          backgroundImage:
            "linear-gradient(rgba(40,41,43,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(40,41,43,0.025) 1px, transparent 1px)",
          backgroundSize: "96px 96px",
        }}
      />
      <div className="absolute inset-y-0 start-[7%] end-[7%] border-x border-primary/[0.04]" />
    </div>
  );
}

export default function LandingPage({ initialShowcase }) {
  const [theme, setTheme] = useTheme();
  const [locale, setLocale] = useState("en");
  const [consentRequested, setConsentRequested] = useState(false);
  const closeConsentRequest = useCallback(() => setConsentRequested(false), []);

  return (
    <>
      <div
        data-public-shell="true"
        className="relative min-h-screen bg-soft-white selection:bg-accent selection:text-on-primary"
      >
        <AmbientBackground />

        <div className="relative z-10">
          <SiteHeader
            theme={theme}
            onTheme={setTheme}
            locale={locale}
            onLocale={setLocale}
            onCookieSettings={() => setConsentRequested(true)}
          />

          <main>
            <Hero />
            <ShowcaseSection initialItems={initialShowcase} />
          </main>

          <SiteFooter
            locale={locale}
            onLocale={setLocale}
            onCookieSettings={() => setConsentRequested(true)}
          />
          <HeaderDetails />
        </div>
      </div>

      <CookieConsent requestOpen={consentRequested} onOpenChange={closeConsentRequest} />
    </>
  );
}
