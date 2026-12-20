"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link2, Package, Rocket } from "lucide-react";
import DashboardShell from "@/components/layout/DashboardShell";
import { useProjects } from "@/store";
import { createProject } from "@/features/projects/data/sampleProjects";
import { cn } from "@/lib/cn";
import { websiteUrl } from "@/lib/url";
import Composer from "./components/Composer";
import ExamplesWall from "./components/ExamplesWall";
import ModelSelect from "./components/ModelSelect";
import SettingsModal from "./components/SettingsModal";
import UpgradeDialog from "./components/UpgradeDialog";
import {
  IMAGES,
  PLAN,
  PLAN_LABEL,
  PROMPT,
  cleanSettings,
  isPaid,
} from "./data/options";
import { useStoredState } from "./hooks/useStoredState";
import styles from "./create.module.css";

const SETTINGS_KEY = "motionflare-create-settings";
const DRAFT_KEY = "motionflare-create-draft";
const EXAMPLES_KEY = "motionflare-create-examples";

const MODES = [
  {
    value: "website",
    label: "Website",
    icon: Link2,
    limit: 2,
  },
  {
    value: "product",
    label: "Product",
    icon: Package,
    limit: 8,
  },
];

/** A web address inside a written brief, with or without its scheme. */
const LINK = /https?:\/\/\S+|[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?:\/\S*)?/gi;

/** The endings an address in a brief must have to count as a site, so "notes.txt" does not. */
const ENDINGS = new Set(
  ("com io co ai app dev net org so me xyz us uk de fr es it nl jp in br ca au tv sh gg ly to " +
    "tech studio design site online store shop cloud edu gov info biz ch se no fi dk pl kr cn sg ae nz ie"
  ).split(" "),
);

/**
 * The first site a brief names, as an address, or "" when it names none.
 */
function siteIn(brief) {
  for (const match of brief.matchAll(LINK)) {
    const url = websiteUrl(match[0]);
    const ending = url && new URL(url).hostname.split(".").pop();
    if (ENDINGS.has(ending)) return url;
  }
  return "";
}

/** Saved drafts: two strings, each no longer than a brief may be. */
function cleanDrafts(saved) {
  const text = (value) => (typeof value === "string" ? value.slice(0, PROMPT.max) : "");
  return { website: text(saved?.website), product: text(saved?.product ?? saved?.prompt) };
}

/** What a project keeps of a plan's settings. */
function projectSettings(settings, track) {
  const own = settings.music && settings.musicSource === "upload";
  return {
    duration: settings.duration,
    aspectRatio: settings.aspectRatio,
    model: settings.model,
    language: settings.language,
    music: settings.music,
    musicSource: settings.music && own ? "upload" : "score",
    voiceover: settings.voiceover,
    webSearch: settings.webSearch,
    watermark: settings.watermark,
    ...(settings.voiceover ? { voice: settings.voice, voiceLanguage: settings.voiceLanguage } : {}),
    ...(own && track ? { musicTrack: track.name } : {}),
  };
}

/**
 * The Motion page: say what the video is about, set how it is made, and start
 * it. A website address or a written brief, images if there are any, then
 * Make Video opens the new project in the studio.
 * `videoMode` is the kind of video made: "motion", or "film" on the Film page.
 */
