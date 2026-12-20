import path from "node:path";
import express, { type NextFunction, type Request, type Response } from "express";
import { z } from "zod";
import { captureWebsite } from "./capture/captureWebsite.js";
import { assertSafePublicUrl } from "./capture/ssrf.js";
import { lintComposition } from "./hyperframes/lint.js";
import { patchComposition } from "./hyperframes/patch.js";
import { renderComposition } from "./hyperframes/render.js";
import {
  captureSemaphore,
  initializeRuntimeEnvironment,
  renderSemaphore,
} from "./runtime.js";
import { listTemplates, materializeTemplate } from "./templates/index.js";

const PORT = Number(process.env.RENDER_ENGINE_PORT ?? 4100);
const RENDER_SECRET = process.env.RENDER_ENGINE_SECRET ?? "";

const binaries = initializeRuntimeEnvironment();

const app = express();
app.use(express.json({ limit: "10mb" }));

function requireRenderSecret(req: Request, res: Response, next: NextFunction): void {
  if (!RENDER_SECRET) {
    next();
    return;
  }
  const provided = req.header("x-render-secret") ?? "";
  if (provided !== RENDER_SECRET) {
    res.status(401).json({ error: "Unauthorized render-engine request" });
    return;
  }
  next();
}

app.get("/health", (_req: Request, res: Response) => {
  res.json({
    status: "ok",
    service: "render-engine",
    port: PORT,
    concurrency: {
      captures: captureSemaphore.stats(),
      renders: renderSemaphore.stats(),
    },
    chromePathFound: Boolean(binaries.chromePath),
    ffmpegPathFound: Boolean(binaries.ffmpegPath),
    ffprobePathFound: Boolean(binaries.ffprobePath),
  });
});

const CaptureSchema = z.object({
  url: z.string().url(),
  projectId: z.string().min(1),
  outputDir: z.string().min(1).optional(),
  timeoutMs: z.number().int().min(5000).max(180000).optional(),
});

const LintSchema = z
  .object({
    html: z.string().min(1).optional(),
    bundleDir: z.string().min(1).optional(),
    entryFile: z.string().min(1).optional(),
    checkMediaUrls: z.boolean().optional(),
    strictAll: z.boolean().optional(),
  })
  .refine((data) => Boolean(data.html || data.bundleDir), {
    message: "Provide either html or bundleDir",
  });

const RenderSchema = z.object({
  projectId: z.string().min(1),
  bundleDir: z.string().min(1),
  outputPath: z.string().min(1),
  entryFile: z.string().min(1).optional(),
  fps: z.number().int().min(12).max(60).optional(),
  quality: z.enum(["draft", "standard", "high"]).optional(),
  stream: z.boolean().optional(),
});

const PatchSchema = z.object({
  bundleDir: z.string().min(1),
  entryFile: z.string().min(1).optional(),
  textUpdates: z.record(z.string()).optional(),
  styleUpdates: z.record(z.record(z.string().nullable())).optional(),
  variables: z.record(z.union([z.string(), z.number(), z.boolean()])).optional(),
});

const MaterializeSchema = z.object({
  templateId: z.string().min(1),
  bundleDir: z.string().min(1),
  variables: z.record(z.union([z.string(), z.number(), z.boolean()])).default({}),
});

app.post("/internal/capture", requireRenderSecret, async (req: Request, res: Response) => {
  const parsed = CaptureSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid capture payload", details: parsed.error.flatten() });
    return;
  }
  try {
    assertSafePublicUrl(parsed.data.url);
    const result = await captureWebsite(parsed.data);
    res.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Capture failed";
    const statusCode =
      message.includes("Blocked") ||
      message.includes("Disallowed") ||
      message.includes("disallowed IP")
        ? 400
        : 500;
    res.status(statusCode).json({ error: message });
  }
});

app.post("/internal/lint", requireRenderSecret, async (req: Request, res: Response) => {
  const parsed = LintSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid lint payload", details: parsed.error.flatten() });
    return;
  }
  try {
    const report = await lintComposition(parsed.data);
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Lint failed" });
  }
});

app.post("/internal/patch", requireRenderSecret, async (req: Request, res: Response) => {
  const parsed = PatchSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid patch payload", details: parsed.error.flatten() });
    return;
  }
  try {
    const result = await patchComposition(parsed.data);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err instanceof Error ? err.message : "Patch failed" });
  }
});

app.post("/internal/render", requireRenderSecret, async (req: Request, res: Response) => {
  const parsed = RenderSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid render payload", details: parsed.error.flatten() });
    return;
  }

  const wantsStream =
    Boolean(parsed.data.stream) || (req.header("accept") ?? "").includes("text/event-stream");

  if (!wantsStream) {
    try {
      const result = await renderComposition(parsed.data);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : "Render failed" });
    }
    return;
  }

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  const writeEvent = (event: string, payload: unknown) => {
    res.write(`event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`);
  };

  try {
    const result = await renderComposition({
      ...parsed.data,
      onProgress: (progressPct, stage, message) => {
        writeEvent("progress", { progressPct, stage, message });
      },
    });
    writeEvent("complete", result);
  } catch (err) {
    writeEvent("error", { error: err instanceof Error ? err.message : "Render failed" });
  } finally {
    res.end();
  }
});

app.get("/internal/templates", requireRenderSecret, (req: Request, res: Response) => {
  const modeParam = req.query.mode;
  const mode =
    modeParam === "website" || modeParam === "product" ? modeParam : undefined;
  res.json({ templates: listTemplates(mode) });
});

app.post(
  "/internal/templates/materialize",
  requireRenderSecret,
  (req: Request, res: Response) => {
    const parsed = MaterializeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Invalid materialize payload", details: parsed.error.flatten() });
      return;
    }
    try {
      const out = materializeTemplate(
        parsed.data.templateId,
        parsed.data.variables,
        path.resolve(parsed.data.bundleDir),
      );
      res.json(out);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : "Materialize failed" });
    }
  },
);

app.listen(PORT, "127.0.0.1", () => {
  console.log(`render-engine listening on http://127.0.0.1:${PORT}`);
});
