"use client";

import { ProjectsProvider } from "./projects/ProjectsStore";
import { UIProvider } from "./ui/UIStore";

/** Composes global lightweight stores at the root layout. */
export default function StoreProvider({ children }) {
  return (
    <UIProvider>
      <ProjectsProvider>{children}</ProjectsProvider>
    </UIProvider>
  );
}