export default function CreatePage({ videoMode = "motion" }) {
  const router = useRouter();
  const { addProject } = useProjects();
  const field = useRef(null);
  const focusField = useRef(false);
  const paid = isPaid(PLAN);

  const [mode, setMode] = useState("website");
  const [drafts, setDrafts] = useStoredState(
    DRAFT_KEY,
    { website: "", product: "" },
    cleanDrafts,
  );
  const [attachments, setAttachments] = useState([]);
  const [settings, setSettings] = useStoredState(SETTINGS_KEY, cleanSettings(null, PLAN), (saved) =>
    cleanSettings(saved, PLAN),
  );
  const [track, setTrack] = useState(null);
  const [examples, setExamples] = useStoredState(EXAMPLES_KEY, false, (saved) => saved === true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [upgrade, setUpgrade] = useState(null);
  const [message, setMessage] = useState(null);

  const text = drafts[mode];
  const closeSettings = useCallback(() => setSettingsOpen(false), []);
  const closeUpgrade = useCallback(() => setUpgrade(null), []);

  // A notice clears itself.
  useEffect(() => {
    if (message?.kind !== "notice") return undefined;
    const id = setTimeout(() => setMessage(null), 4500);
    return () => clearTimeout(id);
  }, [message]);

  // After a sentence moves to Prompt, the caret follows it into the new field.
  useEffect(() => {
    if (!focusField.current) return;
    focusField.current = false;
    field.current?.focus({ preventScroll: true });
  }, [mode]);

  function changeMode(next) {
    setMode(next);
    setMessage(null);
  }

  function changeText(value) {
    setMessage(null);
    // A sentence typed or pasted into the address field is a product brief, not a link.
    if (mode === "website" && /\s\S+\s/.test(value.trim()) && !websiteUrl(value)) {
      focusField.current = true;
      setMode("product");
      setDrafts({ ...drafts, website: "", product: value.slice(0, PROMPT.max) });
      setMessage({ kind: "notice", text: "Got it. Running that in Product mode, not a link." });
      return;
    }
    setDrafts({ ...drafts, [mode]: value });
  }

  function attach(files) {
    const limit = source.limit ?? IMAGES.max;
    if (files.some((file) => !file.type.startsWith("image/"))) {
      setMessage({ kind: "error", text: "Choose image files only." });
    } else if (attachments.length + files.length > limit) {
      setMessage({ kind: "error", text: `You can add up to ${limit} images in ${source.label} mode.` });
    } else {
      setAttachments((list) => [...list, ...files]);
      setMessage(null);
    }
  }

  function changeSettings(values) {
    setSettings((current) => ({ ...current, ...values }));
  }

  function changeTrack(file) {
    setTrack(file);
    if (!file) changeSettings({ musicSource: "score" });
  }

  /** Fills the address in from an example and puts the caret in the field. */
  const useExample = useCallback((example) => {
    setMode("website");
    setDrafts((current) => ({ ...current, website: example.domain }));
    setMessage(null);
    field.current?.focus({ preventScroll: true });
  }, [setDrafts]);

  function submit(event) {
    event.preventDefault();
    const written = text.trim();
    let source = "";
    let notes = "";

    if (mode === "website") {
      source = websiteUrl(written);
      if (!source) {
        setMessage({ kind: "error", text: "Enter a website address, such as example.com." });
        return;
      }
    } else {
      if (!written && attachments.length === 0) {
        setMessage({
          kind: "error",
          text: "Describe your product, attach product photos, or do both.",
        });
        return;
      }
      notes = written || "Product showcase";
      source = siteIn(written);
    }

    if (settings.music && settings.musicSource === "upload" && !track) {
      setSettingsOpen(true);
      setMessage({ kind: "error", text: "Add a music track, or switch back to Original score." });
      return;
    }

    const project = addProject(
      createProject({
        mode: videoMode,
        source,
        notes,
        attachments: attachments.map(({ name }) => ({ name })),
        settings: projectSettings(settings, track),
      }),
    );
    setDrafts({ ...drafts, [mode]: "" });
    setAttachments([]);
    setTrack(null);
    router.push(`/projects/${project.id}`);
  }

  const source = MODES.find((item) => item.value === mode);

  return (
    <DashboardShell title="Motion">
      <div className="app-scroll h-full overflow-y-auto">
        <div className="flex min-h-full flex-col px-4 sm:px-6">
          <div
            className={cn(
              "mx-auto flex w-full max-w-[42rem] flex-col items-center",
              // Centred while the examples are folded, top-aligned once they push past the fold.
              examples ? "pb-10 pt-16 lg:pt-28" : "my-auto py-10",
            )}
          >
            <header className="mb-6 flex flex-col items-center gap-3 text-center md:mb-10 md:gap-4">
              {paid ? (
                <span className={styles.pill}>
                  <Rocket size={15} aria-hidden="true" />
                  {PLAN_LABEL[PLAN]}
                </span>
              ) : (
                <Link href="/billing" aria-label={`${PLAN_LABEL[PLAN]}. Upgrade`} className={styles.pill}>
                  <Rocket size={15} aria-hidden="true" />
                  {PLAN_LABEL[PLAN]}
                  <span aria-hidden="true" className={styles.pillDivider} />
                  <span className={styles.pillUpgrade}>Upgrade</span>
                </Link>
              )}
              <h2 className="text-2xl font-bold tracking-tight text-balance md:text-3xl">
                What would you like to create?
              </h2>
            </header>

            <div className="w-full">
              <Composer
                mode={mode}
                modes={MODES}
                onMode={changeMode}
                imageLimit={source.limit}
                text={text}
                onText={changeText}
                attachments={attachments}
                onAttach={attach}
                onRemove={(index) =>
                  setAttachments((list) => list.filter((_, at) => at !== index))
                }
                settings={settings}
                onOpenSettings={() => setSettingsOpen(true)}
                inputRef={field}
                disabled={!text.trim() && (mode === "website" || attachments.length === 0)}
                onSubmit={submit}
                message={message}
                model={
                  <ModelSelect
                    value={settings.model}
                    plan={PLAN}
                    seconds={settings.duration}
                    onChange={(model) => changeSettings({ model })}
                    onLocked={setUpgrade}
                  />
                }
              />
            </div>

            <div className="mt-10 w-full md:mt-12">
              <ExamplesWall
                open={examples}
                onToggle={() => setExamples(!examples)}
                onMakeOne={useExample}
              />
            </div>
          </div>
        </div>
      </div>

      <SettingsModal
        open={settingsOpen}
        onClose={closeSettings}
        plan={PLAN}
        settings={settings}
        track={track}
        onChange={changeSettings}
        onTrack={changeTrack}
        onLocked={setUpgrade}
      />
      <UpgradeDialog feature={upgrade} onClose={closeUpgrade} />
    </DashboardShell>
  );
}
