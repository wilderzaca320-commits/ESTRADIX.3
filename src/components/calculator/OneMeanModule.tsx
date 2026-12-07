import { useMemo } from "react";
import { fmt, oneMeanTTest, parseNumbers, type Alternative } from "@/lib/statistics";
import { ALPHA_OPTIONS, ALT_OPTIONS } from "./module-configs";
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

const EXAMPLE = {
  data: "24.4, 22.6, 25.1, 23.9, 26.3, 22.8, 24.7, 25.5, 23.2, 24.1",
  mu0: "23",
};

export function DecisionBadge({ reject, alpha }: { reject: boolean; alpha: number }) {
  return (
    <span
      className={
        reject
          ? "inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-400"
          : "inline-flex items-center gap-1.5 rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-400"
      }
    >
      <span className={reject ? "text-emerald-400" : "text-amber-400"}>{reject ? "✓" : "•"}</span>
      {reject ? `Rechazar H₀ con α = ${alpha}` : `No rechazar H₀ con α = ${alpha}`}
    </span>
  );
}

export default function OneMeanModule() {
  const [inputMode, setInputMode] = useStickyState<"data" | "summary">(
    "estardix.calc.onemean.mode",
    "data",
  );
  const [dataRaw, setDataRaw] = useStickyState("estardix.calc.onemean.data", EXAMPLE.data);
  const [meanRaw, setMeanRaw] = useStickyState("estardix.calc.onemean.mean", "");
  const [sdRaw, setSdRaw] = useStickyState("estardix.calc.onemean.sd", "");
  const [nRaw, setNRaw] = useStickyState("estardix.calc.onemean.n", "");
  const [mu0Raw, setMu0Raw] = useStickyState("estardix.calc.onemean.mu0", EXAMPLE.mu0);
  const [alt, setAlt] = useStickyState<Alternative>("estardix.calc.onemean.alt", "two-sided");
  const [alphaRaw, setAlphaRaw] = useStickyState("estardix.calc.onemean.alpha", "0.05");

  /* ---------------------- derive sample statistics ------------------- */
  const stats = useMemo(() => {
    if (inputMode === "data") {
      const parsed = parseNumbers(dataRaw);
      if (!parsed.ok) return { error: `Invalid number: “${parsed.badToken}”` } as const;
      const values = parsed.values;
      if (values.length < 2) return { error: "Ingresa al menos dos observaciones." } as const;
      let sum = 0;
      for (const v of values) sum += v;
      const mean = sum / values.length;
      let ss = 0;
      for (const v of values) ss += (v - mean) * (v - mean);
      return {
        mean,
        sd: Math.sqrt(ss / (values.length - 1)),
        n: values.length,
        error: null,
      } as const;
    }
    const mean = Number(meanRaw);
    const sd = Number(sdRaw);
    const n = Number(nRaw);
    if (!isFinite(mean)) return { error: "La media muestral debe ser un número." } as const;
    if (!(sd >= 0)) return { error: "La desv. estándar muestral debe ser ≥ 0." } as const;
    if (!Number.isInteger(n) || n < 2)
      return { error: "El tamaño muestral n debe ser un entero ≥ 2." } as const;
    return { mean, sd, n, error: null } as const;
  }, [inputMode, dataRaw, meanRaw, sdRaw, nRaw]);

  const test = useMemo(() => {
    if (stats.error) return null;
    const mu0 = Number(mu0Raw);
    const alpha = Number(alphaRaw);
    if (!isFinite(mu0)) return null;
    if (!(alpha > 0 && alpha < 1)) return null;
    return oneMeanTTest(stats.mean, stats.sd, stats.n, mu0, alpha, alt);
  }, [stats, mu0Raw, alphaRaw, alt]);

  return (
    <div className="space-y-5">
      <Panel
        title="Una Media — Prueba t e Intervalo de Confianza"
        subtitle="Prueba H₀: μ = μ₀ con una prueba t con gl = n − 1."
        right={
          <ExampleButton
            onClick={() => {
              setInputMode("data");
              setDataRaw(EXAMPLE.data);
              setMu0Raw(EXAMPLE.mu0);
            }}
          />
        }
      >
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Segmented
            options={[
              { value: "data", label: "Datos crudos" },
              { value: "summary", label: "Estadísticos de resumen" },
            ]}
            value={inputMode}
            onChange={setInputMode}
          />
        </div>

        {inputMode === "data" ? (
          <DataArea
            label="Sample data"
            rows={4}
            value={dataRaw}
            onChange={setDataRaw}
            placeholder="e.g. 24.4, 22.6, 25.1 …"
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Sample mean (x̄)" type="number" value={meanRaw} onChange={setMeanRaw} />
            <Field
              label="Sample std dev (s)"
              type="number"
              value={sdRaw}
              onChange={setSdRaw}
              hint="≥ 0"
            />
            <Field
              label="Sample size (n)"
              type="number"
              value={nRaw}
              onChange={setNRaw}
              hint="integer ≥ 2"
            />
          </div>
        )}

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <Field label="Null value (μ₀)" type="number" value={mu0Raw} onChange={setMu0Raw} />
          <div>
            <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
              Alternative
            </span>
            <Segmented options={ALT_OPTIONS} value={alt} onChange={setAlt} />
          </div>
          <div>
            <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
              Significance
            </span>
            <Segmented
              options={ALPHA_OPTIONS.map((o) => ({
                value: o.value,
                label: `α = ${o.value}`,
              }))}
              value={alphaRaw}
              onChange={setAlphaRaw}
            />
          </div>
        </div>
        {stats.error && (
          <div className="mt-4">
            <InlineError message={stats.error} />
          </div>
        )}
      </Panel>

      {test && !stats.error ? (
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
              <ResultItem label="Degrees of freedom" value={fmt(test.df)} />
              <ResultItem label="Std error x̄" value={fmt(test.se, 6)} />
              <ResultItem label="Sample mean x̄" value={fmt(test.mean)} />
              <ResultItem label="Sample std dev s" value={fmt(test.sd)} />
              <ResultItem label="n" value={fmt(test.n)} />
              <ResultItem label="Cohen's d" value={fmt(test.cohensD)} note="effect size" />
            </ResultGrid>
          </Panel>

          <Panel title={`${fmt((1 - Number(alphaRaw)) * 100, 0)}% confidence interval for μ`}>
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
              Interpretation: we are {(1 - Number(alphaRaw)) * 100}% confident that the true mean
              lies between {fmt(test.ciLow)} and {fmt(test.ciHigh)}
              {test.reject
                ? `. Since the interval ${test.ciLow <= Number(mu0Raw) && Number(mu0Raw) <= test.ciHigh ? "contains" : "does not contain"} μ₀ = ${fmt(Number(mu0Raw))}, this agrees with the decision above.`
                : "."}
            </Note>
          </Panel>
        </>
      ) : (
        !stats.error && (
          <Panel>
            <p className="text-sm text-muted">Complete the inputs to run the test.</p>
          </Panel>
        )
      )}
    </div>
  );
}
