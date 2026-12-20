import { Clapperboard, CreditCard, Folder, LayoutGrid, Palette, Plug } from "lucide-react";

/** Signed-out account shown until sign-in is connected. */
export const ACCOUNT = {
  name: "Alex Morgan",
  email: "alex@example.com",
  initial: "A",
};

/**
 * Motion opens the composer page; Film still starts a new project from the
 * dialog; the rest open their own page.
 */
export const NAV = [
  { key: "motion", label: "Motion", icon: LayoutGrid, href: "/motion" },
  { key: "film", label: "Film", icon: Clapperboard, create: "film", badge: "vs Motion" },
  { key: "projects", label: "Projects", icon: Folder, href: "/projects" },
  { key: "brands", label: "Brands", icon: Palette, href: "/brands" },
  { key: "mcp", label: "MCP", icon: Plug, href: "/mcp" },
  { key: "billing", label: "Billing", icon: CreditCard, href: "/billing" },
];

/** Empty-state copy for the pages that are not built yet. */
export const COMING_SOON = {
  brands: { title: "Brands", lead: "Brand kits are not part of this build yet. They will keep every logo, color and font in one place." },
  mcp: { title: "MCP", lead: "Connecting introduce to ChatGPT and Claude is not part of this build yet." },
  billing: { title: "Billing", lead: "Plans, credits and invoices are not part of this build yet." },
};
