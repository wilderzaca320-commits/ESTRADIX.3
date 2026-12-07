import { useMemo } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { fmt, normalCdf, normalInv, normalPdf } from "@/lib/statistics";
import {
  ChartFrame,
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

type Mode = "less" | "greater" | "between";
type View = "probability" | "inverse";
type Tail = "left" | "right" | "central";

const EXAMPLE = { mu: "100", sigma: "15", x: "90", a: "85", b: "115", p: "0.95" };

export default function NormalModule() {
  const [muRaw, setMuRaw] = useStickyState("estardix.calc.norm.mu", EXAMPLE.mu);
  const [sigmaRaw, setSigmaRaw] = useStickyState("estardix.calc.norm.sigma", EXAMPLE.sigma);
  const [view, setView] = useStickyState<View>("estardix.calc.norm.view", "probability");
  const [mode, setMode] = useStickyState<Mode>("estardix.calc.norm.mode", "between");
  const [xRaw, setXRaw] = useStickyState("estardix.calc.norm.x", EXAMPLE.x);
  const [aRaw, setARaw] = useStickyState("estardix.calc.norm.a", EXAMPLE.a);
  const [bRaw, setBRaw] = useStickyState("estardix.calc.norm.b", EXAMPLE.b);
  const [pRaw, setPRaw] = useStickyState("estardix.calc.norm.p", EXAMPLE.p);
  const [tail, setTail] = useStickyState<Tail>("estardix.calc.norm.tail", "left");

  const params = useMemo(() => {
    const mu = Number(muRaw);
    const sigma = Number(sigmaRaw);
    if (!isFinite(mu)) return { error: "μ debe ser un número." } as const;
    if (!(sigma > 0)) return { error: "σ debe ser un número positivo." } as const;
    return { error: null, mu, sigma } as const;
  }, [muRaw, sigmaRaw]);

  /* --------------------------- probability -------------------------- */
  const prob = useMemo(() => {
    if (params.error) return null;
    const { mu, sigma } = params;
    if (mode === "between") {
      const a = Number(aRaw);
      const b = Number(bRaw);
      if (!isFinite(a) || !isFinite(b)) return null;
      const zA = (a - mu) / sigma;
      const zB = (b - mu) / sigma;
      return {
        kind: mode as Mode,
        p: normalCdf(zB) - normalCdf(zA),
        z1: zA,
        z2: zB,
        v1: a,
        v2: b,
      };
    }
    const x = Number(xRaw);
    if (!isFinite(x)) return null;
    const z = (x - mu) / sigma;
    return {
      kind: mode as Mode,
      p: mode === "less" ? normalCdf(z) : 1 - normalCdf(z),
      z1: z,
      z2: z,
      v1: x,
      v2: x,
    };
  }, [params, mode, xRaw, aRaw, bRaw]);

  /* ----------------------------- inverse ---------------------------- */
  const inv = useMemo(() => {
    if (params.error) return null;
    const { mu, sigma } = params;
    const p = Number(pRaw);
    if (!isFinite(p) || p <= 0 || p >= 1) return { badP: true } as const;
    if (tail === "left") {
      const z = normalInv(p);
      return {
        badP: false,
        tail,
        p,
        z1: z,
        z2: z,
        x1: mu + sigma * z,
        x2: mu + sigma * z,
      } as const;
    }
    if (tail === "right") {
      const z = normalInv(1 - p);
      return {
        badP: false,
        tail,
        p,
        z1: z,
        z2: z,
        x1: mu + sigma * z,
        x2: mu + sigma * z,
      } as const;
    }
    const alpha = (1 - p) / 2;
    const zLo = normalInv(alpha);
    const zHi = -zLo;
    return {
      badP: false,
      tail,
      p,
      z1: zLo,
      z2: zHi,
      x1: mu + sigma * zLo,
      x2: mu + sigma * zHi,
    } as const;
  }, [params, pRaw, tail]);

  /* ------------------------------ chart ----------------------------- */
  const curve = useMemo(() => {
    if (params.error) return [];
    const { mu, sigma } = params;
    let lo = mu - 4 * sigma;
    let hi = mu + 4 * sigma;

    // Make sure the interesting region fits in view
    const bounds: number[] = [];
    if (view === "probability") {
      if (prob) bounds.push(prob.v1, prob.v2 === prob.v1 ? prob.v1 : prob.v2);
    } else if (inv && !inv.badP) {
      bounds.push(inv.x1, inv.x2);
    }
    for (const b of bounds) {
      lo = Math.min(lo, b - 0.5 * sigma);
      hi = Math.max(hi, b + 0.5 * sigma);
    }

    const steps = 220;
    const stepSize = (hi - lo) / steps;
    const inRegion = (v: number): boolean => {
      if (view === "probability") {
        if (!prob) return false;
        if (prob.kind === "less") return v <= prob.v1;
        if (prob.kind === "greater") return v >= prob.v1;
        return v >= prob.v1 && v <= prob.v2;
      }
      if (!inv || inv.badP) return false;
      if (inv.tail === "left") return v <= inv.x1;
      if (inv.tail === "right") return v >= inv.x1;
      return v >= inv.x1 && v <= inv.x2;
    };

    const rows: Array<{ v: number; pdf: number; region: number | null }> = [];
    for (let i = 0; i <= steps; i++) {
      const v = lo + i * stepSize;
      rows.push({
        v,
        pdf: normalPdf((v - mu) / sigma) / sigma,
        region: inRegion(v) ? ((normalPdf((v - mu) / sigma) / sigma) as number) : null,
      });
    }
    return rows;
  }, [params, prob, inv, view]);

  return (
    <div className="space-y-5">
      <Panel
        title="Distribución Normal"
        subtitle="X ~ N(μ, σ). Calcula probabilidades o halla valores de corte."
        right={
          <ExampleButton
            onClick={() => {
              setMuRaw(EXAMPLE.mu);
              setSigmaRaw(EXAMPLE.sigma);
              setView("probability");
              setMode("between");
              setXRaw(EXAMPLE.x);
              setARaw(EXAMPLE.a);
              setBRaw(EXAMPLE.b);
            }}
          />
        }
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Media (μ)" type="number" value={muRaw} onChange={setMuRaw} />
          <Field
            label="Desv. estándar (σ)"
            type="number"
            value={sigmaRaw}
            onChange={setSigmaRaw}
            hint="> 0"
          />
          <div className="flex items-end">
            <Segmented
              options={[
                { value: "probability", label: "Hallar probabilidad" },
                { value: "inverse", label: "Hallar valor" },
              ]}
              value={view}
              onChange={setView}
            />
          </div>
        </div>
        {params.error && (
          <div className="mt-4">
            <InlineError message={params.error} />
          </div>
        )}
      </Panel>

      {!params.error && view === "probability" && (
        <>
          <Panel title="Probabilidad">
            <div className="mb-4">
              <Segmented
                options={[
                  { value: "less", label: "P(X < x)" },
                  { value: "greater", label: "P(X > x)" },
                  { value: "between", label: "P(a < X < b)" },
                ]}
                value={mode}
                onChange={setMode}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              {mode === "between" ? (
                <>
                  <Field label="Límite inferior (a)" type="number" value={aRaw} onChange={setARaw} />
                  <Field label="Límite superior (b)" type="number" value={bRaw} onChange={setBRaw} />
                </>
              ) : (
                <Field label="Valor (x)" type="number" value={xRaw} onChange={setXRaw} />
              )}
            </div>

            {prob ? (
              <div className="mt-5">
                <ResultGrid cols={mode === "between" ? 4 : 3}>
                  <ResultItem
                    label={
                      mode === "between"
                        ? `P(${fmt(prob.v1)} < X < ${fmt(prob.v2)})`
                        : mode === "less"
                          ? `P(X < ${fmt(prob.v1)})`
                          : `P(X > ${fmt(prob.v1)})`
                    }
                    value={fmt(prob.p, 6)}
                    highlight
                  />
                  <ResultItem
                    label={mode === "between" ? "z inferior / superior" : "z-score"}
                    value={mode === "between" ? `${fmt(prob.z1)} · ${fmt(prob.z2)}` : fmt(prob.z1)}
                  />
                  <ResultItem
                    label="Complemento"
                    value={fmt(1 - prob.p, 6)}
                    note={
                      mode === "greater"
                        ? "P(X ≤ x)"
                        : mode === "less"
                          ? "P(X ≥ x)"
                          : "fuera del intervalo"
                    }
                  />
                  {mode === "between" && (
                    <ResultItem
                      label="Percentil de a"
                      value={`${fmt(normalCdf(prob.z1) * 100, 2)}%`}
                    />
                  )}
                </ResultGrid>
                {mode !== "between" && (
                  <Note>
                    z = (x − μ) ⁄ σ = ({fmt(prob.v1)} − {fmt(params.mu)}) ⁄ {fmt(params.sigma)}.
                    Probabilidad leída de la curva normal estándar Φ(z).
                  </Note>
                )}
              </div>
            ) : (
              <div className="mt-4">
                <InlineError message="Ingresa valores límite numéricos." />
              </div>
            )}
          </Panel>
        </>
      )}

      {!params.error && view === "inverse" && (
        <Panel title="Inversa — hallar el valor de corte">
          <div className="mb-4">
            <Segmented
              options={[
                { value: "left", label: "Cola izquierda P(X < x) = p" },
                { value: "right", label: "Cola derecha P(X > x) = p" },
                { value: "central", label: "Área central = p" },
              ]}
              value={tail}
              onChange={setTail}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field
              label="Área / probabilidad (p)"
              type="number"
              value={pRaw}
              onChange={setPRaw}
              hint="0 < p < 1"
            />
          </div>
          {inv && !inv.badP ? (
            <div className="mt-5">
              <ResultGrid cols={3}>
                {tail === "central" ? (
                  <ResultItem
                    label={`Intervalo central del ${fmt(inv.p * 100, 2)}%`}
                    value={`${fmt(inv.x1)} … ${fmt(inv.x2)}`}
                    highlight
                  />
                ) : (
                  <ResultItem label="Valor de corte x" value={fmt(inv.x1)} highlight />
                )}
                <ResultItem
                  label="z de corte"
                  value={tail === "central" ? `± ${fmt(Math.abs(inv.z2))}` : fmt(inv.z1)}
                />
                <ResultItem
                  label="En términos de μ, σ"
                  value={`${fmt(params.mu)} ± ${fmt(params.sigma)}·z`}
                  note="forma estandarizada"
                />
              </ResultGrid>
            </div>
          ) : (
            <div className="mt-4">
              <InlineError message="p debe estar estrictamente entre 0 y 1." />
            </div>
          )}
        </Panel>
      )}

      {!params.error && (
        <Panel title="Curva de densidad" subtitle="Área sombreada = probabilidad seleccionada.">
          <ChartFrame height="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={curve} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke={CHART_COLORS.grid} vertical={false} />
                <XAxis
                  dataKey="v"
                  type="number"
                  domain={["dataMin", "dataMax"]}
                  tick={CHART_COLORS.tick}
                  tickLine={false}
                  axisLine={{ stroke: CHART_COLORS.axis }}
                  tickFormatter={(v: number) => fmt(v, 1)}
                  tickCount={7}
                />
                <YAxis tick={CHART_COLORS.tick} tickLine={false} axisLine={false} hide />
                <Tooltip
                  contentStyle={CHART_COLORS.tooltipStyle}
                  formatter={(value: number | string, name: string) =>
                    name === "pdf"
                      ? [Number(value).toExponential(3), "f(x)"]
                      : [Number(value).toExponential(3), "seleccionado"]
                  }
                  labelFormatter={(label) => `x = ${Number(label).toFixed(2)}`}
                />
                <Line
                  type="monotone"
                  dataKey="pdf"
                  stroke={CHART_COLORS.curve}
                  strokeWidth={2}
                  dot={false}
                />
                <Area
                  type="monotone"
                  dataKey="region"
                  stroke={CHART_COLORS.accentLight}
                  strokeWidth={1}
                  fill={CHART_COLORS.fill}
                  connectNulls={false}
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </ChartFrame>
        </Panel>
      )}
    </div>
  );
}
