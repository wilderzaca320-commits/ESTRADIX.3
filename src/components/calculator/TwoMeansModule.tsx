import { useMemo } from "react";
import { fmt, parseNumbers, twoMeansTTest, type Alternative } from "@/lib/statistics";
import {
  DataArea,
  ExampleButton,
  Field,
  InlineError,
  Note,
  Panel,
  ResultGrid,
  ResultItem,
  Segmented,
} from "./shared";
import { useStickyState } from "@/lib/calculator-shared";
import { ALPHA_OPTIONS, ALT_OPTIONS } from "./module-configs";
import { DecisionBadge } from "./OneMeanModule";

const EXAMPLE = {
  g1: "88, 92, 79, 85, 90, 84, 91, 87",
  g2: "76, 82, 74, 80, 78, 73, 81",
};

interface GroupStats {
  mean: number;
  sd: number;
  n: number;
}

function useGroup(
  mode: "data" | "summary",
  dataRaw: string,
  meanRaw: string,
  sdRaw: string,
  nRaw: string,
): { stats: GroupStats | null; error: string | null } {
  return useMemo(() => {
    if (mode === "data") {
      const parsed = parseNumbers(dataRaw);
      if (!parsed.ok) return { stats: null, error: `Invalid number: “${parsed.badToken}”` };
      const values = parsed.values;
      if (values.length < 2) return { stats: null, error: "Enter at least two observations." };
      let sum = 0;
      for (const v of values) sum += v;
      const mean = sum / values.length;
      let ss = 0;
      for (const v of values) ss += (v - mean) * (v - mean);
      return {
        stats: { mean, sd: Math.sqrt(ss / (values.length - 1)), n: values.length },
        error: null,
      };
    }
    const mean = Number(meanRaw);
    const sd = Number(sdRaw);
    const n = Number(nRaw);
    if (!isFinite(mean)) return { stats: null, error: "Group mean must be a number." };
    if (!(sd >= 0)) return { stats: null, error: "Group std dev must be ≥ 0." };
    if (!Number.isInteger(n) || n < 2)
      return { stats: null, error: "Group size n must be an integer ≥ 2." };
    return { stats: { mean, sd, n }, error: null };
  }, [mode, dataRaw, meanRaw, sdRaw, nRaw]);
}

