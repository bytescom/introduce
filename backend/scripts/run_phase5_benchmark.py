import asyncio
import contextlib
import json
import math
import struct
import time
import zlib
from pathlib import Path
from typing import Any

import httpx

BACKEND_URL = "http://127.0.0.1:8000"
FRONTEND_URL = "http://127.0.0.1:3000"
PROFILES = ("free_dev", "balanced", "flagship")

WEBSITE_CASES: list[dict[str, str]] = [
    {"url": "https://example.com", "prompt": "Clean minimal domain launch tour"},
    {"url": "https://resend.com", "prompt": "Developer email API cursor walkthrough"},
    {"url": "https://linear.app", "prompt": "Issue tracker app showcase and changelog"},
    {"url": "https://hono.dev", "prompt": "Ultrafast web framework feature grid"},
    {"url": "https://astro.build", "prompt": "Content-driven web proof metrics and CTA"},
]

PRODUCT_CASES: list[dict[str, Any]] = [
    {
        "title": "Kuro Espresso Benchmark",
        "prompt": "Matte black espresso machine on dark stone pedestal",
        "voiceover_enabled": True,
        "rgb": (36, 42, 54),
    },
    {
        "title": "AeroPods Titanium Benchmark",
        "prompt": "Wireless titanium studio headphones exploded acoustic layers",
        "voiceover_enabled": False,
        "rgb": (54, 72, 110),
    },
    {
        "title": "KeyForge Carbon Benchmark",
        "prompt": "Carbon fiber low-profile mechanical keyboard spec ticker",
        "voiceover_enabled": True,
        "rgb": (24, 128, 96),
    },
    {
        "title": "Botanica Serum Benchmark",
        "prompt": "Botanical Vitamin C glass serum dropper with warm rim light",
        "voiceover_enabled": False,
        "rgb": (164, 112, 52),
    },
    {
        "title": "Vanguard Chrono Benchmark",
        "prompt": "Minimalist sapphire chronograph watch launch countdown drop",
        "voiceover_enabled": False,
        "rgb": (86, 68, 168),
    },
]


def _make_solid_png(width: int, height: int, rgb: tuple[int, int, int]) -> bytes:
    r, g, b = rgb
    row = b"\x00" + bytes([r, g, b]) * width
    raw = row * height

    def chunk(tag: bytes, data: bytes) -> bytes:
        crc = zlib.crc32(tag + data) & 0xFFFFFFFF
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", crc)

    ihdr = struct.pack(">IIBBBBB", width, height, 8, 2, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + chunk(b"IHDR", ihdr)
        + chunk(b"IDAT", zlib.compress(raw, level=6))
        + chunk(b"IEND", b"")
    )


