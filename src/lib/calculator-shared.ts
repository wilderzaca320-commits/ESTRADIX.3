import { useCallback, useEffect, useState, type CSSProperties } from "react";

/* ------------------------------------------------------------------ */
/*  Non-component helpers shared by the calculator modules             */
/* ------------------------------------------------------------------ */

export const CHART_COLORS = {
  accent: "#4e85bf",
  accentLight: "#89aacc",
  curve: "#89aacc",
  fill: "rgba(78,133,191,0.35)",
  grid: "rgba(255,255,255,0.06)",
  axis: "#262626",
  tick: { fill: "#8a8a8a", fontSize: 11 },
  tooltipStyle: {
    backgroundColor: "#101010",
    border: "1px solid #262626",
    borderRadius: 12,
    color: "#f5f5f5",
    fontSize: 12,
  } as CSSProperties,
};

/** State persisted to localStorage (loads after mount → SSR-safe). */
export function useStickyState<T>(
  key: string,
  initial: T,
): [T, (value: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(initial);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) setValue(JSON.parse(raw) as T);
    } catch {
      /* corrupted storage — keep defaults */
    }
  }, [key]);

  const set = useCallback(
    (value: T | ((prev: T) => T)) => {
      setValue((prev) => {
        const next = typeof value === "function" ? (value as (p: T) => T)(prev) : value;
        try {
          window.localStorage.setItem(key, JSON.stringify(next));
        } catch {
          /* storage unavailable */
        }
        return next;
      });
    },
    [key],
  );

  return [value, set];
}
