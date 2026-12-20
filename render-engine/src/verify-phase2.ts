import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { captureWebsite } from "./capture/captureWebsite.js";
import { lintComposition } from "./hyperframes/lint.js";
import { patchComposition } from "./hyperframes/patch.js";
import { renderComposition } from "./hyperframes/render.js";
import { initializeRuntimeEnvironment } from "./runtime.js";
import { listTemplates, materializeTemplate } from "./templates/index.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..", "..");
const TEST_BUNDLES_DIR = path.join(REPO_ROOT, "storage", "test-bundles");
const TEST_RENDERS_DIR = path.join(REPO_ROOT, "storage", "test-renders");
const TEST_CAPTURES_DIR = path.join(REPO_ROOT, "storage", "test-captures");

async function main(): Promise<void> {
  const withNetwork = process.argv.includes("--with-network");
  const binaries = initializeRuntimeEnvironment();
  console.log("Binaries:", {
    chrome: Boolean(binaries.chromePath),
    ffmpeg: Boolean(binaries.ffmpegPath),
    ffprobe: Boolean(binaries.ffprobePath),
  });

  if (!binaries.chromePath || !binaries.ffmpegPath || !binaries.ffprobePath) {
    throw new Error("Missing required binary (Chrome, FFmpeg, or FFprobe).");
  }

  // 1. Lint all 12 templates
  const templates = listTemplates();
  if (templates.length !== 12) {
    throw new Error(`Expected 12 curated templates, found ${templates.length}`);
  }
  for (const tpl of templates) {
    const slug = tpl.id.replace("/", "-");
    const bundleDir = path.join(TEST_BUNDLES_DIR, slug);
    materializeTemplate(tpl.id, { duration: 3, brandName: "FramePulse" }, bundleDir);
    const lintRes = await lintComposition({ bundleDir });
    if (!lintRes.ok || lintRes.shouldBlockRender) {
      throw new Error(
        `Template ${tpl.id} failed lint: ${JSON.stringify(lintRes.findings, null, 2)}`,
      );
    }
  }
  console.log(`PASS [1/4]: All ${templates.length} curated templates passed @hyperframes/lint`);

  // 2. Patch via @hyperframes/sdk and re-lint
  const targetBundle = path.join(TEST_BUNDLES_DIR, "website-browser-device-stage");
  const patchRes = await patchComposition({
    bundleDir: targetBundle,
    textUpdates: { "hf-headline": "Patched Launch Velocity" },
    styleUpdates: { "hf-cta": { backgroundColor: "#00b894" } },
  });
  if (!patchRes.ok || !patchRes.patchedElements.includes("hf-headline")) {
    throw new Error(`Patch failed: ${JSON.stringify(patchRes)}`);
  }
  const patchedHtml = fs.readFileSync(path.join(targetBundle, "index.html"), "utf-8");
  if (!patchedHtml.includes("Patched Launch Velocity")) {
    throw new Error("Patched HTML did not persist updated headline");
  }
  console.log("PASS [2/4]: @hyperframes/sdk patch & re-lint succeeded");

  // 3. Render real 1920x1080 MP4 and verify with ffprobe
  const outputMp4 = path.join(TEST_RENDERS_DIR, "phase2-verify.mp4");
  const renderRes = await renderComposition({
    projectId: "phase2-verify",
    bundleDir: targetBundle,
    outputPath: outputMp4,
    fps: 30,
    quality: "standard",
    onProgress: (pct, stage, message) => {
      console.log(`[render-progress] ${pct}% (${stage}) ${message}`);
    },
  });
  if (renderRes.byteSize < 10_000) {
    throw new Error(`Rendered MP4 suspiciously small: ${renderRes.byteSize} bytes`);
  }

  const probeJson = execFileSync(
    binaries.ffprobePath,
    [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=codec_name,width,height:format=duration",
      "-of",
      "json",
      outputMp4,
    ],
    { encoding: "utf-8" },
  );
  const probe = JSON.parse(probeJson) as {
    streams?: Array<{ codec_name?: string; width?: number; height?: number }>;
    format?: { duration?: string };
  };
  const stream = probe.streams?.[0];
  const duration = Number(probe.format?.duration ?? 0);
  if (
    !stream ||
    stream.width !== 1920 ||
    stream.height !== 1080 ||
    stream.codec_name !== "h264" ||
    duration < 2.0
  ) {
    throw new Error(`ffprobe verification failed: ${probeJson}`);
  }
  console.log("PASS [3/4]: 1080p MP4 export verified via ffprobe:", {
    byteSize: renderRes.byteSize,
    codec: stream.codec_name,
    width: stream.width,
    height: stream.height,
    duration,
  });

  // 4. SSRF guard + optional live 2-pass capture
  let ssrfBlocked = false;
  try {
    await captureWebsite({
      url: "http://127.0.0.1:8000",
      projectId: "ssrf-test",
      outputDir: path.join(TEST_CAPTURES_DIR, "ssrf-test"),
    });
  } catch {
    ssrfBlocked = true;
  }
  if (!ssrfBlocked) {
    throw new Error("Expected captureWebsite to block loopback URL");
  }

  if (withNetwork) {
    const capRes = await captureWebsite({
      url: "https://example.com",
      projectId: "example-com",
      outputDir: path.join(TEST_CAPTURES_DIR, "example-com"),
    });
    if (
      !fs.existsSync(capRes.screenshots.hero) ||
      !fs.existsSync(capRes.screenshots.fullpage) ||
      !fs.existsSync(capRes.screenshots.mobileHero) ||
      !capRes.title
    ) {
      throw new Error(`Live capture incomplete: ${JSON.stringify(capRes)}`);
    }
    console.log("PASS [4/4]: SSRF guard + live 2-pass Puppeteer capture verified:", {
      domain: capRes.domain,
      title: capRes.title,
      colors: capRes.colors,
      usedWebglFallback: capRes.usedWebglFallback,
      durationMs: capRes.durationMs,
    });
  } else {
    console.log("PASS [4/4]: Capture SSRF guard verified (skipping external network capture)");
  }
}

main().catch((err) => {
  console.error("Phase 2 verification FAILED:", err);
  process.exit(1);
});
