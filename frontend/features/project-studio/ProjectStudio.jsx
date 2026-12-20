"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { FolderOpen } from "lucide-react";
import { buttonClass } from "@/components/ui/Button";
import { bundleFor } from "@/features/projects/data/sampleProjects";
import { useProjects } from "@/store";
import { buildStages } from "./data/pipeline";
import { useGeneration } from "./hooks/useGeneration";
import ExportDialog from "./components/ExportDialog";
import GenerationPanel from "./components/GenerationPanel";
import OnItDialog from "./components/OnItDialog";
import ReadyPanel from "./components/ReadyPanel";
import SettingsDialog from "./components/SettingsDialog";
import StudioHeader from "./components/StudioHeader";
import StudioSidebar from "./components/StudioSidebar";
import styles from "./studio.module.css";

const TIP_KEY = "motionflare-tip-settings";
/** Projects this page has already greeted; a second visit gets no dialog. */
const greeted = new Set();

/** A project that only just started making its first video. */
const isFresh = (project) =>
  project.status === "generating" && Date.now() - project.createdAt < 20_000;

export default function ProjectStudio({ id }) {
  const { projects, ready } = useProjects();
  const project = projects.find((item) => item.id === id);

  // Saved projects arrive after mount, so an unknown id is only missing once they have.
  if (!project) {
    if (!ready) return null;
    return (
      <div data-dashboard className="app-shell">
        <div className="app-frame">
          <main className="app-stage">
            <div className="app-body flex items-center justify-center px-6 text-center">
              <div className="flex flex-col items-center">
                <span className="grid h-14 w-14 place-items-center rounded-2xl bg-control text-muted">
                  <FolderOpen size={24} />
                </span>
                <h1 className="mt-4 text-xl font-bold">Project not found</h1>
                <p className="mt-1 max-w-xs text-[15px] text-muted">
                  It may have been deleted, or it was made in another browser.
                </p>
                <Link href="/projects" className={buttonClass({ className: "mt-5" })}>
                  Back to projects
                </Link>
              </div>
            </div>
          </main>
        </div>
      </div>
    );
  }

  return <Studio key={project.id} project={project} />;
}

