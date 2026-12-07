import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/*  Shared building blocks for the statistics calculator               */
/* ------------------------------------------------------------------ */

/* ------------------------------ Layout ----------------------------- */

export function Panel({
  title,
  subtitle,
  right,
  children,
  className,
}: {
  title?: string;
  subtitle?: string;
  right?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-stroke bg-surface/40 backdrop-blur-sm p-5 md:p-6",
        className,
      )}
    >
      {(title || right) && (
        <header className="mb-4 flex items-start justify-between gap-4">
          <div>
            {title && <h3 className="text-sm font-semibold tracking-wide">{title}</h3>}
            {subtitle && <p className="mt-1 text-xs text-muted">{subtitle}</p>}
          </div>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="mt-4 text-xs leading-relaxed text-muted">{children}</p>;
}

/* ------------------------------ Inputs ----------------------------- */

const inputClass =
  "w-full rounded-xl border border-stroke bg-bg px-3 py-2 text-sm text-text-primary placeholder:text-muted/40 outline-none transition-colors focus:border-[#4e85bf]/70";

export function Field({
  label,
  value,
  onChange,
  placeholder,
  hint,
  error,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  hint?: string;
  error?: string | null;
  type?: "text" | "number";
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
        {label}
      </span>
      <input
        type={type}
        inputMode={type === "number" ? "decimal" : undefined}
        className={cn(inputClass, error && "border-red-500/60 focus:border-red-500")}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {error ? (
        <span className="mt-1 block text-[11px] text-red-400">⚠ {error}</span>
      ) : hint ? (
        <span className="mt-1 block text-[11px] text-muted">{hint}</span>
      ) : null}
    </label>
  );
}

export function DataArea({
  label,
  value,
  onChange,
  placeholder,
  rows = 5,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  rows?: number;
  error?: string | null;
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[11px] font-medium uppercase tracking-[0.14em] text-muted">
        {label}
      </span>
      <textarea
        rows={rows}
        spellCheck={false}
        className={cn(
          inputClass,
          "resize-y font-mono leading-relaxed",
          error && "border-red-500/60 focus:border-red-500",
        )}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && <span className="mt-1 block text-[11px] text-red-400">⚠ {error}</span>}
    </label>
  );
}

export type SegmentOption<T extends string> = { value: T; label: string };

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: SegmentOption<T>[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex max-w-full flex-wrap items-center gap-1 rounded-full border border-stroke bg-surface p-1",
        className,
      )}
    >
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={cn(
            "rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors",
            value === opt.value
              ? "bg-stroke/80 text-text-primary"
              : "text-muted hover:text-text-primary hover:bg-stroke/40",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

/* ------------------------------ Results ---------------------------- */

export function ResultItem({
  label,
  value,
  note,
  highlight,
}: {
  label: string;
  value: ReactNode;
  note?: string;
  highlight?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-stroke bg-bg p-4",
        highlight && "border-[#4e85bf]/40 bg-gradient-to-br from-[#4e85bf]/10 to-transparent",
      )}
    >
      <div className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted">{label}</div>
      <div
        className="mt-1.5 truncate text-lg font-semibold text-text-primary"
        title={typeof value === "string" ? value : undefined}
      >
        {value}
      </div>
      {note && <div className="mt-0.5 text-[11px] text-muted">{note}</div>}
    </div>
  );
}

export function ResultGrid({ children, cols = 3 }: { children: ReactNode; cols?: 2 | 3 | 4 }) {
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3",
        cols === 2 && "sm:grid-cols-2",
        cols === 3 && "sm:grid-cols-2 lg:grid-cols-3",
        cols === 4 && "sm:grid-cols-2 lg:grid-cols-4",
      )}
    >
      {children}
    </div>
  );
}

export function InlineError({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
      ⚠ {message}
    </div>
  );
}

/* ------------------------------ Charts ----------------------------- */

/** Renders chart content only after client mount (SSR-safe recharts). */
export function ChartFrame({
  height = "h-64 md:h-72",
  children,
}: {
  height?: string;
  children: ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return (
    <div className={cn("w-full", height)}>
      {mounted ? (
        children
      ) : (
        <div className="flex h-full items-center justify-center rounded-xl border border-stroke bg-bg text-xs text-muted">
          Cargando gráfico…
        </div>
      )}
    </div>
  );
}

export function ExampleButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-full border border-stroke bg-surface px-3 py-1.5 text-xs text-muted transition-colors hover:border-[#4e85bf]/50 hover:text-text-primary"
    >
      Cargar ejemplo
    </button>
  );
}
