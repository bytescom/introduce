"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { FolderOpen, Plus, Search, SlidersHorizontal, Trash2, X } from "lucide-react";
import Button from "@/components/ui/Button";
import { cn } from "@/lib/cn";
import DashboardShell from "@/components/layout/DashboardShell";
import NewProjectDialog from "./NewProjectDialog";
import ProjectCard from "./ProjectCard";
import { useProjects } from "@/store";
import styles from "./projects.module.css";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "motion", label: "Motion" },
  { value: "film", label: "Film" },
];

export default function ProjectsPage() {
  const router = useRouter();
  const { projects, composer, openNewProject, closeNewProject, addProject, removeProjects } =
    useProjects();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [manage, setManage] = useState(false);
  const [selected, setSelected] = useState([]);

  const search = query.trim().toLowerCase();
  const visible = projects.filter(
    (project) =>
      (filter === "all" || project.mode === filter) &&
      project.name.toLowerCase().includes(search),
  );

  // A selection left behind by a deleted project is dropped with it.
  useEffect(() => {
    setSelected((list) => list.filter((id) => projects.some((project) => project.id === id)));
  }, [projects]);

  function exitManage() {
    setManage(false);
    setSelected([]);
  }

  function toggle(id) {
    setSelected((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]));
  }

  function create(data) {
    closeNewProject();
    router.push(`/projects/${addProject(data).id}`);
  }

  const none = projects.length === 0;

  return (
    <DashboardShell
      title="Projects"
      lead="Every video you’ve made."
      actions={
        <Button onClick={() => openNewProject("motion")}>
          <Plus size={18} />
          New Project
        </Button>
      }
    >
      <div className="app-scroll h-full overflow-y-auto">
        <div className="mx-auto max-w-[96rem] px-5 pb-24 pt-5 sm:px-8 lg:px-10">
          <div className={cn("flex flex-wrap items-center gap-3", styles.rise)}>
            <label className="relative block w-full max-w-sm">
              <Search
                size={18}
                className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted"
              />
              <input
                type="text"
                aria-label="Search projects"
                placeholder="Search projects..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                className="h-12 w-full rounded-2xl border border-[var(--lg-border)] bg-[var(--lg-surface)] pl-11 pr-10 text-[15px] text-primary shadow-[var(--lg-specular)] outline-none transition-[border-color,box-shadow,background-color] duration-200 placeholder:text-muted hover:bg-[var(--lg-surface-strong)] focus:border-brand/60 focus:ring-2 focus:ring-brand/20"
              />
              {query ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery("")}
                  className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-lg text-muted transition-colors hover:bg-primary/5 hover:text-primary"
                >
                  <X size={16} />
                </button>
              ) : null}
            </label>

            <div className="ml-auto flex flex-wrap items-center gap-3">
              <div role="group" aria-label="Show projects" className="app-segmented">
                {FILTERS.map(({ value, label }) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={filter === value}
                    className="app-segment"
                    onClick={() => setFilter(value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <Button
                size="lg"
                aria-pressed={manage}
                className={cn(
                  "rounded-[var(--radius-control)]",
                  manage && "border-brand/50 bg-primary text-on-primary hover:bg-primary/90",
                )}
                onClick={() => (manage ? exitManage() : setManage(true))}
              >
                <SlidersHorizontal size={16} />
                {manage ? "Done" : "Manage"}
              </Button>
            </div>
          </div>

          {visible.length ? (
            <ul className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {visible.map((project, index) => (
                <li key={project.id} className={styles.rise} style={{ "--i": index + 2 }}>
                  <ProjectCard
                    project={project}
                    manage={manage}
                    selected={selected.includes(project.id)}
                    onToggle={toggle}
                    onDelete={(id) => removeProjects([id])}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <div
              className={cn(
                "mt-7 flex flex-col items-center rounded-2xl border border-dashed border-edge bg-surface/50 px-6 py-16 text-center",
                styles.rise,
              )}
              style={{ "--i": 2 }}
            >
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-control text-muted">
                <FolderOpen size={24} />
              </span>
              <h2 className="mt-4 text-lg font-semibold">
                {none ? "No projects yet" : "No projects found"}
              </h2>
              <p className="mt-1 max-w-sm text-[15px] text-muted">
                {none ? "Your first video will show up here." : "Try another search or filter."}
              </p>
              <Button
                className="mt-5"
                onClick={() => (none ? openNewProject("motion") : (setQuery(""), setFilter("all")))}
              >
                {none ? "New Project" : "Clear filters"}
              </Button>
            </div>
          )}

          {manage ? (
            <div className="sticky bottom-5 z-20 mt-6 flex justify-center">
              <div
                className={cn(
                  "flex items-center gap-2 rounded-2xl border border-[var(--lg-border)] bg-[var(--lg-surface-strong)] p-1.5 pl-4 backdrop-blur-xl shadow-[var(--lg-shadow),var(--lg-specular)]",
                  styles.bar,
                )}
              >
                <span aria-live="polite" className="mr-1 text-sm text-muted">
                  {selected.length} selected
                </span>
                <Button
                  variant="danger"
                  size="sm"
                  disabled={!selected.length}
                  onClick={() => {
                    removeProjects(selected);
                    setSelected([]);
                  }}
                >
                  <Trash2 size={16} />
                  Delete
                </Button>
                <Button size="sm" onClick={exitManage}>
                  Done
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      </div>

      <NewProjectDialog
        open={composer !== null}
        mode={composer?.mode ?? "motion"}
        onClose={closeNewProject}
        onCreate={create}
      />
    </DashboardShell>
  );
}
