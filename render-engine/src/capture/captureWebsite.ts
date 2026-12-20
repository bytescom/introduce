import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer, { type Browser } from "puppeteer-core";
import { captureSemaphore, resolveChromePath } from "../runtime.js";
import { assertSafePublicUrl, assertSafePublicUrlWithDns } from "./ssrf.js";

const DEFAULT_TIMEOUT_MS = Number(process.env.CAPTURE_TIMEOUT_MS ?? 90_000);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..", "..", "..");

export interface CaptureOptions {
  url: string;
  projectId: string;
  outputDir?: string;
  timeoutMs?: number;
}

export interface CaptureSectionSnippet {
  heading: string;
  body: string;
}

export interface CaptureResult {
  projectId: string;
  url: string;
  finalUrl: string;
  domain: string;
  title: string;
  description: string;
  ogImage: string | null;
  favicon: string | null;
  colors: string[];
  fonts: string[];
  logos: string[];
  headings: string[];
  ctas: string[];
  navItems: string[];
  sections: CaptureSectionSnippet[];
  screenshots: {
    hero: string;
    fullpage: string;
    section1: string | null;
    section2: string | null;
    mobileHero: string;
  };
  usedWebglFallback: boolean;
  durationMs: number;
}

async function forceTerminateBrowser(browser: Browser | null): Promise<void> {
  if (!browser) return;
  const pid = browser.process()?.pid;
  try {
    await Promise.race([
      browser.close(),
      new Promise<void>((resolve) => setTimeout(resolve, 3_000)),
    ]);
  } catch {
    // ignore close errors
  }
  if (pid) {
    try {
      process.kill(pid, 0);
      try {
        process.kill(pid, "SIGKILL");
      } catch {
        // ignore if already exited
      }
    } catch {
      // process already exited
    }
  }
}

function shouldRetryWithoutWebgl(error: unknown): boolean {
  const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
  if (msg.includes("blocked") || msg.includes("disallowed") || msg.includes("resolve hostname")) {
    return false;
  }
  return (
    msg.includes("webgl") ||
    msg.includes("gpu") ||
    msg.includes("target closed") ||
    msg.includes("session closed") ||
    msg.includes("crashed") ||
    msg.includes("timeout")
  );
}

