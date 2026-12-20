"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useState,
} from "react";
import { UI_ACTIONS, initialUIState, uiReducer } from "./uiReducer";

const SIDEBAR_WIDTH_KEY = "motionflare-sidebar";
const UIContext = createContext(null);

/**
 * Shared dashboard UI store: desktop sidebar rail state via useReducer (persisted
 * post-mount) plus transient mobile navigation drawer visibility via useState.
 */
export function UIProvider({ children }) {
  const [state, dispatch] = useReducer(uiReducer, initialUIState);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    let collapsed = false;
    try {
      collapsed = localStorage.getItem(SIDEBAR_WIDTH_KEY) === "rail";
    } catch {
      /* storage unavailable: start expanded */
    }
    dispatch({ type: UI_ACTIONS.HYDRATE_SIDEBAR, payload: collapsed });
  }, []);

  useEffect(() => {
    if (!state.sidebarReady) return;
    try {
      localStorage.setItem(SIDEBAR_WIDTH_KEY, state.sidebarCollapsed ? "rail" : "full");
    } catch {
      /* storage unavailable: keep width for this visit only */
    }
  }, [state.sidebarCollapsed, state.sidebarReady]);

  const toggleSidebar = useCallback(() => {
    dispatch({ type: UI_ACTIONS.TOGGLE_SIDEBAR });
  }, []);

  const setSidebarCollapsed = useCallback((collapsed) => {
    dispatch({ type: UI_ACTIONS.SET_SIDEBAR_COLLAPSED, payload: collapsed });
  }, []);

  const openMobileNav = useCallback(() => setMobileNavOpen(true), []);
  const closeMobileNav = useCallback(() => setMobileNavOpen(false), []);

  const value = useMemo(
    () => ({
      sidebarCollapsed: state.sidebarCollapsed,
      toggleSidebar,
      setSidebarCollapsed,
      mobileNavOpen,
      openMobileNav,
      closeMobileNav,
      dispatch,
    }),
    [
      state.sidebarCollapsed,
      toggleSidebar,
      setSidebarCollapsed,
      mobileNavOpen,
      openMobileNav,
      closeMobileNav,
    ],
  );

  return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
}

export function useUI() {
  const context = useContext(UIContext);
  if (!context) throw new Error("useUI must be used inside UIProvider");
  return context;
}
