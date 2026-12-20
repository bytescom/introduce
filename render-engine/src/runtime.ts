import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);

export const MAX_CONCURRENT_CAPTURES = Math.max(
  1,
  Number(process.env.MAX_CONCURRENT_CAPTURES ?? 2),
);
export const MAX_CONCURRENT_RENDERS = Math.max(
  1,
  Number(process.env.MAX_CONCURRENT_RENDERS ?? 1),
);

export class Semaphore {
  public readonly max: number;
  private _active = 0;
  private readonly waitQueue: Array<() => void> = [];

  constructor(max: number) {
    this.max = max;
  }

  get active(): number {
    return this._active;
  }

  get queued(): number {
    return this.waitQueue.length;
  }

  stats(): { max: number; active: number; queued: number } {
    return { max: this.max, active: this._active, queued: this.waitQueue.length };
  }

  async run<T>(task: () => Promise<T>): Promise<T> {
    if (this._active >= this.max) {
      await new Promise<void>((resolve) => {
        this.waitQueue.push(resolve);
      });
    }
    this._active += 1;
    try {
      return await task();
    } finally {
      this._active -= 1;
      const next = this.waitQueue.shift();
      if (next) next();
    }
  }
}

export const captureSemaphore = new Semaphore(MAX_CONCURRENT_CAPTURES);
export const renderSemaphore = new Semaphore(MAX_CONCURRENT_RENDERS);

export function resolveChromePath(): string | null {
  const candidates = [
    process.env.CHROME_EXECUTABLE_PATH?.trim(),
    process.env.HYPERFRAMES_BROWSER_PATH?.trim(),
    process.env.PRODUCER_HEADLESS_SHELL_PATH?.trim(),
  ].filter((p): p is string => Boolean(p));

  if (process.platform === "win32") {
    candidates.push(
      "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
      "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
      "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
    );
  } else if (process.platform === "darwin") {
    candidates.push(
      "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
      "/Applications/Chromium.app/Contents/MacOS/Chromium",
    );
  } else {
    candidates.push(
      "/usr/bin/google-chrome",
      "/usr/bin/chromium",
      "/usr/bin/chromium-browser",
    );
  }

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }
  return null;
}

export interface BinaryPaths {
  chromePath: string | null;
  ffmpegPath: string | null;
  ffprobePath: string | null;
}

function findInSystemPath(binaryName: string): string | null {
  const pathEnv = process.env.PATH ?? "";
  for (const dir of pathEnv.split(path.delimiter)) {
    if (!dir) continue;
    const full = path.join(dir, binaryName);
    if (fs.existsSync(full)) return full;
  }
  return null;
}

export function resolveFfmpegPaths(): { ffmpegPath: string | null; ffprobePath: string | null } {
  let ffmpegPath: string | null = null;
  let ffprobePath: string | null = null;

  try {
    const mod = require("@ffmpeg-installer/ffmpeg") as { path?: string };
    if (mod.path && fs.existsSync(mod.path)) ffmpegPath = mod.path;
  } catch {
    // fallback to system PATH
  }
  try {
    const mod = require("@ffprobe-installer/ffprobe") as { path?: string };
    if (mod.path && fs.existsSync(mod.path)) ffprobePath = mod.path;
  } catch {
    // fallback to system PATH
  }

  if (!ffmpegPath) {
    ffmpegPath = findInSystemPath(process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg");
  }
  if (!ffprobePath) {
    ffprobePath = findInSystemPath(process.platform === "win32" ? "ffprobe.exe" : "ffprobe");
  }

  return { ffmpegPath, ffprobePath };
}

export function initializeRuntimeEnvironment(): BinaryPaths {
  const chromePath = resolveChromePath();
  const { ffmpegPath, ffprobePath } = resolveFfmpegPaths();

  if (chromePath) {
    process.env.HYPERFRAMES_BROWSER_PATH ??= chromePath;
    process.env.PRODUCER_HEADLESS_SHELL_PATH ??= chromePath;
  }
  if (ffmpegPath) {
    process.env.HYPERFRAMES_FFMPEG_PATH ??= ffmpegPath;
  }
  if (ffprobePath) {
    process.env.HYPERFRAMES_FFPROBE_PATH ??= ffprobePath;
  }
  if (process.platform === "win32") {
    process.env.HF_STATIC_DEDUP ??= "false";
  }

  const extraDirs = [ffmpegPath, ffprobePath]
    .filter((p): p is string => Boolean(p))
    .map((p) => path.dirname(p));

  if (extraDirs.length > 0) {
    const currentParts = (process.env.PATH ?? "").split(path.delimiter).filter(Boolean);
    const additions = extraDirs.filter((d) => !currentParts.includes(d));
    if (additions.length > 0) {
      process.env.PATH = [...additions, ...currentParts].join(path.delimiter);
    }
  }

  return { chromePath, ffmpegPath, ffprobePath };
}
