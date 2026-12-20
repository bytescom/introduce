import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RENDER_ENGINE_ROOT = path.resolve(__dirname, "..", "..");

function resolveTemplatesBaseDir(): string {
  const localWebsite = path.join(__dirname, "website");
  if (fs.existsSync(localWebsite)) return __dirname;
  return path.join(RENDER_ENGINE_ROOT, "src", "templates");
}

function resolveGsapBundlePath(): string {
  const candidate = path.join(RENDER_ENGINE_ROOT, "node_modules", "gsap", "dist", "gsap.min.js");
  if (!fs.existsSync(candidate)) {
    throw new Error(`GSAP runtime not found at ${candidate}`);
  }
  return candidate;
}

export interface TemplateMetadata {
  id: string;
  mode: "website" | "product";
  name: string;
  description: string;
  file: string;
  editableSlots: string[];
}

const COMMON_SLOTS = [
  "brandName",
  "headline",
  "subhead",
  "featureTitle",
  "featureBody",
  "ctaText",
  "domain",
  "accentColor",
  "bgColor",
  "duration",
];

export const TEMPLATES: readonly TemplateMetadata[] = [
  {
    id: "website/browser-device-stage",
    mode: "website",
    name: "Browser Device Stage",
    description: "Hero headline over an animated desktop browser window framing the site.",
    file: "website/browser-device-stage.html",
    editableSlots: COMMON_SLOTS,
  },
  {
    id: "website/app-showcase",
    mode: "website",
    name: "App Showcase",
    description: "Split-screen copy lockup paired with staggered value cards.",
    file: "website/app-showcase.html",
    editableSlots: COMMON_SLOTS,
  },
  {
    id: "website/cursor-zoom",
    mode: "website",
    name: "Cursor Zoom",
    description: "Animated pointer gliding to CTA followed by a smooth focus zoom.",
    file: "website/cursor-zoom.html",
    editableSlots: COMMON_SLOTS,
  },
  {
    id: "website/cta-lockup",
    mode: "website",
    name: "CTA Lockup",
    description: "High-impact closing scene with brand badge, headline, and CTA.",
    file: "website/cta-lockup.html",
    editableSlots: COMMON_SLOTS,
  },
  {
    id: "website/feature-grid-pulse",
    mode: "website",
    name: "Feature Grid Pulse",
    description: "Three-column feature cards staggering in beneath a bold header.",
    file: "website/feature-grid-pulse.html",
    editableSlots: COMMON_SLOTS,
  },
  {
    id: "website/social-proof-strip",
    mode: "website",
    name: "Social Proof Strip",
    description: "Editorial quote lockup paired with three key proof metrics.",
    file: "website/social-proof-strip.html",
    editableSlots: COMMON_SLOTS,
  },
  {
    id: "product/product-turntable",
    mode: "product",
    name: "Product Turntable",
    description: "Hero product pedestal with rotating accent ring and callout.",
    file: "product/product-turntable.html",
    editableSlots: COMMON_SLOTS,
  },
  {
    id: "product/exploded-stack",
    mode: "product",
    name: "Exploded Stack",
    description: "Three modular product layers fanning outward cleanly.",
    file: "product/exploded-stack.html",
    editableSlots: COMMON_SLOTS,
  },
  {
    id: "product/orbit-card",
    mode: "product",
    name: "Orbit Card",
    description: "Floating feature pills orbiting a central product card.",
    file: "product/orbit-card.html",
    editableSlots: COMMON_SLOTS,
  },
  {
    id: "product/glass-hero",
    mode: "product",
    name: "Glass Hero",
    description: "Translucent studio card over ambient dual-tone gradient light.",
    file: "product/glass-hero.html",
    editableSlots: COMMON_SLOTS,
  },
  {
    id: "product/spec-ticker",
    mode: "product",
    name: "Spec Ticker",
    description: "Four-column hardware/product specification grid stagger.",
    file: "product/spec-ticker.html",
    editableSlots: COMMON_SLOTS,
  },
  {
    id: "product/launch-countdown-cta",
    mode: "product",
    name: "Launch Countdown CTA",
    description: "Bold product launch end-card with badge and call-to-action.",
    file: "product/launch-countdown-cta.html",
    editableSlots: COMMON_SLOTS,
  },
];

export function listTemplates(mode?: "website" | "product"): TemplateMetadata[] {
  return mode ? TEMPLATES.filter((t) => t.mode === mode) : [...TEMPLATES];
}

export function getTemplate(id: string): TemplateMetadata {
  const found = TEMPLATES.find((t) => t.id === id);
  if (!found) {
    throw new Error(`Unknown template id: ${id}`);
  }
  return found;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function safeHexColor(raw: unknown, fallback: string): string {
  if (typeof raw === "string" && /^#[0-9a-fA-F]{6}$/.test(raw.trim())) {
    return raw.trim();
  }
  return fallback;
}

export function materializeTemplate(
  templateId: string,
  variables: Record<string, string | number | boolean>,
  bundleDir: string,
): { templateId: string; bundleDir: string; entryPath: string } {
  const meta = getTemplate(templateId);
  const templatePath = path.join(resolveTemplatesBaseDir(), meta.file);
  let html = fs.readFileSync(templatePath, "utf-8");

  const durationNum = Math.max(1, Math.min(60, Number(variables.duration ?? 5) || 5));
  const merged: Record<string, string> = {
    brandName: escapeHtml(String(variables.brandName ?? "FramePulse")),
    headline: escapeHtml(String(variables.headline ?? "Ship launch videos in seconds.")),
    subhead: escapeHtml(
      String(variables.subhead ?? "Deterministic HTML5 + GSAP compositions rendered at 1080p."),
    ),
    featureTitle: escapeHtml(String(variables.featureTitle ?? "Studio Motion")),
    featureBody: escapeHtml(
      String(variables.featureBody ?? "Frame-accurate timelines ready for social & product drops."),
    ),
    ctaText: escapeHtml(String(variables.ctaText ?? "Get Started")),
    domain: escapeHtml(String(variables.domain ?? "framepulse.app")),
    accentColor: safeHexColor(variables.accentColor, "#6c5ce7"),
    bgColor: safeHexColor(variables.bgColor, "#090b10"),
    duration: String(durationNum),
  };

  for (const [key, val] of Object.entries(merged)) {
    html = html.replaceAll(`{{${key}}}`, val);
  }

  fs.mkdirSync(bundleDir, { recursive: true });
  const entryPath = path.join(bundleDir, "index.html");
  fs.writeFileSync(entryPath, html, "utf-8");
  fs.copyFileSync(resolveGsapBundlePath(), path.join(bundleDir, "gsap.min.js"));

  return { templateId: meta.id, bundleDir, entryPath };
}
