import type { Alternative } from "@/lib/statistics";

/* ------------------------------------------------------------------ */
/*  Shared hypothesis-test configuration options                       */
/* ------------------------------------------------------------------ */

export const ALT_OPTIONS: Array<{ value: Alternative; label: string }> = [
  { value: "two-sided", label: "H₁: μ ≠ μ₀" },
  { value: "less", label: "H₁: μ < μ₀" },
  { value: "greater", label: "H₁: μ > μ₀" },
];

export const ALPHA_OPTIONS = [
  { value: "0.01", label: "α = 0.01" },
  { value: "0.05", label: "α = 0.05" },
  { value: "0.10", label: "α = 0.10" },
];
