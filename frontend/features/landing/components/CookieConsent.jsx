"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/cn";
import { COOKIE_NOTICE } from "../data/content";

const STORAGE_KEY = "cookie-consent";

const readConsent = () => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
  } catch {
    return null;
  }
};

function Toggle({ label, note, checked, disabled, onChange }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex flex-col">
        <span className="text-sm text-primary">{label}</span>
        <span className="text-xs text-primary/50">{note}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors disabled:cursor-not-allowed",
          checked ? "border-brand bg-brand" : "border-ui-gray/70 bg-transparent",
        )}
      >
        <span
          className={cn(
            "inline-block size-5 rounded-full bg-surface shadow-sm transition-transform",
            checked ? "translate-x-5" : "translate-x-0.5",
            checked ? "text-on-primary" : "text-primary/50",
          )}
        />
      </button>
    </div>
  );
}

/**
 * Cookie notice in the bottom-right corner. Stays hidden once a choice is
 * stored; the footer's "Cookie Settings" button reopens it in manage mode.
 */
export default function CookieConsent({ requestOpen, onOpenChange }) {
  const [visible, setVisible] = useState(false);
  const [managing, setManaging] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  // Show once per visitor, after hydration, unless a choice is already stored.
  useEffect(() => {
    const stored = readConsent();
    if (!stored) setVisible(true);
  }, []);

  useEffect(() => {
    if (!requestOpen) return;
    const stored = readConsent();
    setAnalytics(Boolean(stored?.analytics));
    setManaging(true);
    setVisible(true);
    onOpenChange(false);
  }, [requestOpen, onOpenChange]);

  const save = (allowAnalytics) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ necessary: true, analytics: allowAnalytics }));
    } catch {
      /* storage unavailable: the notice simply returns next visit */
    }
    setVisible(false);
    setManaging(false);
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-0 start-0 end-0 md:start-auto md:end-0 md:max-w-lg z-50 p-3 md:p-6 pointer-events-none">
      <div className="pointer-events-auto max-w-full bg-surface rounded-2xl shadow-2xl border border-ui-gray/40 p-4 md:p-6 consent-enter">
        <div className="flex flex-col gap-3 md:gap-4">
          <p className="text-sm text-primary/70 leading-relaxed">
            {COOKIE_NOTICE.text}{" "}
            <a
              className="text-primary underline decoration-primary/20 underline-offset-2 hover:decoration-primary/60 transition-colors"
              href={COOKIE_NOTICE.policyHref}
            >
              {COOKIE_NOTICE.policyLabel}
            </a>
            .
          </p>

          {managing ? (
            <div className="flex flex-col gap-3 border-t border-ui-gray/40 pt-3">
              <Toggle
                label="Necessary"
                note="Required for the site to work"
                checked
                disabled
                onChange={() => {}}
              />
              <Toggle
                label="Analytics"
                note="Helps us understand how visitors use the site"
                checked={analytics}
                onChange={setAnalytics}
              />
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2 justify-end md:gap-3">
            {managing ? (
              <>
                <button
                  type="button"
                  onClick={() => setVisible(false)}
                  className="px-4 py-2 text-sm text-primary/60 hover:text-primary transition-colors duration-quick cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => save(analytics)}
                  className="px-4 py-2 text-sm text-on-primary bg-primary hover:bg-primary/90 rounded-full transition-colors duration-quick inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check size={14} />
                  Save settings
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => setManaging(true)}
                  className="px-4 py-2 text-sm text-primary/60 hover:text-primary transition-colors duration-quick cursor-pointer"
                >
                  Manage
                </button>
                <button
                  type="button"
                  onClick={() => save(false)}
                  className="px-4 py-2 text-sm text-primary/60 hover:text-primary border border-ui-gray/50 hover:border-primary/20 rounded-full transition-colors duration-quick cursor-pointer"
                >
                  Decline
                </button>
                <button
                  type="button"
                  onClick={() => save(true)}
                  className="px-4 py-2 text-sm text-on-primary bg-primary hover:bg-primary/90 rounded-full transition-colors duration-quick cursor-pointer"
                >
                  Accept
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
