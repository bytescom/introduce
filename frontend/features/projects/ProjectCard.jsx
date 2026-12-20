"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  Check,
  Clock,
  EllipsisVertical,
  FolderOpen,
  LoaderCircle,
  Trash2,
} from "lucide-react";
import AnchoredMenu from "@/components/ui/AnchoredMenu";
import { buttonClass } from "@/components/ui/Button";
import RelativeTime from "@/components/ui/RelativeTime";
import { cn } from "@/lib/cn";
import { MENU_ITEM, MENU_SURFACE } from "@/components/layout/AppSidebar";
import { bundleFor } from "./data/sampleProjects";
import styles from "./projects.module.css";

function Meta({ project, status }) {
  return (
    <p className="mt-1.5 flex items-center gap-1.5 text-[13px] text-muted">
      {status === "generating" ? (
        <span className="flex items-center gap-1.5 text-status-rendering">
          <LoaderCircle size={14} className="animate-spin" />
          Generating…
        </span>
      ) : status === "cancelled" ? (
        "Cancelled"
      ) : (
        "Ready"
      )}
      <span className="ml-auto flex items-center gap-1.5">
        <Clock size={14} />
        <RelativeTime date={project.createdAt} />
      </span>
    </p>
  );
}

/** A project in the grid: its poster, name and state. Manage mode turns it into a checkbox. */
export default function ProjectCard({ project, manage, selected, onToggle, onDelete }) {
  const router = useRouter();
  const bundle = bundleFor(project.bundleId);
  const { status } = project;
  const href = `/projects/${project.id}`;
  const anchor = useRef(null);
  const [menu, setMenu] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Deleting asks for a second press, so one slip cannot remove a project.
  function remove() {
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    setMenu(false);
    onDelete(project.id);
  }

  const thumbnail = (
    <div className="relative aspect-video overflow-hidden bg-soft-white">
      <img src={bundle.poster.src} alt="" className="h-full w-full object-cover object-top" />
      <span className="absolute right-3 top-3 rounded-xl bg-black/45 px-3 py-1.5 text-[13px] font-semibold text-white backdrop-blur-md">
        {project.mode === "film" ? "Film" : "Motion"}
      </span>
      {status === "generating" ? (
        <span aria-hidden="true" className={cn("absolute inset-0", styles.shimmer)} />
      ) : null}
      {manage ? (
        <span
          aria-hidden="true"
          className="absolute left-3 top-3 grid h-6 w-6 place-items-center rounded-md border-2 border-white bg-black/30 backdrop-blur-md"
        >
          {selected ? <Check size={14} className="text-white" /> : null}
        </span>
      ) : null}
    </div>
  );

  const details = (
    <div className="px-4 pb-4 pt-3">
      <p className="truncate text-[15px] font-semibold">{project.name}</p>
      <Meta project={project} status={status} />
    </div>
  );

  if (manage) {
    return (
      <div
        role="checkbox"
        aria-checked={selected}
        aria-label={`Select ${project.name}`}
        tabIndex={0}
        data-selected={selected}
        className={styles.card}
        onClick={() => onToggle(project.id)}
        onKeyDown={(event) => {
          if (event.key === " " || event.key === "Enter") {
            event.preventDefault();
            onToggle(project.id);
          }
        }}
      >
        {thumbnail}
        {details}
      </div>
    );
  }

  return (
    <article className={styles.card}>
      <Link
        href={href}
        aria-label={`Open ${project.name}`}
        className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-inset"
      >
        {thumbnail}
      </Link>
      <div className="flex items-start gap-1 pr-2.5">
        <div className="min-w-0 flex-1">
          <Link
            href={href}
            className="block truncate px-4 pt-3 text-[15px] font-semibold text-primary transition-colors hover:text-brand"
          >
            {project.name}
          </Link>
          <div className="px-4 pb-4">
            <Meta project={project} status={status} />
          </div>
        </div>
        <div ref={anchor} className="relative pt-2.5">
          <button
            type="button"
            aria-label="Project options"
            aria-haspopup="menu"
            aria-expanded={menu}
            className={buttonClass({ variant: "quiet", size: "icon-sm" })}
            onClick={() => {
              setConfirmDelete(false);
              setMenu(!menu);
            }}
          >
            <EllipsisVertical size={18} />
          </button>
          <AnchoredMenu
            anchorRef={anchor}
            open={menu}
            onClose={() => setMenu(false)}
            label="Project options"
            className={MENU_SURFACE}
          >
            <button
              type="button"
              className={MENU_ITEM}
              onClick={() => {
                setMenu(false);
                router.push(href);
              }}
            >
              <FolderOpen size={18} className="text-muted" />
              Open project
            </button>
            <button
              type="button"
              className={cn(MENU_ITEM, "text-status-danger")}
              onClick={remove}
            >
              <Trash2 size={18} />
              {confirmDelete ? "Click again to delete" : "Delete"}
            </button>
          </AnchoredMenu>
        </div>
      </div>
    </article>
  );
}
