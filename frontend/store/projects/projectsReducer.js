import { seedProjects } from "@/features/projects/data/sampleProjects";

export const PROJECTS_ACTIONS = {
  HYDRATE: "projects/hydrate",
  ADD_PROJECT: "projects/add",
  UPDATE_PROJECT: "projects/update",
  REMOVE_PROJECTS: "projects/remove",
  OPEN_COMPOSER: "projects/openComposer",
  CLOSE_COMPOSER: "projects/closeComposer",
};

export function createInitialProjectsState() {
  return {
    projects: seedProjects(),
    ready: false,
    composer: null,
  };
}

export function projectsReducer(state, action) {
  switch (action.type) {
    case PROJECTS_ACTIONS.HYDRATE:
      return {
        ...state,
        projects: action.payload,
        ready: true,
      };
    case PROJECTS_ACTIONS.ADD_PROJECT:
      return {
        ...state,
        projects: [action.payload, ...state.projects],
      };
    case PROJECTS_ACTIONS.UPDATE_PROJECT:
      return {
        ...state,
        projects: state.projects.map((project) =>
          project.id === action.payload.id ? { ...project, ...action.payload.changes } : project,
        ),
      };
    case PROJECTS_ACTIONS.REMOVE_PROJECTS:
      return {
        ...state,
        projects: state.projects.filter((project) => !action.payload.includes(project.id)),
      };
    case PROJECTS_ACTIONS.OPEN_COMPOSER:
      return {
        ...state,
        composer: { mode: action.payload },
      };
    case PROJECTS_ACTIONS.CLOSE_COMPOSER:
      return {
        ...state,
        composer: null,
      };
    default:
      return state;
  }
}
