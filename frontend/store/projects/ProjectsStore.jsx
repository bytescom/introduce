"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useReducer } from "react";
import { seedProjects } from "@/features/projects/data/sampleProjects";
import {
  PROJECTS_ACTIONS,
  createInitialProjectsState,
  projectsReducer,
} from "./projectsReducer";

const STORAGE_KEY = "motionflare-projects";
const ProjectsContext = createContext(null);

function loadStoredProjects() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(saved)) return null;
    // Keep only records that still have the fields the studio reads. An empty
    // list is a real answer: all projects were deleted.
    return saved.filter((project) => project?.id && project.name && project.settings);
  } catch {
    return null;
  }
}

/**
 * Project store for the current browser using useReducer + light Context.
 * Seeds render deterministically on server/first pass; saved projects replace
 * them after mount. Also owns the global New Project dialog trigger.
 */
export function ProjectsProvider({ children }) {
  const [state, dispatch] = useReducer(projectsReducer, undefined, createInitialProjectsState);

  useEffect(() => {
    dispatch({
      type: PROJECTS_ACTIONS.HYDRATE,
      payload: loadStoredProjects() ?? seedProjects(),
    });
  }, []);

  // Wait for hydration before saving so initial seeds never overwrite user work.
  useEffect(() => {
    if (!state.ready) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.projects));
    } catch {
      /* storage unavailable: projects last for this visit only */
    }
  }, [state.projects, state.ready]);

  const addProject = useCallback((data) => {
    const project = { ...data };
    dispatch({ type: PROJECTS_ACTIONS.ADD_PROJECT, payload: project });
    return project;
  }, []);

  const updateProject = useCallback((id, changes) => {
    dispatch({ type: PROJECTS_ACTIONS.UPDATE_PROJECT, payload: { id, changes } });
  }, []);

  const removeProjects = useCallback((ids) => {
    dispatch({ type: PROJECTS_ACTIONS.REMOVE_PROJECTS, payload: ids });
  }, []);

  const openNewProject = useCallback((mode = "motion") => {
    dispatch({ type: PROJECTS_ACTIONS.OPEN_COMPOSER, payload: mode });
  }, []);

  const closeNewProject = useCallback(() => {
    dispatch({ type: PROJECTS_ACTIONS.CLOSE_COMPOSER });
  }, []);

  const value = useMemo(
    () => ({
      projects: state.projects,
      ready: state.ready,
      composer: state.composer,
      addProject,
      updateProject,
      removeProjects,
      openNewProject,
      closeNewProject,
      dispatch,
    }),
    [
      state.projects,
      state.ready,
      state.composer,
      addProject,
      updateProject,
      removeProjects,
      openNewProject,
      closeNewProject,
    ],
  );

  return <ProjectsContext.Provider value={value}>{children}</ProjectsContext.Provider>;
}

export function useProjects() {
  const context = useContext(ProjectsContext);
  if (!context) throw new Error("useProjects must be used inside ProjectsProvider");
  return context;
}
