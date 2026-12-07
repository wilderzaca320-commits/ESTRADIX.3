import { useMemo } from "react";
import { Sigma } from "lucide-react";
import { fmt, parseNumbers, summarize, type DataSummary } from "@/lib/statistics";
import { ChartFrame, DataArea, ExampleButton, Note, Panel, ResultGrid, ResultItem } from "./shared";
import { useStickyState } from "@/lib/calculator-shared";

const EXAMPLE = "46, 42, 55, 48, 51, 44, 47, 49, 53, 45, 50, 52, 41, 58, 49";

export default function DataSummaryModule() {
  const [raw, setRaw] = useStickyState("estardix.calc.summary", EXAMPLE);

  const parsed = useMemo(() => parseNumbers(raw), [raw]);
  const summary = useMemo(
    () => (parsed.ok && parsed.values.length > 0 ? summarize(parsed.values) : null),
    [parsed],
  );

  return (
    <div className="space-y-5">
      <Panel
        title="Resumen de datos"
        subtitle="Estadística descriptiva de una muestra. Separa los valores con comas, espacios o saltos de línea."
        right={<ExampleButton onClick={() => setRaw(EXAMPLE)} />}
      >
        <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
          <DataArea
            label="Conjunto de datos"
            value={raw}
            onChange={setRaw}
            error={!parsed.ok ? `Número inválido: “${parsed.badToken}”` : null}
            placeholder="p. ej. 12, 15, 15, 17, 18, 21"
          />
          <BoxPlot summary={summary} values={parsed.ok ? parsed.values : []} />
        </div>
      </Panel>

      {summary ? (
        <>
          <Panel title="Centro y dispersión">
            <ResultGrid>
              <ResultItem label="n" value={fmt(summary.n)} />
              <ResultItem label="Media (x̄)" value={fmt(summary.mean)} highlight />
              <ResultItem label="Mediana" value={fmt(summary.median)} highlight />
              <ResultItem
                label="Moda"
                value={
                  summary.modes.length > 3
                    ? "Sin moda única"
                    : summary.modes.length > 0
                      ? summary.modes.map((m) => fmt(m)).join(", ")
                      : "Ninguna"
                }
              />
              <ResultItem label="Suma (Σx)" value={fmt(summary.sum)} />
              <ResultItem label="ESM (s/√n)" value={fmt(summary.sem)} />
            </ResultGrid>
          </Panel>

          <Panel title="Cuartiles y rango">
            <ResultGrid>
              <ResultItem label="Mín" value={fmt(summary.min)} />
              <ResultItem label="Q1 (25%)" value={fmt(summary.q1)} />
              <ResultItem label="Q3 (75%)" value={fmt(summary.q3)} />
              <ResultItem label="Máx" value={fmt(summary.max)} />
              <ResultItem label="Rango" value={fmt(summary.range)} />
              <ResultItem label="RIC" value={fmt(summary.iqr)} />
            </ResultGrid>
          </Panel>

          <Panel title="Variabilidad">
            <ResultGrid>
              <ResultItem
                label="Varianza s² (muestral)"
                value={summary.varSample === null ? "Se requiere n ≥ 2" : fmt(summary.varSample)}
              />
              <ResultItem
                label="Desv. estándar s (muestral)"
                value={summary.sdSample === null ? "Se requiere n ≥ 2" : fmt(summary.sdSample)}
                highlight
              />
              <ResultItem label="Varianza σ² (poblacional)" value={fmt(summary.varPopulation)} />
              <ResultItem label="Desv. estándar σ (poblacional)" value={fmt(summary.sdPopulation)} />
              <ResultItem
                label={`Valores atípicos (1.5·RIC)`}
                value={
                  summary.outliers.length === 0
                    ? "Ninguno"
                    : summary.outliers
                        .slice(0, 6)
                        .map((o) => fmt(o))
                        .join(", ") + (summary.outliers.length > 6 ? " …" : "")
                }
                note={`límites: [${fmt(summary.lowerFence)}, ${fmt(summary.upperFence)}]`}
              />
            </ResultGrid>
            <Note>
              Los cuartiles usan interpolación lineal (tipo 7). Los estadísticos muestrales (s, s²)
              dividen entre n−1; los poblacionales (σ, σ²) dividen entre n.
            </Note>
          </Panel>
        </>
      ) : (
        parsed.ok && (
          <Panel>
            <p className="text-sm text-muted">Ingresa al menos un número para ver el resumen.</p>
          </Panel>
        )
      )}
    </div>
  );
}

