"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { measure } from "../data/pipeline";

/**
 * Runs the pipeline on a clock: which stage is active, how far along it is
 * and how many of its units have finished. `restart` runs it again from the
 * start and `cancel` stops it where it stands.
 */
export function useGeneration(stages, { autoStart = false, onComplete } = {}) {
  const [run, setRun] = useState(() => ({
    status: autoStart ? "running" : "idle",
    attempt: autoStart ? 1 : 0,
    elapsed: 0,
    ...measure(stages, 0),
  }));
  const total = stages.reduce((sum, stage) => sum + stage.duration, 0);
  const finished = useRef(onComplete);

  useEffect(() => {
    finished.current = onComplete;
  }, [onComplete]);

  // The timer belongs to one attempt. It is cleared with it, which also
  // covers React re-running effects in development.
  useEffect(() => {
    if (run.status !== "running") return undefined;
    const from = performance.now();
    const id = setInterval(() => {
      const elapsed = performance.now() - from;
      if (elapsed < total) {
        setRun((current) => ({ ...current, elapsed, ...measure(stages, elapsed) }));
        return;
      }
      clearInterval(id);
      setRun((current) => ({ ...current, status: "complete", elapsed: total, ...measure(stages, total) }));
      finished.current?.();
    }, 100);
    return () => clearInterval(id);
    // `attempt` is what restarts the timer; the stage list sets its length.
  }, [run.status, run.attempt, stages, total]);

  const restart = useCallback(() => {
    setRun((current) => ({
      status: "running",
      attempt: current.attempt + 1,
      elapsed: 0,
      ...measure(stages, 0),
    }));
  }, [stages]);

  const cancel = useCallback(() => {
    setRun((current) => ({ ...current, status: "cancelled" }));
  }, []);

  return { ...run, restart, cancel };
}
