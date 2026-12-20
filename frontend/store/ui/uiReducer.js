export const UI_ACTIONS = {
  HYDRATE_SIDEBAR: "ui/hydrateSidebar",
  TOGGLE_SIDEBAR: "ui/toggleSidebar",
  SET_SIDEBAR_COLLAPSED: "ui/setSidebarCollapsed",
};

export const initialUIState = {
  sidebarCollapsed: false,
  sidebarReady: false,
};

export function uiReducer(state, action) {
  switch (action.type) {
    case UI_ACTIONS.HYDRATE_SIDEBAR:
      return {
        ...state,
        sidebarCollapsed: Boolean(action.payload),
        sidebarReady: true,
      };
    case UI_ACTIONS.TOGGLE_SIDEBAR:
      return {
        ...state,
        sidebarCollapsed: !state.sidebarCollapsed,
      };
    case UI_ACTIONS.SET_SIDEBAR_COLLAPSED:
      return {
        ...state,
        sidebarCollapsed: Boolean(action.payload),
      };
    default:
      return state;
  }
}
