import { useMemo } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { binomCdf, binomPmf, binomSf, fmt } from "@/lib/statistics";
import {
  ChartFrame,
  ExampleButton,
  Field,
  InlineError,
  Note,
  Panel,
  ResultGrid,
  ResultItem,
} from "./shared";
import { CHART_COLORS, useStickyState } from "@/lib/calculator-shared";

const EXAMPLE = { n: "20", p: "0.5", x: "8" };

export default function BinomialModule() {
  const [nRaw, setNRaw] = useStickyState("estardix.calc.binom.n", EXAMPLE.n);
  const [pRaw, setPRaw] = useStickyState("estardix.calc.binom.p", EXAMPLE.p);
  const [xRaw, setXRaw] = useStickyState("estardix.calc.binom.x", EXAMPLE.x);

  const nParsed = useMemo(() => {
    const trimmed = nRaw.trim();
    if (trimmed === "") return { ok: true, values: [] } as const;
    const v = Number(trimmed);
    return Number.isFinite(v) ? { ok: true, values: [v] } as const : { ok: false, badToken: trimmed } as const;
  }, [nRaw]);

  const xParsed = useMemo(() => {
    const trimmed = xRaw.trim();
    if (trimmed === "") return { ok: true, values: [] } as const;
    const v = Number(trimmed);
    return Number.isFinite(v) ? { ok: true, values: [v] } as const : { ok: false, badToken: trimmed } as const;
  }, [xRaw]);

  const model = useMemo(() => {
    if (!nParsed.ok || !xParsed.ok) return { error: "Ingresa números válidos." } as const;
    if (nParsed.values.length === 0 || xParsed.values.length === 0)
      return { error: "Completa todos los campos." } as const;
    const n = nParsed.values[0];
    const p = pRaw.trim() === "" ? NaN : Number(pRaw);
    const x = xParsed.values[0];
    if (!Number.isInteger(n) || n < 1 || n > 10000)
      return { error: "El número de ensayos n debe ser un entero entre 1 y 10 000." } as const;
    if (!(p >= 0 && p <= 1))
      return { error: "La probabilidad p debe estar entre 0 y 1." } as const;
    if (!Number.isInteger(x) || x < 0 || x > n)
      return { error: `El número de éxitos x debe ser un entero entre 0 y n (${n}).` } as const;
    return {
      error: null,
      n,
      p,
      x,
      pmf: binomPmf(n, x, p),
      cdf: binomCdf(n, x, p),
      sf: binomSf(n, x, p),
      mean: n * p,
      variance: n * p * (1 - p),
    } as const;
  }, [nParsed, xParsed, pRaw]);

  const chartData = useMemo(() => {
    if (model.error) return [];
    const { n, p } = model;
    const mean = n * p;
    const sd = Math.sqrt(n * p * (1 - p));
    const lo = Math.max(0, Math.floor(mean - 4 * sd));
    const hi = Math.min(n, Math.ceil(mean + 4 * sd));
    const rows: Array<{ k: number; pmf: number; selected: number | null }> = [];
    for (let k = lo; k <= hi; k++) {
      rows.push({ k, pmf: binomPmf(n, k, p), selected: k === model.x ? binomPmf(n, k, p) : null });
    }
    return rows;
  }, [model]);

  return (
    <div className="space-y-5">
      <Panel
        title="Distribución Binomial"
        subtitle="X ~ Bin(n, p). Calcula probabilidades del número de éxitos en n ensayos independientes."
        right={
          <ExampleButton
            onClick={() => {
              setNRaw(EXAMPLE.n);
              setPRaw(EXAMPLE.p);
              setXRaw(EXAMPLE.x);
            }}
          />
        }
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <Field
            label="Ensayos (n)"
            type="number"
            value={nRaw}
            onChange={setNRaw}
            hint="entero ≥ 1"
          />
          <Field
            label="Prob. de éxito (p)"
            type="number"
            value={pRaw}
            onChange={setPRaw}
            hint="entre 0 y 1"
          />
          <Field
            label="Éxitos (x)"
            type="number"
            value={xRaw}
            onChange={setXRaw}
            hint="entero"
          />
        </div>
        {model.error && (
          <div className="mt-4">
            <InlineError message={model.error} />
          </div>
        )}
      </Panel>

      {!model.error && (
        <>
          <Panel title={`Probabilidades en x = ${model.x}`}>
            <ResultGrid>
              <ResultItem label={`P(X = ${model.x})`} value={fmt(model.pmf, 6)} highlight />
              <ResultItem
                label={`P(X ≤ ${model.x})`}
                value={fmt(model.cdf, 6)}
                note="a lo sumo x éxitos"
              />
              <ResultItem
                label={`P(X ≥ ${model.x})`}
                value={fmt(model.sf, 6)}
                note="al menos x éxitos"
              />
              <ResultItem label="Media E(X) = np" value={fmt(model.mean)} />
              <ResultItem label="Varianza np(1−p)" value={fmt(model.variance)} />
              <ResultItem label="Desv. estándar √np(1−p)" value={fmt(Math.sqrt(model.variance))} />
            </ResultGrid>
            <Note>
              Comprobaciones de complemento: P(X &gt; x) = 1 − P(X ≤ x) y P(X &lt; x) = 1 − P(X ≥ x).
            </Note>
          </Panel>

          <Panel title="Distribución">
            <ChartFrame>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
                  <XAxis
                    dataKey="k"
                    tick={CHART_COLORS.tick}
                    tickLine={false}
                    axisLine={{ stroke: CHART_COLORS.axis }}
                  />
                  <YAxis tick={CHART_COLORS.tick} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={CHART_COLORS.tooltipStyle}
                    formatter={(value: number | string, name: string) =>
                      name === "pmf"
                        ? [Number(value).toExponential(3), "P(X = k)"]
                        : [Number(value).toExponential(3), "seleccionado"]
                    }
                    labelFormatter={(label) => `k = ${label}`}
                  />
                  <Bar dataKey="pmf" fill={CHART_COLORS.accentLight} radius={[3, 3, 0, 0]} />
                  <Bar dataKey="selected" fill={CHART_COLORS.accent} radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </ChartFrame>
            {chartData.length > 0 && chartData[0].k > 0 && (
              <Note>
                Mostrando k = {chartData[0].k}…{chartData[chartData.length - 1].k} (región central
                de la distribución).
              </Note>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
