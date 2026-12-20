import fs from "node:fs";
import path from "node:path";
import {
  lintHyperframeHtml,
  lintMediaUrls,
  lintProject,
  shouldBlockRender,
  type HyperframeLintFinding,
} from "@hyperframes/lint";

export interface LintRequest {
  html?: string;
  bundleDir?: string;
  entryFile?: string;
  checkMediaUrls?: boolean;
  strictAll?: boolean;
}

export interface LintResponse {
  ok: boolean;
  shouldBlockRender: boolean;
  errorCount: number;
  warningCount: number;
  infoCount: number;
  findings: HyperframeLintFinding[];
}

export async function lintComposition(req: LintRequest): Promise<LintResponse> {
  if (!req.html && !req.bundleDir) {
    throw new Error("Either html or bundleDir must be provided to lintComposition.");
  }

  if (req.bundleDir) {
    const resolvedEntry = req.entryFile
      ? path.resolve(req.bundleDir, req.entryFile)
      : undefined;
    const projectResult = await lintProject(req.bundleDir, resolvedEntry, { host: "cli" });
    const findings = projectResult.results.flatMap((entry) => entry.result.findings);

    if (req.checkMediaUrls) {
      const entryPath = resolvedEntry ?? path.resolve(req.bundleDir, "index.html");
      if (fs.existsSync(entryPath)) {
        const mediaFindings = await lintMediaUrls(fs.readFileSync(entryPath, "utf-8"));
        findings.push(...mediaFindings);
      }
    }

    const blocked = shouldBlockRender(
      true,
      Boolean(req.strictAll),
      projectResult.totalErrors,
      projectResult.totalWarnings,
    );

    return {
      ok: projectResult.totalErrors === 0 && !blocked,
      shouldBlockRender: blocked,
      errorCount: projectResult.totalErrors,
      warningCount: projectResult.totalWarnings,
      infoCount: projectResult.totalInfos,
      findings,
    };
  }

  const html = req.html!;
  const result = await lintHyperframeHtml(html, { filePath: "index.html", host: "cli" });
  const findings = [...result.findings];
  if (req.checkMediaUrls) {
    const mediaFindings = await lintMediaUrls(html);
    findings.push(...mediaFindings);
  }

  const errorCount = findings.filter((f) => f.severity === "error").length;
  const warningCount = findings.filter((f) => f.severity === "warning").length;
  const infoCount = findings.filter((f) => f.severity === "info").length;
  const blocked = shouldBlockRender(true, Boolean(req.strictAll), errorCount, warningCount);

  return {
    ok: errorCount === 0 && !blocked,
    shouldBlockRender: blocked,
    errorCount,
    warningCount,
    infoCount,
    findings,
  };
}