/** The studio for one project: its history on the left, the preview on the right. */
function Studio({ project }) {
  const { updateProject } = useProjects();
  const bundle = bundleFor(project.bundleId);
  const { mode, bundleId, duration } = project;
  // Only these three fields of the project reach the stages.
  const stages = useMemo(() => buildStages(project, bundle), [mode, bundleId, duration, bundle]);

  const [view, setView] = useState(project.status === "ready" ? "ready" : "generating");
  const [notes, setNotes] = useState([]);
  const [found, setFound] = useState(project.status === "ready" ? 3 : 0);
  const [panel, setPanel] = useState(true);
  const [drawer, setDrawer] = useState(false);
  const [settings, setSettings] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [tip, setTip] = useState(false);
  const [notice, setNotice] = useState(null);
  const [logo, setLogo] = useState("");
  const [onIt, setOnIt] = useState(() => isFresh(project) && !greeted.has(project.id));

  // The greeting is spent once it has been shown.
  useEffect(() => {
    if (onIt) greeted.add(project.id);
  }, [onIt, project.id]);

  const setSetting = (values) =>
    updateProject(project.id, { settings: { ...project.settings, ...values } });

  const generation = useGeneration(stages, {
    // A cancelled project waits to be started again by hand.
    autoStart: project.status === "generating",
    onComplete: () =>
      updateProject(project.id, {
        status: "ready",
        timings: [
          stages[1].duration,
          stages.slice(2).reduce((sum, stage) => sum + stage.duration, 0),
        ],
      }),
  });

  // Sources only gather: a cancelled or restarted run never takes one away.
  useEffect(() => {
    const count = generation.status === "complete" ? 3 : generation.done[0];
    setFound((current) => Math.max(current, count));
  }, [generation.status, generation.done]);

  // Let the finished stage card leave before the preview arrives.
  useEffect(() => {
    if (generation.status !== "complete") return undefined;
    const id = setTimeout(() => setView("ready"), 750);
    return () => clearTimeout(id);
  }, [generation.status]);

  // Offer the settings tip once the video has arrived, once per browser.
  useEffect(() => {
    if (view !== "ready") return undefined;
    let seen = false;
    try {
      seen = localStorage.getItem(TIP_KEY) === "1";
    } catch {
      /* storage unavailable: show the tip for this visit */
    }
    if (seen) return undefined;
    const id = setTimeout(() => setTip(true), 1600);
    return () => clearTimeout(id);
  }, [view]);

  // A notice clears itself.
  useEffect(() => {
    if (!notice) return undefined;
    const id = setTimeout(() => setNotice(null), 4500);
    return () => clearTimeout(id);
  }, [notice]);

  // A custom logo lives only for this visit.
  useEffect(() => {
    if (!logo) return undefined;
    return () => URL.revokeObjectURL(logo);
  }, [logo]);

  function dismissTip() {
    setTip(false);
    try {
      localStorage.setItem(TIP_KEY, "1");
    } catch {
      /* storage unavailable: it will show again next visit */
    }
  }

  function send(text, files) {
    setNotes((list) => [...list, { id: Date.now(), text, files }]);
    setDrawer(false);
    updateProject(project.id, { status: "generating" });
    setView("generating");
    generation.restart();
  }

  return (
    <div data-dashboard className="app-shell">
      <div className="app-frame">
        <StudioSidebar
          project={project}
          bundle={bundle}
          stages={stages}
          run={generation}
          view={view}
          notes={notes}
          found={found}
          open={drawer}
          hidden={!panel}
          onClose={() => {
            setPanel(false);
            setDrawer(false);
          }}
          onSend={send}
        />

        <main className="app-stage lg:my-2.5 lg:mr-2.5">
          <StudioHeader
            view={view}
            run={generation.status}
            panelVisible={panel}
            onOpenPanel={() => {
              setPanel(true);
              setDrawer(true);
            }}
            onSettings={() => {
              dismissTip();
              setSettings(true);
            }}
            onExport={() => setExporting(true)}
            tip={tip}
            onDismissTip={dismissTip}
          />

          <div className="app-body">
            {view === "ready" ? (
              <ReadyPanel
                key="ready"
                project={project}
                bundle={bundle}
                autoplay={generation.status === "complete"}
                logo={logo}
                onMusic={(music) => setSetting({ music })}
                onEdit={(index, note) =>
                  updateProject(project.id, { overrides: { ...project.overrides, [index]: note } })
                }
                onSettings={() => setSettings(true)}
              />
            ) : (
              <GenerationPanel
                key="generating"
                project={project}
                stages={stages}
                bundle={bundle}
                run={generation}
                onCancel={() => {
                  generation.cancel();
                  updateProject(project.id, { status: "cancelled" });
                }}
                onRestart={() => {
                  updateProject(project.id, { status: "generating" });
                  generation.restart();
                }}
              />
            )}
          </div>

          {notice ? (
            <p role="status" className={styles.toast}>
              {notice}
            </p>
          ) : null}
        </main>
      </div>

      <SettingsDialog
        open={settings}
        onClose={() => setSettings(false)}
        project={project}
        bundle={bundle}
        logo={logo}
        onLogo={(file) => setLogo(file ? URL.createObjectURL(file) : "")}
        onChange={setSetting}
      />
      <ExportDialog
        open={exporting}
        project={project}
        onClose={() => setExporting(false)}
        onExport={() => {
          setExporting(false);
          setNotice("Export is not connected yet. Your video is ready to preview.");
        }}
      />
      <OnItDialog
        open={onIt}
        mode={mode}
        seconds={Math.round(stages.reduce((sum, stage) => sum + stage.duration, 0) / 1000)}
        onClose={() => setOnIt(false)}
      />
    </div>
  );
}
