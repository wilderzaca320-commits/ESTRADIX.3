/* ------------------------------------------------------------------ */
/*  Statistics engine — special functions & distributions              */
/*  Double-precision implementations (Lanczos gamma, NR continued      */
/*  fractions, Acklam inverse-normal with Halley refinement).          */
/* ------------------------------------------------------------------ */

const LN_SQRT_2PI = 0.9189385332046727; // log(sqrt(2*PI))

/* ---------------------------- lnGamma ----------------------------- */

const LANCZOS = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
  1.5056327351493116e-7,
];

export function lnGamma(z: number): number {
  if (z < 0.5) {
    return Math.log(Math.PI / Math.sin(Math.PI * z)) - lnGamma(1 - z);
  }
  z -= 1;
  let x = LANCZOS[0];
  for (let i = 1; i < 9; i++) x += LANCZOS[i] / (z + i);
  const t = z + 7.5;
  return 0.5 * Math.log(2 * Math.PI) + (z + 0.5) * Math.log(t) - t + Math.log(x);
}

/* ------------------- Incomplete gamma P(a,x), Q(a,x) --------------- */

function gammaPSeries(a: number, x: number): number {
  let sum = 1 / a;
  let term = sum;
  for (let n = 1; n < 10000; n++) {
    term *= x / (a + n);
    sum += term;
    if (Math.abs(term) < Math.abs(sum) * 1e-17) break;
  }
  return sum * Math.exp(-x + a * Math.log(x) - lnGamma(a));
}

function gammaQCF(a: number, x: number): number {
  const TINY = 1e-300;
  let b = x + 1 - a;
  let c = 1 / TINY;
  let d = 1 / b;
  let h = d;
  for (let i = 1; i < 10000; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b;
    if (Math.abs(d) < TINY) d = TINY;
    c = b + an / c;
    if (Math.abs(c) < TINY) c = TINY;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-17) break;
  }
  return Math.exp(-x + a * Math.log(x) - lnGamma(a)) * h;
}

/** Regularized lower incomplete gamma P(a,x). */
export function gammaP(a: number, x: number): number {
  if (a <= 0 || x < 0) return NaN;
  if (x === 0) return 0;
  if (x < a + 1) return gammaPSeries(a, x);
  return 1 - gammaQCF(a, x);
}

/** Regularized upper incomplete gamma Q(a,x) = 1 - P(a,x). */
export function gammaQ(a: number, x: number): number {
  if (a <= 0 || x < 0) return NaN;
  if (x === 0) return 1;
  if (x < a + 1) return 1 - gammaPSeries(a, x);
  return gammaQCF(a, x);
}

/* ------------------------- Error function -------------------------- */

export function erf(x: number): number {
  return x >= 0 ? gammaP(0.5, x * x) : -gammaP(0.5, x * x);
}

/* ----------------------- Normal distribution ----------------------- */

export function normalPdf(z: number): number {
  return Math.exp(-0.5 * z * z) / Math.sqrt(2 * Math.PI);
}

/** Standard normal CDF Φ(z), ~1e-15 accurate. */
export function normalCdf(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

/** Inverse standard normal CDF (Acklam's rational approximation refined
 *  with one Halley step → machine precision for most p). */
export function normalInv(p: number): number {
  if (!(p > 0 && p < 1)) return NaN;
  const a = [
    -3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2,
    -3.066479806614716e1, 2.506628277459239,
  ];
  const b = [
    -5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1,
    -1.328068155288572e1,
  ];
  const c = [
    -7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734,
    4.374664141464968, 2.938163982698783,
  ];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const plow = 0.02425;
  const phigh = 1 - plow;
  let x: number;
  if (p < plow) {
    const q = Math.sqrt(-2 * Math.log(p));
    x =
      (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  } else if (p <= phigh) {
    const q = p - 0.5;
    const r = q * q;
    x =
      ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) /
      (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    const q = Math.sqrt(-2 * Math.log(1 - p));
    x =
      -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
      ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1);
  }
  // Halley refinement
  const e = normalCdf(x) - p;
  const u = e * Math.sqrt(2 * Math.PI) * Math.exp((x * x) / 2);
  x = x - u / (1 + (x * u) / 2);
  return x;
}

/* -------------------- Incomplete beta & Student t ------------------ */

function betaCF(a: number, b: number, x: number): number {
  const MAXIT = 2000;
  const EPS = 1e-15;
  const FPMIN = 1e-300;
  const qab = a + b;
  const qap = a + 1;
  const qam = a - 1;
  let c = 1;
  let d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d;
    if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c;
    if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}

/** Regularized incomplete beta I_x(a,b). */
export function betaInc(a: number, b: number, x: number): number {
  if (a <= 0 || b <= 0) return NaN;
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(
    lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x),
  );
  const sym = x < (a + 1) / (a + b + 2);
  return sym ? (bt * betaCF(a, b, x)) / a : 1 - (bt * betaCF(b, a, 1 - x)) / b;
}

