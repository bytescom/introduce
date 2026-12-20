import fs from "node:fs";
import path from "node:path";
import { openComposition } from "@hyperframes/sdk";
import { lintComposition, type LintResponse } from "./lint.js";

export interface PatchRequest {
  bundleDir: string;
  entryFile?: string;
  textUpdates?: Record<string, string>;
  styleUpdates?: Record<string, Record<string, string | null>>;
  variables?: Record<string, string | number | boolean>;
}

export interface PatchResponse {
  ok: boolean;
  patchedElements: string[];
  patchedVariables: string[];
  lint: LintResponse;
}

export async function patchComposition(req: PatchRequest): Promise<PatchResponse> {
  const entryPath = path.join(req.bundleDir, req.entryFile ?? "index.html");
  if (!fs.existsSync(entryPath)) {
    throw new Error(`Composition entry file not found: ${entryPath}`);
  }

  const html = fs.readFileSync(entryPath, "utf-8");
  const comp = await openComposition(html, { history: false });
  const patchedElements: string[] = [];
  const patchedVariables: string[] = [];

  try {
    if (req.textUpdates) {
      for (const [id, text] of Object.entries(req.textUpdates)) {
        if (comp.getElement(id)) {
          comp.setText(id, text);
          patchedElements.push(id);
        }
      }
    }

    if (req.styleUpdates) {
      for (const [id, styles] of Object.entries(req.styleUpdates)) {
        if (comp.getElement(id)) {
          comp.setStyle(id, styles);
          if (!patchedElements.includes(id)) patchedElements.push(id);
        }
      }
    }

    if (req.variables) {
      const declaredIds = new Set(comp.listVariables().map((v) => v.id));
      const allElements = comp.getElements();

      for (const [key, value] of Object.entries(req.variables)) {
        if (declaredIds.has(key)) {
          comp.setVariableValue(key, value);
          patchedVariables.push(key);
        }

        // Also match convenience data-slot attributes, direct hf-id keys, or hf-<key>
        for (const el of allElements) {
          if (
            el.attributes["data-slot"] === key ||
            el.id === key ||
            el.id === `hf-${key}`
          ) {
            if (typeof value === "string") {
              if (key.toLowerCase().includes("color") || key.toLowerCase().includes("accent")) {
                comp.setStyle(el.scopedId, { color: value });
              } else {
                comp.setText(el.scopedId, value);
              }
              if (!patchedElements.includes(el.scopedId)) patchedElements.push(el.scopedId);
            }
          }
        }
      }
    }

    const updatedHtml = comp.serialize();
    fs.writeFileSync(entryPath, updatedHtml, "utf-8");
  } finally {
    comp.dispose();
  }

  const lint = await lintComposition({
    bundleDir: req.bundleDir,
    entryFile: req.entryFile ?? "index.html",
  });

  return {
    ok: lint.ok,
    patchedElements,
    patchedVariables,
    lint,
  };
}