def _percentile(values: list[float], pct: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    idx = min(len(ordered) - 1, max(0, math.ceil((pct / 100.0) * len(ordered)) - 1))
    return round(ordered[idx], 2)


async def _poll_responsiveness(
    client: httpx.AsyncClient,
    stop_event: asyncio.Event,
    samples: dict[str, list[float]],
    errors: list[str],
) -> None:
    targets = (
        ("backend_healthz", f"{BACKEND_URL}/healthz"),
        ("backend_projects", f"{BACKEND_URL}/api/projects"),
        ("frontend_costs", f"{FRONTEND_URL}/costs"),
    )
    while not stop_event.is_set():
        for name, url in targets:
            t0 = time.perf_counter()
            try:
                resp = await client.get(url, timeout=5.0)
                elapsed_ms = (time.perf_counter() - t0) * 1000.0
                if resp.status_code >= 400:
                    errors.append(f"{name} status={resp.status_code}")
                else:
                    samples[name].append(elapsed_ms)
            except Exception as exc:  # noqa: BLE001
                errors.append(f"{name} exc={exc}")
        with contextlib.suppress(TimeoutError):
            await asyncio.wait_for(stop_event.wait(), timeout=0.25)


async def _run_single_case(
    sem: asyncio.Semaphore,
    client: httpx.AsyncClient,
    payload: dict[str, Any],
) -> dict[str, Any]:
    async with sem:
        t0 = time.perf_counter()
        create_resp = await client.post(f"{BACKEND_URL}/api/projects", json=payload, timeout=30.0)
        create_resp.raise_for_status()
        project = create_resp.json()
        pid = project["id"]

        gen_resp = await client.post(
            f"{BACKEND_URL}/api/projects/{pid}/generate?sync=true",
            timeout=120.0,
        )
        gen_resp.raise_for_status()
        run = gen_resp.json()

        detail_resp = await client.get(f"{BACKEND_URL}/api/projects/{pid}", timeout=30.0)
        detail_resp.raise_for_status()
        detail = detail_resp.json()
        elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)

        latest_ver = detail.get("latest_version") or {}
        routing = run.get("routing_decision_json") or {}
        return {
            "project_id": pid,
            "mode": detail["mode"],
            "profile": payload["settings"]["model_profile"],
            "title": detail["title"],
            "run_status": run["status"],
            "project_status": detail["status"],
            "lint_status": latest_ver.get("lint_status"),
            "template_pack": routing.get("template_pack"),
            "coder_model": routing.get("scene_coder_model"),
            "qa_score": latest_ver.get("qa_score"),
            "elapsed_ms": elapsed_ms,
        }