export default function TwoMeansModule() {
  const [inputMode, setInputMode] = useStickyState<"data" | "summary">(
    "estardix.calc.twomeans.mode",
    "data",
  );
  const [g1Raw, setG1Raw] = useStickyState("estardix.calc.twomeans.g1", EXAMPLE.g1);
  const [g2Raw, setG2Raw] = useStickyState("estardix.calc.twomeans.g2", EXAMPLE.g2);
  const [m1Raw, setM1Raw] = useStickyState("estardix.calc.twomeans.m1", "");
  const [s1Raw, setS1Raw] = useStickyState("estardix.calc.twomeans.s1", "");
  const [n1Raw, setN1Raw] = useStickyState("estardix.calc.twomeans.n1", "");
  const [m2Raw, setM2Raw] = useStickyState("estardix.calc.twomeans.m2", "");
  const [s2Raw, setS2Raw] = useStickyState("estardix.calc.twomeans.s2", "");
  const [n2Raw, setN2Raw] = useStickyState("estardix.calc.twomeans.n2", "");
  const [variances, setVariances] = useStickyState<"unequal" | "equal">(
    "estardix.calc.twomeans.var",
    "unequal",
  );
  const [alt, setAlt] = useStickyState<Alternative>("estardix.calc.twomeans.alt", "two-sided");
  const [alphaRaw, setAlphaRaw] = useStickyState("estardix.calc.twomeans.alpha", "0.05");

  const group1 = useGroup(inputMode, g1Raw, m1Raw, s1Raw, n1Raw);
  const group2 = useGroup(inputMode, g2Raw, m2Raw, s2Raw, n2Raw);

  const test = useMemo(() => {
    if (group1.error || group2.error || !group1.stats || !group2.stats) return null;
    const alpha = Number(alphaRaw);
    if (!(alpha > 0 && alpha < 1)) return null;
    const a = group1.stats;
    const b = group2.stats;
    return twoMeansTTest(a.mean, a.sd, a.n, b.mean, b.sd, b.n, alpha, alt, variances === "equal");
  }, [group1, group2, alt, alphaRaw, variances]);

  const summaryError =
    inputMode === "summary"
      ? group1.error && group2.error
        ? `${group1.error} / ${group2.error}`
        : group1.error || group2.error
      : null;

  return (
    <div className="space-y-5">
      <Panel
        title="Difference in Means — Two-Sample t"
        subtitle="Compare μ₁ − μ₂ from two independent groups."
        right={
          <ExampleButton
            onClick={() => {
              setInputMode("data");
              setG1Raw(EXAMPLE.g1);
              setG2Raw(EXAMPLE.g2);
            }}
          />
        }
      >
        <div className="mb-4 flex flex-wrap items-center gap-4">
          <Segmented
            options={[
              { value: "data", label: "Raw data" },
              { value: "summary", label: "Summary stats" },
            ]}
            value={inputMode}
            onChange={setInputMode}
          />
          <Segmented
            options={[
              { value: "unequal", label: "Unequal variances (Welch)" },
              { value: "equal", label: "Equal variances (pooled)" },
            ]}
            value={variances}
            onChange={setVariances}
          />
        </div>

        {inputMode === "data" ? (
          <div className="grid gap-4 lg:grid-cols-2">
            <DataArea
              label="Group 1 data"
              rows={4}
              value={g1Raw}
              onChange={setG1Raw}
              placeholder="e.g. 88, 92, 79 …"
            />
            <DataArea
              label="Group 2 data"
              rows={4}
              value={g2Raw}
              onChange={setG2Raw}
              placeholder="e.g. 76, 82, 74 …"
            />
          </div>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Mean x̄₁" type="number" value={m1Raw} onChange={setM1Raw} />
              <Field label="Std dev s₁" type="number" value={s1Raw} onChange={setS1Raw} />
              <Field
                label="Size n₁"
                type="number"
                value={n1Raw}
                onChange={setN1Raw}
                hint="integer ≥ 2"
              />
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              <Field label="Mean x̄₂" type="number" value={m2Raw} onChange={setM2Raw} />
              <Field label="Std dev s₂" type="number" value={s2Raw} onChange={setS2Raw} />
              <Field
                label="Size n₂"
                type="number"
                value={n2Raw}
                onChange={setN2Raw}
                hint="integer ≥ 2"
              />
            </div>
          </>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
              Alternative
            </span>
            <Segmented
              options={ALT_OPTIONS.map((o) => ({
                value: o.value,
                label: o.label.replace("μ", "μ₁−μ₂").replace("μ₀", "Δ₀"),
              }))}
              value={alt}
              onChange={setAlt}
            />
          </div>
          <div>
            <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
              Significance
            </span>
            <Segmented
              options={ALPHA_OPTIONS.map((o) => ({ value: o.value, label: `α = ${o.value}` }))}
              value={alphaRaw}
              onChange={setAlphaRaw}
            />
          </div>
        </div>
        {summaryError && (
          <div className="mt-4">
            <InlineError message={summaryError} />
          </div>
        )}
      </Panel>

      {test && !(inputMode === "data" && (group1.error || group2.error)) ? (
        <>
          <Panel title="Test result">
            <div className="mb-4">
              <DecisionBadge reject={test.reject} alpha={Number(alphaRaw)} />
            </div>
            <ResultGrid cols={4}>
              <ResultItem
                label="p-value"
                value={fmt(test.pValue, 6)}
                highlight
                note={`vs α = ${alphaRaw}`}
              />
              <ResultItem label="t statistic" value={fmt(test.t, 6)} />
              <ResultItem
                label="Degrees of freedom"
                value={fmt(test.df)}
                note={variances === "equal" ? "n₁ + n₂ − 2" : "Welch–Satterthwaite"}
              />
              <ResultItem label="Std error of x̄₁ − x̄₂" value={fmt(test.se, 6)} />
              <ResultItem label="x̄₁" value={fmt(test.mean1)} />
              <ResultItem label="x̄₂" value={fmt(test.mean2)} />
              <ResultItem label="Difference x̄₁ − x̄₂" value={fmt(test.diff)} highlight />
              <ResultItem
                label={variances === "equal" ? "Pooled variance s²ₚ" : "Variance ratio s₁²/s₂²"}
                value={
                  variances === "equal"
                    ? test.pooledVariance !== null
                      ? fmt(test.pooledVariance)
                      : "—"
                    : fmt((test.sd1 * test.sd1) / (test.sd2 * test.sd2))
                }
              />
            </ResultGrid>
          </Panel>

          <Panel title={`${fmt((1 - Number(alphaRaw)) * 100, 0)}% confidence interval for μ₁ − μ₂`}>
            <ResultGrid cols={3}>
              <ResultItem label="Lower bound" value={fmt(test.ciLow, 6)} />
              <ResultItem label="Upper bound" value={fmt(test.ciHigh, 6)} />
              <ResultItem
                label="Interval"
                value={`${fmt(test.ciLow)} … ${fmt(test.ciHigh)}`}
                highlight
                note={`margin of error ± ${fmt((test.ciHigh - test.ciLow) / 2, 4)}`}
              />
            </ResultGrid>
            <Note>
              The interval{" "}
              {test.ciLow <= 0 && test.ciHigh >= 0
                ? "contains 0, consistent with failing to reject H₀"
                : "does not contain 0, consistent with rejecting H₀"}{" "}
              at the chosen α.
            </Note>
          </Panel>
        </>
      ) : (
        !summaryError && (
          <Panel>
            <p className="text-sm text-muted">Complete both groups to run the test.</p>
          </Panel>
        )
      )}
    </div>
  );
}
