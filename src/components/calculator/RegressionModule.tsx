import { useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmt, linearRegression, parsePairs, studentTInv } from "@/lib/statistics";
import {
  ChartFrame,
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
import { CHART_COLORS, useStickyState } from "@/lib/calculator-shared";

type InputMode = "pairs" | "summary";

const EXAMPLE_PAIRS = `8.0 24
9.5 29
10.0 30
11.5 32
12.0 33
13.0 36
14.5 38
15.0 40
16.0 42
17.5 44`;

export default function RegressionModule() {
  const [inputMode, setInputMode] = useStickyState<InputMode>("estardix.calc.reg.mode", "pairs");
  const [pairsRaw, setPairsRaw] = useStickyState("estardix.calc.reg.pairs", EXAMPLE_PAIRS);
  const [meanXRaw, setMeanXRaw] = useStickyState("estardix.calc.reg.mx", "12.7");
  const [meanYRaw, setMeanYRaw] = useStickyState("estardix.calc.reg.my", "34.8");
  const [sxxRaw, setSxxRaw] = useStickyState("estardix.calc.reg.sxx", "84.5");
  const [sxyRaw, setSxyRaw] = useStickyState("estardix.calc.reg.sxy", "176.2");
  const [syyRaw, setSyyRaw] = useStickyState("estardix.calc.reg.syy", "372.1");
  const [nRaw, setNRaw] = useStickyState("estardix.calc.reg.n", "10");
  const [predXRaw, setPredXRaw] = useStickyState("estardix.calc.reg.pred", "14");
  const [alphaRaw, setAlphaRaw] = useStickyState("estardix.calc.reg.alpha", "0.05");

  const summary = useMemo(() => {
    if (inputMode === "pairs") {
      const parsed = parsePairs(pairsRaw);
      if (!parsed.ok) return { error: `Par inválido: "${parsed.badToken}"` } as const;
      if (parsed.pairs.length < 2)
        return { error: "Ingresa al menos 2 pares de datos." } as const;
      const model = linearRegression(parsed.pairs);
      if (!model) return { error: "No se pudo ajustar el modelo (¿x constante?)." } as const;
      return { error: null, pairs: parsed.pairs, model, n: model.n } as const;
    }

    const n = Number(nRaw);
    const mx = Number(meanXRaw);
    const my = Number(meanYRaw);
    const sxx = Number(sxxRaw);
    const sxy = Number(sxyRaw);
    const syy = Number(syyRaw);
    if (!isFinite(n) || n < 2)
      return { error: "El tamaño n debe ser un entero ≥ 2." } as const;
    if (!isFinite(mx) || !isFinite(my))
      return { error: "Las medias deben ser numéricas." } as const;
    if (!(sxx > 0)) return { error: "Sxx debe ser > 0." } as const;
    if (!isFinite(sxy) || !isFinite(syy))
      return { error: "Sxy y Syy deben ser numéricos." } as const;

    const slope = sxy / sxx;
    const intercept = my - slope * mx;
    let sse = syy - (sxy * sxy) / sxx;
    if (sse < 0) sse = 0;
    const r = sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : 0;
    const seEstimate = n > 2 ? Math.sqrt(sse / (n - 2)) : NaN;
    const slopeSe = seEstimate / Math.sqrt(sxx);
    const slopeT = slopeSe === 0 || isNaN(slopeSe) ? NaN : slope / slopeSe;
    const slopeP = isNaN(slopeT)
      ? NaN
      : 2 * (1 - studentTInv(Math.abs(slopeT), Math.max(1, n - 2)));

    return {
      error: null,
      pairs: null as Array<[number, number]> | null,
      model: {
        n,
        slope,
        intercept,
        r,
        r2: r * r,
        seEstimate,
        slopeSe,
        slopeT,
        slopeP,
        meanX: mx,
        meanY: my,
        predict: (x: number) => intercept + slope * x,
      },
      n,
    } as const;
  }, [inputMode, pairsRaw, meanXRaw, meanYRaw, sxxRaw, sxyRaw, syyRaw, nRaw]);

  const predX = Number(predXRaw);
  const alpha = Number(alphaRaw);

  return (
    <div className="space-y-5">
      <Panel
        title="Regresión Lineal"
        subtitle="Ajusta y = a + bx por mínimos cuadrados, con inferencia sobre la pendiente."
        right={
          <ExampleButton
            onClick={() => {
              setInputMode("pairs");
              setPairsRaw(EXAMPLE_PAIRS);
              setMeanXRaw("12.7");
              setMeanYRaw("34.8");
              setSxxRaw("84.5");
              setSxyRaw("176.2");
              setSyyRaw("372.1");
              setNRaw("10");
              setPredXRaw("14");
              setAlphaRaw("0.05");
            }}
          />
        }
      >
        <div className="mb-4">
          <Segmented
            options={[
              { value: "pairs", label: "Pares (x, y)" },
              { value: "summary", label: "Estadísticos de resumen (Sxx, Sxy, Syy)" },
            ]}
            value={inputMode}
            onChange={setInputMode}
          />
        </div>

        {inputMode === "pairs" ? (
          <div className="grid gap-4 lg:grid-cols-[1fr_240px]">
            <DataArea
              label="Observaciones"
              value={pairsRaw}
              onChange={setPairsRaw}
              rows={7}
              placeholder={"8.0 24\n9.5 29\n10.0 30"}
            />
            <div className="grid gap-4">
              <Field
                label="Valor para predecir (x₀)"
                type="number"
                value={predXRaw}
                onChange={setPredXRaw}
              />
              <Field
                label="Nivel α (confianza 1 − α)"
                type="number"
                value={alphaRaw}
                onChange={setAlphaRaw}
                hint="ej. 0.05 → IC 95%"
              />
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Tamaño n" type="number" value={nRaw} onChange={setNRaw} hint="≥ 2" />
            <Field label="Media de x" type="number" value={meanXRaw} onChange={setMeanXRaw} />
            <Field label="Media de y" type="number" value={meanYRaw} onChange={setMeanYRaw} />
            <Field label="Sxx = Σ(xᵢ − x̄)²" type="number" value={sxxRaw} onChange={setSxxRaw} hint="> 0" />
            <Field label="Sxy = Σ(xᵢ − x̄)(yᵢ − ȳ)" type="number" value={sxyRaw} onChange={setSxyRaw} />
            <Field label="Syy = Σ(yᵢ − ȳ)²" type="number" value={syyRaw} onChange={setSyyRaw} />
            <Field
              label="Valor para predecir (x₀)"
              type="number"
              value={predXRaw}
              onChange={setPredXRaw}
            />
            <Field
              label="Nivel α"
              type="number"
              value={alphaRaw}
              onChange={setAlphaRaw}
              hint="0.05 → IC 95%"
            />
          </div>
        )}

        {summary.error && (
          <div className="mt-4">
            <InlineError message={summary.error} />
          </div>
        )}
      </Panel>

      {summary.model && (
        <>
          <Panel title="Coeficientes">
            <ResultGrid cols={4}>
              <ResultItem label="Intercepto a" value={fmt(summary.model.intercept)} highlight />
              <ResultItem label="Pendiente b" value={fmt(summary.model.slope)} highlight />
              <ResultItem label="SE de b" value={fmt(summary.model.slopeSe)} />
              <ResultItem
                label="t para b"
                value={fmt(summary.model.slopeT)}
                note={`p = ${fmt(summary.model.slopeP, 6)}`}
              />
            </ResultGrid>
            <Note>
              b = Sxy / Sxx. IC para b: b ± t({summary.model.n - 2}, {1 - alpha}) · SE(b).
            </Note>
          </Panel>

          <Panel title="Bondad de ajuste">
            <ResultGrid cols={3}>
              <ResultItem label="Correlación r" value={fmt(summary.model.r)} highlight />
              <ResultItem label="R²" value={fmt(summary.model.r2)} highlight />
              <ResultItem
                label="SE del estimador"
                value={fmt(summary.model.seEstimate)}
                note="desviación estándar de los residuos"
              />
            </ResultGrid>
            <Note>
              R² = {fmt(summary.model.r2 * 100, 1)}% de la variación en y se explica por la
              regresión con x.
            </Note>
          </Panel>

          {summary.pairs && (
            <Panel title="Gráfico de dispersión + regresión">
              <ChartFrame height="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                    <CartesianGrid stroke={CHART_COLORS.grid} />
                    <XAxis
                      dataKey="x"
                      type="number"
                      tick={CHART_COLORS.tick}
                      tickLine={false}
                      axisLine={{ stroke: CHART_COLORS.axis }}
                      name="x"
                    />
                    <YAxis
                      dataKey="y"
                      type="number"
                      tick={CHART_COLORS.tick}
                      tickLine={false}
                      axisLine={false}
                      name="y"
                    />
                    <Tooltip
                      contentStyle={CHART_COLORS.tooltipStyle}
                      formatter={(value: number, name: string) => [
                        Number(value).toFixed(3),
                        name === "y" ? "observado" : "x",
                      ]}
                    />
                    <Scatter
                      data={summary.pairs.map(([x, y]) => ({ x, y }))}
                      fill={CHART_COLORS.accent}
                      r={4}
                    />
                  </ScatterChart>
                </ResponsiveContainer>
              </ChartFrame>
              <Note>
                Línea de regresión: ŷ = {fmt(summary.model.intercept)} + {fmt(summary.model.slope)}x.
              </Note>
            </Panel>
          )}

          {isFinite(predX) && (
            <Panel title="Predicción">
              <ResultGrid cols={3}>
                <ResultItem
                  label={`Predicción ŷ para x₀ = ${fmt(predX)}`}
                  value={fmt(summary.model.predict(predX))}
                  highlight
                />
                <ResultItem
                  label="En términos de fórmula"
                  value={`${fmt(summary.model.intercept)} + ${fmt(summary.model.slope)}·${fmt(predX)}`}
                />
                <ResultItem
                  label="R²"
                  value={`${fmt(summary.model.r2 * 100, 1)}%`}
                  note="varianza explicada"
                />
              </ResultGrid>
              <Note>
                Predicción puntual: ŷ₀ = a + b·x₀. Para intervalos de predicción se requiere
                la desviación estándar de los residuos y los valores individuales.
              </Note>
            </Panel>
          )}
        </>
      )}
    </div>
  );
}