async def main() -> None:
    repo_root = Path(__file__).resolve().parents[2]
    report_path = repo_root / "storage" / "benchmarks" / "phase5_report.json"
    report_path.parent.mkdir(parents=True, exist_ok=True)

    async with httpx.AsyncClient(trust_env=False) as client:
        # 1. Upload 5 distinct product PNG images
        uploaded_keys: list[str] = []
        for idx, case in enumerate(PRODUCT_CASES, start=1):
            png_bytes = _make_solid_png(96, 96, case["rgb"])
            up = await client.post(
                f"{BACKEND_URL}/api/uploads",
                files={"file": (f"product-{idx}.png", png_bytes, "image/png")},
                timeout=30.0,
            )
            up.raise_for_status()
            uploaded_keys.append(up.json()["storage_key"])

        # 2. Build 30 test cases (5 Websites + 5 Products) x 3 profiles
        jobs: list[dict[str, Any]] = []
        for profile in PROFILES:
            for site in WEBSITE_CASES:
                jobs.append(
                    {
                        "mode": "website",
                        "source_url": site["url"],
                        "prompt": site["prompt"],
                        "settings": {
                            "duration_seconds": 15,
                            "aspect_ratio": "16:9",
                            "language": "en",
                            "music_enabled": True,
                            "voiceover_enabled": False,
                            "model_profile": profile,
                        },
                    }
                )
            for idx, prod in enumerate(PRODUCT_CASES):
                jobs.append(
                    {
                        "mode": "product",
                        "title": f"{prod['title']} ({profile})",
                        "prompt": prod["prompt"],
                        "asset_keys": [uploaded_keys[idx]],
                        "settings": {
                            "duration_seconds": 15,
                            "aspect_ratio": "16:9",
                            "language": "en",
                            "music_enabled": True,
                            "voiceover_enabled": bool(prod["voiceover_enabled"]),
                            "model_profile": profile,
                        },
                    }
                )

        # 3. Execute 30 runs concurrently (batch=3) with live UI/API responsiveness probe
        samples: dict[str, list[float]] = {
            "backend_healthz": [],
            "backend_projects": [],
            "frontend_costs": [],
        }
        probe_errors: list[str] = []
        stop_event = asyncio.Event()
        probe_task = asyncio.create_task(
            _poll_responsiveness(client, stop_event, samples, probe_errors)
        )

        sem = asyncio.Semaphore(3)
        started_all = time.perf_counter()
        try:
            results = await asyncio.gather(*(_run_single_case(sem, client, j) for j in jobs))
        finally:
            stop_event.set()
            await probe_task
        total_wall_s = round(time.perf_counter() - started_all, 2)

        # 4. Verify live Quick Edit patch + bundle fetch + on-demand MP4 export
        sample_pid = results[0]["project_id"]
        patch_resp = await client.patch(
            f"{BACKEND_URL}/api/projects/{sample_pid}/variables",
            json={"variables": {"headline": "Phase 5 Verified Headline", "ctaText": "Watch Live"}},
            timeout=30.0,
        )
        patch_resp.raise_for_status()

        bundle_resp = await client.get(
            f"{BACKEND_URL}/api/projects/{sample_pid}/bundle/index.html",
            timeout=30.0,
        )
        bundle_resp.raise_for_status()
        bundle_has_patch = "Phase 5 Verified Headline" in bundle_resp.text

        render_resp = await client.post(
            f"{BACKEND_URL}/api/projects/{sample_pid}/render?sync=true",
            timeout=240.0,
        )
        render_resp.raise_for_status()
        render_data = render_resp.json()

        dl_resp = await client.get(
            f"{BACKEND_URL}/api/projects/{sample_pid}/download",
            timeout=60.0,
        )
        dl_resp.raise_for_status()
        mp4_bytes = dl_resp.content
        mp4_valid_ftyp = len(mp4_bytes) > 1000 and b"ftyp" in mp4_bytes[:32]

        # 5. Fetch /api/admin/costs
        costs_resp = await client.get(f"{BACKEND_URL}/api/admin/costs", timeout=30.0)
        costs_resp.raise_for_status()
        costs_summary = costs_resp.json()

    lint_passed_count = sum(1 for r in results if r["lint_status"] == "passed")
    completed_count = sum(1 for r in results if r["run_status"] == "completed")
    templates_used = sorted({str(r["template_pack"]) for r in results if r["template_pack"]})

    responsiveness = {
        key: {
            "samples": len(vals),
            "p50_ms": _percentile(vals, 50),
            "p95_ms": _percentile(vals, 95),
            "max_ms": round(max(vals), 2) if vals else 0.0,
        }
        for key, vals in samples.items()
    }

    report = {
        "total_runs": len(results),
        "completed_runs": completed_count,
        "lint_passed_runs": lint_passed_count,
        "total_wall_seconds": total_wall_s,
        "templates_exercised": templates_used,
        "responsiveness": responsiveness,
        "probe_errors": probe_errors,
        "live_verification": {
            "project_id": sample_pid,
            "bundle_status": bundle_resp.status_code,
            "bundle_has_patch": bundle_has_patch,
            "render_status": render_data.get("status"),
            "mp4_bytes": len(mp4_bytes),
            "mp4_valid_ftyp": mp4_valid_ftyp,
        },
        "costs_summary": costs_summary,
        "runs": results,
    }
    report_path.write_text(json.dumps(report, indent=2), encoding="utf-8")

    print(
        json.dumps(
            {
                "PHASE5_BENCHMARK_OK": completed_count == 30
                and lint_passed_count == 30
                and mp4_valid_ftyp
                and bundle_has_patch
                and len(probe_errors) == 0,
                "completed_runs": f"{completed_count}/{len(results)}",
                "lint_passed": f"{lint_passed_count}/{len(results)}",
                "total_wall_seconds": total_wall_s,
                "templates_count": len(templates_used),
                "templates_exercised": templates_used,
                "responsiveness": responsiveness,
                "probe_error_count": len(probe_errors),
                "mp4_bytes": len(mp4_bytes),
                "mp4_valid_ftyp": mp4_valid_ftyp,
                "bundle_has_patch": bundle_has_patch,
                "by_profile": costs_summary.get("by_profile"),
                "pricing_recommendations": costs_summary.get("pricing_recommendations"),
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    asyncio.run(main())