async function runSingleCaptureAttempt(
  opts: Required<Pick<CaptureOptions, "url" | "projectId" | "outputDir" | "timeoutMs">>,
  disableWebgl: boolean,
): Promise<Omit<CaptureResult, "usedWebglFallback" | "durationMs">> {
  const executablePath = resolveChromePath();
  if (!executablePath) {
    throw new Error("No Chrome/Chromium executable found for Puppeteer capture.");
  }

  fs.mkdirSync(opts.outputDir, { recursive: true });

  const launchArgs = [
    "--no-sandbox",
    "--disable-setuid-sandbox",
    "--disable-dev-shm-usage",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ];
  if (disableWebgl) {
    launchArgs.push("--disable-webgl", "--disable-gpu", "--disable-software-rasterizer");
  }

  let browser: Browser | null = null;
  let watchdogTimer: NodeJS.Timeout | null = null;

  const captureWork = async (): Promise<Omit<CaptureResult, "usedWebglFallback" | "durationMs">> => {
    browser = await puppeteer.launch({
      executablePath,
      headless: true,
      args: launchArgs,
    });

    const page = await browser.newPage();
    page.setDefaultTimeout(Math.min(25_000, opts.timeoutMs));
    page.setDefaultNavigationTimeout(Math.min(35_000, opts.timeoutMs));

    await page.setRequestInterception(true);
    page.on("request", (req) => {
      const reqUrl = req.url();
      if (reqUrl.startsWith("data:") || reqUrl.startsWith("blob:") || reqUrl === "about:blank") {
        void req.continue();
        return;
      }
      try {
        assertSafePublicUrl(reqUrl);
        void req.continue();
      } catch {
        void req.abort("blockedbyclient");
      }
    });

    // Pass 1: Desktop 1440x900
    await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
    try {
      await page.goto(opts.url, { waitUntil: "networkidle2", timeout: 30_000 });
    } catch {
      await page.goto(opts.url, { waitUntil: "domcontentloaded", timeout: 20_000 });
    }
    await new Promise((resolve) => setTimeout(resolve, 600));

    // Best-effort cookie banner dismissal + brand DNA extraction
    const extracted = await page.evaluate(() => {
      const cookieRegex = /accept all|accept cookies|got it|agree|allow all/i;
      const buttons = Array.from(document.querySelectorAll("button, a[role='button']"));
      for (const btn of buttons) {
        const label = (btn.textContent ?? "").trim();
        if (label.length > 0 && label.length < 40 && cookieRegex.test(label)) {
          (btn as HTMLElement).click();
          break;
        }
      }

      const clean = (val: string | null | undefined): string =>
        (val ?? "").replace(/\s+/g, " ").trim();

      const title = clean(document.title);
      const descMeta = document.querySelector("meta[name='description']")?.getAttribute("content");
      const ogDesc = document
        .querySelector("meta[property='og:description']")
        ?.getAttribute("content");
      const ogImage =
        document.querySelector("meta[property='og:image']")?.getAttribute("content") ?? null;
      const faviconEl = document.querySelector(
        "link[rel='icon'], link[rel='shortcut icon'], link[rel='apple-touch-icon']",
      );
      const favicon = faviconEl?.getAttribute("href") ?? null;

      const headings = Array.from(document.querySelectorAll("h1, h2"))
        .map((el) => clean(el.textContent))
        .filter((t) => t.length >= 2 && t.length <= 160)
        .slice(0, 8);

      const ctas = Array.from(document.querySelectorAll("a, button"))
        .map((el) => clean(el.textContent))
        .filter((t) => t.length >= 2 && t.length <= 40)
        .slice(0, 8);

      const navItems = Array.from(document.querySelectorAll("header nav a, nav a"))
        .map((el) => clean(el.textContent))
        .filter((t) => t.length >= 2 && t.length <= 32)
        .slice(0, 8);

      const logos = Array.from(
        document.querySelectorAll("header img, nav img, img[alt*='logo' i], img[class*='logo' i]"),
      )
        .map((el) => (el as HTMLImageElement).src)
        .filter((src) => Boolean(src) && !src.startsWith("data:image/gif"))
        .slice(0, 4);

      const colorCounts = new Map<string, number>();
      const fontSet = new Set<string>();
      const sampleEls = Array.from(
        document.querySelectorAll("body, header, main, section, h1, h2, p, a, button"),
      ).slice(0, 80);

      for (const el of sampleEls) {
        const style = window.getComputedStyle(el);
        for (const rawColor of [style.backgroundColor, style.color]) {
          if (
            rawColor &&
            rawColor !== "rgba(0, 0, 0, 0)" &&
            rawColor !== "transparent" &&
            rawColor !== "rgb(0, 0, 0)" &&
            rawColor !== "rgb(255, 255, 255)"
          ) {
            colorCounts.set(rawColor, (colorCounts.get(rawColor) ?? 0) + 1);
          }
        }
        const primaryFont = style.fontFamily.split(",")[0]?.replace(/["']/g, "").trim();
        if (primaryFont) fontSet.add(primaryFont);
      }

      const colors = Array.from(colorCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 6)
        .map(([c]) => c);

      const sections = Array.from(document.querySelectorAll("section, main > div"))
        .map((sec) => {
          const h = clean(sec.querySelector("h1, h2, h3")?.textContent);
          const p = clean(sec.querySelector("p")?.textContent);
          return { heading: h, body: p };
        })
        .filter((s) => s.heading.length > 0 || s.body.length > 0)
        .slice(0, 6);

      const scrollHeight = Math.max(
        document.body?.scrollHeight ?? 900,
        document.documentElement?.scrollHeight ?? 900,
      );

      return {
        title,
        description: clean(descMeta || ogDesc),
        ogImage,
        favicon,
        headings: [...new Set(headings)],
        ctas: [...new Set(ctas)],
        navItems: [...new Set(navItems)],
        logos: [...new Set(logos)],
        colors,
        fonts: Array.from(fontSet).slice(0, 4),
        sections,
        scrollHeight,
      };
    });

    const finalUrl = page.url();
    assertSafePublicUrl(finalUrl);

    const heroPath = path.join(opts.outputDir, "hero.png");
    await page.screenshot({ path: heroPath });

    const fullpagePath = path.join(opts.outputDir, "fullpage.png");
    const clipHeight = Math.min(Math.max(900, extracted.scrollHeight), 3600);
    await page.screenshot({
      path: fullpagePath,
      clip: { x: 0, y: 0, width: 1440, height: clipHeight },
    });

    // Pass 2: Scroll sections + Mobile 390x844
    let section1Path: string | null = null;
    let section2Path: string | null = null;

    if (extracted.scrollHeight > 1100) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round(extracted.scrollHeight * 0.35));
      await new Promise((resolve) => setTimeout(resolve, 350));
      section1Path = path.join(opts.outputDir, "section-1.png");
      await page.screenshot({ path: section1Path });

      if (extracted.scrollHeight > 1800) {
        await page.evaluate((y) => window.scrollTo(0, y), Math.round(extracted.scrollHeight * 0.7));
        await new Promise((resolve) => setTimeout(resolve, 350));
        section2Path = path.join(opts.outputDir, "section-2.png");
        await page.screenshot({ path: section2Path });
      }
    }

    await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await new Promise((resolve) => setTimeout(resolve, 300));
    const mobileHeroPath = path.join(opts.outputDir, "mobile-hero.png");
    await page.screenshot({ path: mobileHeroPath });

    const parsedFinal = new URL(finalUrl);
    const resolveRelative = (maybeRel: string | null): string | null => {
      if (!maybeRel) return null;
      try {
        return new URL(maybeRel, finalUrl).toString();
      } catch {
        return maybeRel;
      }
    };

    return {
      projectId: opts.projectId,
      url: opts.url,
      finalUrl,
      domain: parsedFinal.hostname,
      title: extracted.title,
      description: extracted.description,
      ogImage: resolveRelative(extracted.ogImage),
      favicon: resolveRelative(extracted.favicon),
      colors: extracted.colors,
      fonts: extracted.fonts,
      logos: extracted.logos,
      headings: extracted.headings,
      ctas: extracted.ctas,
      navItems: extracted.navItems,
      sections: extracted.sections,
      screenshots: {
        hero: heroPath,
        fullpage: fullpagePath,
        section1: section1Path,
        section2: section2Path,
        mobileHero: mobileHeroPath,
      },
    };
  };

  try {
    const watchdogPromise = new Promise<never>((_, reject) => {
      watchdogTimer = setTimeout(() => {
        void forceTerminateBrowser(browser);
        reject(new Error(`Capture watchdog timeout exceeded (${opts.timeoutMs}ms)`));
      }, opts.timeoutMs);
    });
    return await Promise.race([captureWork(), watchdogPromise]);
  } finally {
    if (watchdogTimer) clearTimeout(watchdogTimer);
    await forceTerminateBrowser(browser);
  }
}

export async function captureWebsite(options: CaptureOptions): Promise<CaptureResult> {
  const startedAt = Date.now();
  const safeUrl = await assertSafePublicUrlWithDns(options.url);
  const timeoutMs = Math.max(5_000, options.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const outputDir =
    options.outputDir ?? path.join(REPO_ROOT, "storage", "captures", options.projectId);

  return captureSemaphore.run(async () => {
    const attemptOpts = {
      url: safeUrl.toString(),
      projectId: options.projectId,
      outputDir,
      timeoutMs,
    };

    try {
      const result = await runSingleCaptureAttempt(attemptOpts, false);
      return {
        ...result,
        usedWebglFallback: false,
        durationMs: Date.now() - startedAt,
      };
    } catch (firstErr) {
      if (!shouldRetryWithoutWebgl(firstErr)) {
        throw firstErr;
      }
      const fallbackResult = await runSingleCaptureAttempt(attemptOpts, true);
      return {
        ...fallbackResult,
        usedWebglFallback: true,
        durationMs: Date.now() - startedAt,
      };
    }
  });
}