/* ------------------------------ Box plot ---------------------------- */

function BoxPlot({ summary, values }: { summary: DataSummary | null; values: number[] }) {
  if (!summary || values.length === 0) {
    return (
      <div className="flex min-h-[180px] items-center justify-center rounded-xl border border-stroke bg-bg text-xs text-muted">
        El diagrama de caja aparecerá aquí
      </div>
    );
  }

  const { q1, q3, median, min, max, lowerFence, upperFence } = summary;

  // Whiskers extend to the smallest/largest observations inside the fences.
  let whiskerLow = Infinity;
  let whiskerHigh = -Infinity;
  for (const v of values) {
    if (v >= lowerFence && v <= upperFence) {
      if (v < whiskerLow) whiskerLow = v;
      if (v > whiskerHigh) whiskerHigh = v;
    }
  }
  if (!isFinite(whiskerLow)) whiskerLow = min;
  if (!isFinite(whiskerHigh)) whiskerHigh = max;

  const dMin = whiskerLow;
  const dMax = whiskerHigh;
  const span = dMax - dMin || Math.abs(dMax) || 1;

  const W = 100;
  const xOf = (v: number) => ((v - dMin) / span) * W;
  const xCap = (v: number) => Math.min(98, Math.max(2, xOf(v)));

  return (
    <div className="flex min-h-[180px] flex-col justify-between rounded-xl border border-stroke bg-bg p-4">
      <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
        Diagrama de caja
      </span>
      <ChartFrame height="h-28">
        <svg viewBox="0 0 100 40" className="h-full w-full" preserveAspectRatio="none">
          {/* axis */}
          <line x1="2" y1="20" x2="98" y2="20" stroke="#262626" strokeWidth="0.6" />
          {/* whiskers */}
          <line
            x1={xCap(whiskerLow)}
            y1="20"
            x2={xCap(q1)}
            y2="20"
            stroke="#4e85bf"
            strokeWidth="1"
          />
          <line
            x1={xCap(q3)}
            y1="20"
            x2={xCap(whiskerHigh)}
            y2="20"
            stroke="#4e85bf"
            strokeWidth="1"
          />
          <line
            x1={xCap(whiskerLow)}
            y1="15"
            x2={xCap(whiskerLow)}
            y2="25"
            stroke="#4e85bf"
            strokeWidth="1"
          />
          <line
            x1={xCap(whiskerHigh)}
            y1="15"
            x2={xCap(whiskerHigh)}
            y2="25"
            stroke="#4e85bf"
            strokeWidth="1"
          />
          {/* box */}
          <rect
            x={xOf(q1)}
            y="13"
            width={Math.max(0.8, xOf(q3) - xOf(q1))}
            height="14"
            fill="rgba(78,133,191,0.25)"
            stroke="#89aacc"
            strokeWidth="0.8"
          />
          {/* median */}
          <line
            x1={xOf(median)}
            y1="13"
            x2={xOf(median)}
            y2="27"
            stroke="#f5f5f5"
            strokeWidth="1"
          />
          {/* outliers */}
          {summary.outliers.slice(0, 20).map((o, i) => (
            <circle
              key={i}
              cx={xOf(o)}
              cy="20"
              r="1.4"
              fill="none"
              stroke="#e08a8a"
              strokeWidth="0.7"
            />
          ))}
        </svg>
      </ChartFrame>
      <div className="mt-2 flex justify-between font-mono text-[10px] text-muted">
        <span>{fmt(min)}</span>
        <span>Q1 {fmt(q1)}</span>
        <span>Med {fmt(median)}</span>
        <span>Q3 {fmt(q3)}</span>
        <span>{fmt(max)}</span>
      </div>
    </div>
  );
}

export function DataSummaryIcon() {
  return <Sigma className="h-4 w-4" />;
}
