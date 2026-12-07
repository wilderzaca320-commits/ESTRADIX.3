import { useEffect, useMemo, useState } from "react";
import { Link, useSearch } from "@tanstack/react-router";
import {
  Activity,
  ArrowLeft,
  BarChart3,
  Calculator as CalculatorIcon,
  Scale,
  Sigma,
  Target,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import DataSummaryModule from "./DataSummaryModule";
import BinomialModule from "./BinomialModule";
import NormalModule from "./NormalModule";
import OneMeanModule from "./OneMeanModule";
import TwoMeansModule from "./TwoMeansModule";
import RegressionModule from "./RegressionModule";
import BasicCalculatorModule from "./BasicCalculatorModule";

export type ModuleId =
  | "summary"
  | "binomial"
  | "normal"
  | "one-mean"
  | "two-means"
  | "regression"
  | "calculator";

const MODULES: Array<{ id: ModuleId; label: string; icon: LucideIcon }> = [
  { id: "calculator", label: "Calculadora", icon: CalculatorIcon },
  { id: "summary", label: "Resumen de datos", icon: Sigma },
  { id: "binomial", label: "Binomial", icon: BarChart3 },
  { id: "normal", label: "Normal", icon: Activity },
  { id: "one-mean", label: "Una media", icon: Target },
  { id: "two-means", label: "Diferencia de medias", icon: Scale },
  { id: "regression", label: "Regresión", icon: TrendingUp },
];

const SUBTITLES: Record<ModuleId, string> = {
  calculator: "Aritmética rápida con soporte completo de teclado.",
  summary: "Estadística descriptiva para un conjunto de datos.",
  binomial: "Probabilidades para X ~ Bin(n, p).",
  normal: "Probabilidades y cuantiles para X ~ N(μ, σ).",
  "one-mean": "Prueba t e intervalo de confianza para una media.",
  "two-means": "Compara las medias de dos grupos independientes.",
  regression: "Recta de mínimos cuadrados, correlación y predicciones.",
};

export default function CalculatorApp() {
  const search = useSearch({ strict: false }) as { module?: ModuleId };
  const initialModule: ModuleId =
    search.module && MODULES.some((m) => m.id === search.module)
      ? search.module
      : "calculator";
  const [active, setActive] = useState<ModuleId>(initialModule);

  useEffect(() => {
    if (search.module && MODULES.some((m) => m.id === search.module)) {
      setActive(search.module);
    }
  }, [search.module]);

  const content = useMemo(() => {
    switch (active) {
      case "calculator":
        return <BasicCalculatorModule />;
      case "summary":
        return <DataSummaryModule />;
      case "binomial":
        return <BinomialModule />;
      case "normal":
        return <NormalModule />;
      case "one-mean":
        return <OneMeanModule />;
      case "two-means":
        return <TwoMeansModule />;
      case "regression":
        return <RegressionModule />;
    }
  }, [active]);

  return (
    <div className="min-h-screen bg-bg text-text-primary font-body">
      {/* Top bar */}
      <header className="sticky top-0 z-40 border-b border-stroke bg-bg/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-4 px-4 py-3 md:px-8">
          <div className="flex items-center gap-3">
            <span className="relative flex h-8 w-8 items-center justify-center rounded-full">
              <span className="absolute inset-0 rounded-full accent-gradient" />
              <span className="relative flex h-[calc(100%-2px)] w-[calc(100%-2px)] items-center justify-center rounded-full bg-bg">
                <Sigma className="h-3.5 w-3.5 text-text-primary" />
              </span>
            </span>
            <div className="leading-tight">
              <h1 className="font-display text-lg italic">Calculadora Estadística</h1>
              <p className="text-[11px] text-muted">{SUBTITLES[active]}</p>
            </div>
          </div>
          <Link
            to="/"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-stroke bg-surface px-3 py-1.5 text-xs text-muted transition-colors hover:border-[#4e85bf]/50 hover:text-text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Volver al inicio</span>
            <span className="sm:hidden">Inicio</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-4 py-6 md:px-8 md:py-10">
        <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
          {/* Sidebar / mobile pills */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <nav className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0">
              {MODULES.map((m) => {
                const Icon = m.icon;
                const isActive = active === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setActive(m.id)}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "group flex items-center gap-3 whitespace-nowrap rounded-xl border px-4 py-2.5 text-sm transition-colors",
                      isActive
                        ? "border-[#4e85bf]/40 bg-gradient-to-r from-[#4e85bf]/15 to-transparent text-text-primary"
                        : "border-stroke bg-surface/40 text-muted hover:bg-surface hover:text-text-primary",
                    )}
                  >
                    <Icon
                      className={cn(
                        "h-4 w-4 shrink-0 transition-colors",
                        isActive ? "text-[#89aacc]" : "text-muted group-hover:text-[#89aacc]",
                      )}
                    />
                    {m.label}
                  </button>
                );
              })}
            </nav>

            <p className="mt-5 hidden rounded-xl border border-stroke bg-surface/40 p-4 text-[11px] leading-relaxed text-muted lg:block">
              Todos los cálculos se ejecutan localmente con aritmética de doble precisión — no se
              sube nada a la red. Tus datos se guardan en este navegador.
            </p>
          </aside>

          {/* Active module */}
          <div>{content}</div>
        </div>

        <footer className="mt-10 border-t border-stroke pt-6 pb-4 text-center text-xs text-muted">
          Integrado en esta plataforma · motor estadístico verificado frente a referencias estándar
        </footer>
      </main>
    </div>
  );
}
