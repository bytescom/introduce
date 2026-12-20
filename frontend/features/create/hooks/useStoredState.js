"use client";

import { useEffect, useState } from "react";

/**
 * State that survives a reload under `key`. The first render uses `initial`, so
 * the server HTML matches, and the saved value replaces it after mount.
 * `clean` turns whatever was saved into a value that is safe to use.
 * Saving waits for that load, so a reload never overwrites the saved value.
 */
export function useStoredState(key, initial, clean) {
  const [value, setValue] = useState(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(key));
    } catch {
      /* storage unavailable: start from the initial value */
    }
    setValue(clean(saved));
    setReady(true);
    // Read once per key. `clean` is not a dependency: a new one arrives on
    // every render, and re-reading would replace what the user just changed.
  }, [key]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage unavailable: the value lasts for this visit only */
    }
  }, [key, value, ready]);

  return [value, setValue];
}