/** CDF of Student's t distribution with df degrees of freedom. */
export function studentTCdf(t: number, df: number): number {
  if (df <= 0) return NaN;
  if (!isFinite(t)) return t > 0 ? 1 : t < 0 ? 0 : 0.5;
  const a = betaInc(df / 2, 0.5, df / (df + t * t)); // P(|T| ≤ |t|)
  return t >= 0 ? 1 - a / 2 : a / 2;
}

/** Quantile of Student's t (bisection on the exact CDF). */
export function studentTInv(p: number, df: number): number {
  if (!(p > 0 && p < 1) || df <= 0) return NaN;
  let lo = -400;
  let hi = 400;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (studentTCdf(mid, df) < p) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/* --------------------------- Binomial ------------------------------ */

export function choose(n: number, k: number): number {
  if (!Number.isInteger(n) || !Number.isInteger(k)) return 0;
  if (k < 0 || k > n) return 0;
  const kk = Math.min(k, n - k);
  let r = 1;
  for (let i = 1; i <= kk; i++) r = (r * (n - k + i)) / i;
  return r;
}

export function binomPmf(n: number, k: number, p: number): number {
  if (k < 0 || k > n || !Number.isInteger(k)) return 0;
  if (p <= 0) return k === 0 ? 1 : 0;
  if (p >= 1) return k === n ? 1 : 0;
  const logC = lnGamma(n + 1) - lnGamma(k + 1) - lnGamma(n - k + 1);
  return Math.exp(logC + k * Math.log(p) + (n - k) * Math.log(1 - p));
}

export function binomCdf(n: number, k: number, p: number): number {
  const kf = Math.floor(k);
  if (kf < 0) return 0;
  if (kf >= n) return 1;
  let s = 0;
  for (let i = 0; i <= kf; i++) s += binomPmf(n, i, p);
  return Math.min(1, Math.max(0, s));
}

export function binomSf(n: number, k: number, p: number): number {
  // P(X ≥ k)
  const kf = Math.ceil(k);
  if (kf <= 0) return 1;
  if (kf > n) return 0;
  return Math.min(1, Math.max(0, 1 - binomCdf(n, kf - 1, p)));
}

/* ------------------------- Summary stats --------------------------- */

export interface DataSummary {
  n: number;
  sum: number;
  mean: number;
  median: number;
  min: number;
  max: number;
  range: number;
  q1: number;
  q3: number;
  iqr: number;
  modes: number[];
  varSample: number | null;
  varPopulation: number;
  sdSample: number | null;
  sdPopulation: number;
  sem: number | null;
  lowerFence: number;
  upperFence: number;
  outliers: number[];
}

/** Linear-interpolated quantile (Hyndman–Fan type 7, Excel/R default). */
function quantileSorted(sorted: number[], q: number): number {
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (base + 1 < sorted.length) return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  return sorted[base];
}

export function summarize(values: number[]): DataSummary | null {
  const n = values.length;
  if (n === 0) return null;
  const sorted = [...values].sort((x, y) => x - y);
  const sum = values.reduce((acc, v) => acc + v, 0);
  const mean = sum / n;
  const median = quantileSorted(sorted, 0.5);
  const q1 = quantileSorted(sorted, 0.25);
  const q3 = quantileSorted(sorted, 0.75);
  const iqr = q3 - q1;
  const min = sorted[0];
  const max = sorted[n - 1];

  // Modes (most frequent values; empty when every value appears once)
  const counts = new Map<number, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  let maxCount = 1;
  for (const c of counts.values()) maxCount = Math.max(maxCount, c);
  const modes: number[] = [];
  if (maxCount > 1 && counts.size < 100000) {
    for (const [v, c] of counts) if (c === maxCount) modes.push(v);
    modes.sort((x, y) => x - y);
  }

  let ss = 0;
  for (const v of values) ss += (v - mean) * (v - mean);
  const varPopulation = ss / n;
  const varSample = n >= 2 ? ss / (n - 1) : null;

  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  const outliers = sorted.filter((v) => v < lowerFence || v > upperFence);

  return {
    n,
    sum,
    mean,
    median,
    min,
    max,
    range: max - min,
    q1,
    q3,
    iqr,
    modes,
    varSample,
    varPopulation,
    sdSample: varSample !== null ? Math.sqrt(varSample) : null,
    sdPopulation: Math.sqrt(varPopulation),
    sem: varSample !== null ? Math.sqrt(varSample / n) : null,
    lowerFence,
    upperFence,
    outliers,
  };
}

/* ------------------------ Hypothesis tests ------------------------- */

export type Alternative = "two-sided" | "less" | "greater";

export interface OneMeanResult {
  mean: number;
  sd: number;
  n: number;
  se: number;
  t: number;
  df: number;
  pValue: number;
  ciLow: number;
  ciHigh: number;
  reject: boolean;
  cohensD: number;
}

export function oneMeanTTest(
  mean: number,
  sd: number,
  n: number,
  mu0: number,
  alpha: number,
  alt: Alternative,
): OneMeanResult {
  const df = n - 1;
  const se = sd / Math.sqrt(n);
  const t = se === 0 ? NaN : (mean - mu0) / se;
  let pValue: number;
  if (alt === "two-sided") pValue = 2 * (1 - studentTCdf(Math.abs(t), df));
  else if (alt === "less") pValue = studentTCdf(t, df);
  else pValue = 1 - studentTCdf(t, df);
  const tcrit = studentTInv(1 - alpha / 2, df);
  const margin = tcrit * se;
  return {
    mean,
    sd,
    n,
    se,
    t,
    df,
    pValue,
    ciLow: mean - margin,
    ciHigh: mean + margin,
    reject: isFinite(pValue) && pValue < alpha,
    cohensD: sd === 0 ? NaN : (mean - mu0) / sd,
  };
}

export interface TwoMeansResult {
  mean1: number;
  mean2: number;
  sd1: number;
  sd2: number;
  n1: number;
  n2: number;
  diff: number;
  se: number;
  t: number;
  df: number;
  pValue: number;
  ciLow: number;
  ciHigh: number;
  reject: boolean;
  pooledVariance: number | null;
}

/** Two-sample t test. `equalVar` uses pooled variance; otherwise Welch. */
export function twoMeansTTest(
  mean1: number,
  sd1: number,
  n1: number,
  mean2: number,
  sd2: number,
  n2: number,
  alpha: number,
  alt: Alternative,
  equalVar: boolean,
): TwoMeansResult {
  const diff = mean1 - mean2;
  const v1 = sd1 * sd1;
  const v2 = sd2 * sd2;
  let se: number;
  let df: number;
  let pooledVariance: number | null = null;
  if (equalVar) {
    pooledVariance = ((n1 - 1) * v1 + (n2 - 1) * v2) / (n1 + n2 - 2);
    se = Math.sqrt(pooledVariance * (1 / n1 + 1 / n2));
    df = n1 + n2 - 2;
  } else {
    const s1n1 = v1 / n1;
    const s2n2 = v2 / n2;
    se = Math.sqrt(s1n1 + s2n2);
    df = (s1n1 + s2n2) ** 2 / (s1n1 ** 2 / (n1 - 1) + s2n2 ** 2 / (n2 - 1));
  }
  const t = se === 0 ? NaN : diff / se;
  let pValue: number;
  if (alt === "two-sided") pValue = 2 * (1 - studentTCdf(Math.abs(t), df));
  else if (alt === "less") pValue = studentTCdf(t, df);
  else pValue = 1 - studentTCdf(t, df);
  const tcrit = studentTInv(1 - alpha / 2, df);
  const margin = tcrit * se;
  return {
    mean1,
    mean2,
    sd1,
    sd2,
    n1,
    n2,
    diff,
    se,
    t,
    df,
    pValue,
    ciLow: diff - margin,
    ciHigh: diff + margin,
    reject: isFinite(pValue) && pValue < alpha,
    pooledVariance,
  };
}

/* --------------------------- Regression ---------------------------- */

export interface RegressionResult {
  n: number;
  slope: number;
  intercept: number;
  r: number;
  r2: number;
  seEstimate: number;
  slopeSe: number;
  slopeT: number;
  slopeP: number;
  meanX: number;
  meanY: number;
  predict: (x: number) => number;
}

export function linearRegression(pairs: Array<[number, number]>): RegressionResult | null {
  const n = pairs.length;
  if (n < 2) return null;
  let sx = 0;
  let sy = 0;
  for (const [x, y] of pairs) {
    sx += x;
    sy += y;
  }
  const mx = sx / n;
  const my = sy / n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (const [x, y] of pairs) {
    const dx = x - mx;
    const dy = y - my;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  if (sxx === 0) return null;
  const slope = sxy / sxx;
  const intercept = my - slope * mx;
  const syySafe = syy === 0 ? Number.MIN_VALUE : syy;
  const r = sxy / Math.sqrt(sxx * syySafe);
  const r2 = r * r;
  let sse = 0;
  for (const [x, y] of pairs) {
    const resid = y - (intercept + slope * x);
    sse += resid * resid;
  }
  const seEstimate = n > 2 ? Math.sqrt(sse / (n - 2)) : NaN;
  const slopeSe = seEstimate / Math.sqrt(sxx);
  const slopeT = slopeSe === 0 || isNaN(slopeSe) ? NaN : slope / slopeSe;
  const slopeP = isNaN(slopeT) ? NaN : 2 * (1 - studentTCdf(Math.abs(slopeT), Math.max(1, n - 2)));
  return {
    n,
    slope,
    intercept,
    r,
    r2,
    seEstimate,
    slopeSe,
    slopeT,
    slopeP,
    meanX: mx,
    meanY: my,
    predict: (x: number) => intercept + slope * x,
  };
}

/* ----------------------------- Parsing ----------------------------- */

export type ParseResult = { ok: true; values: number[] } | { ok: false; badToken: string };

/** Parse free-form numeric lists: separators = comma, space, tab, newline, semicolon. */
export function parseNumbers(input: string): ParseResult {
  const tokens = input
    .split(/[\s,;\n\r\t]+/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
  const values: number[] = [];
  for (const token of tokens) {
    const v = Number(token);
    if (!isFinite(v)) return { ok: false, badToken: token };
    values.push(v);
  }
  return { ok: true, values };
}

/** Parse paired data, one observation per line ("x,y" or "x y"). */
export type ParsePairsResult =
  | { ok: true; pairs: Array<[number, number]> }
  | { ok: false; badToken: string };

export function parsePairs(input: string): ParsePairsResult {
  const lines = input
    .split(/\n|\r|;/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const pairs: Array<[number, number]> = [];
  for (const line of lines) {
    const parts = line.split(/[\s,;\t]+/).filter((p) => p.length > 0);
    if (parts.length < 2) return { ok: false, badToken: line };
    const x = Number(parts[0]);
    const y = Number(parts[1]);
    if (!isFinite(x) || !isFinite(y)) return { ok: false, badToken: line };
    pairs.push([x, y]);
  }
  return { ok: true, pairs };
}

/* --------------------------- Formatting ---------------------------- */

/** Human-friendly number formatting for results panels. */
export function fmt(x: number | null | undefined, digits = 4): string {
  if (x === null || x === undefined || Number.isNaN(x)) return "—";
  if (!isFinite(x)) return x > 0 ? "∞" : "-∞";
  if (x === 0) return "0";
  const abs = Math.abs(x);
  const toSuperscriptExp = (): string => {
    const exp = x.toExponential(3); // e.g. "1.2300e-7"
    const [mantissaRaw, exponent] = exp.split("e");
    const mantissa = mantissaRaw.includes(".") ? mantissaRaw.replace(/\.?0+$/, "") : mantissaRaw;
    return `${mantissa} × 10${superscript(Number(exponent))}`;
  };
  // Very large magnitudes always go scientific
  if (abs >= 1e13) return toSuperscriptExp();
  const fixed = x.toFixed(digits);
  // Rounds to zero at requested precision → fall back to scientific
  if (/^-?0\.0*$/.test(fixed) || fixed === "-0") return toSuperscriptExp();
  const trimmed = fixed.includes(".") ? fixed.replace(/\.?0+$/, "") : fixed;
  return trimmed === "-0" ? "0" : trimmed;
}

const SUPERSCRIPTS: Record<string, string> = {
  "0": "⁰",
  "1": "¹",
  "2": "²",
  "3": "³",
  "4": "⁴",
  "5": "⁵",
  "6": "⁶",
  "7": "⁷",
  "8": "⁸",
  "9": "⁹",
  "-": "⁻",
};

function superscript(n: number): string {
  return String(n)
    .split("")
    .map((ch) => SUPERSCRIPTS[ch] ?? ch)
    .join("");
}

export { LN_SQRT_2PI };
