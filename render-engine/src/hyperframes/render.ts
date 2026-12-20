import fs from "node:fs";
import path from "node:path";
import { createRenderJob, executeRenderJob, type RenderJob } from "@hyperframes/producer";
import { initializeRuntimeEnvironment, renderSemaphore } from "../runtime.js";

export interface RenderCompositionRequest {
  projectId: string;
  bundleDir: string;
  outputPath: string;
  entryFile?: string;
  fps?: number;
  quality?: "draft" | "standard" | "high";
  onProgress?: (progressPct: number, stage: string, message: string) => void;
}

export interface RenderCompositionResult {
  projectId: string;
  jobId: string;
  outputPath: string;
  byteSize: number;
  durationSeconds: number | null;
  totalFrames: number | null;
  status: string;
}

export async function renderComposition(
  req: RenderCompositionRequest,
): Promise<RenderCompositionResult> {
  const binaries = initializeRuntimeEnvironment();
  if (!binaries.chromePath) {
    throw new Error("No Chrome/Chromium binary available for @hyperframes/producer.");
  }
  if (!binaries.ffmpegPath) {
    throw new Error("No FFmpeg binary available on PATH or @ffmpeg-installer/ffmpeg.");
  }

  const entryFile = req.entryFile ?? "index.html";
  const entryPath = path.join(req.bundleDir, entryFile);
  if (!fs.existsSync(entryPath)) {
    throw new Error(`Bundle entry file missing: ${entryPath}`);
  }

  fs.mkdirSync(path.dirname(req.outputPath), { recursive: true });

  return renderSemaphore.run(async () => {
    const job: RenderJob = createRenderJob({
      fps: { num: req.fps ?? 30, den: 1 },
      quality: req.quality ?? "high",
      format: "mp4",
      entryFile,
    });

    await executeRenderJob(job, req.bundleDir, req.outputPath, (currentJob, message) => {
      req.onProgress?.(
        Math.round(currentJob.progress ?? 0),
        currentJob.currentStage ?? "rendering",
        message,
      );
    });

    if (!fs.existsSync(req.outputPath)) {
      throw new Error(`Render finished without producing output file: ${req.outputPath}`);
    }

    const stats = fs.statSync(req.outputPath);
    return {
      projectId: req.projectId,
      jobId: job.id,
      outputPath: req.outputPath,
      byteSize: stats.size,
      durationSeconds: job.duration ?? null,
      totalFrames: job.totalFrames ?? null,
      status: job.status,
    };
  });
}
