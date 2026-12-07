import { useCallback, useEffect, useState } from "react";
import { Panel } from "./shared";
import { useStickyState } from "@/lib/calculator-shared";
import { cn } from "@/lib/utils";

type Op = "+" | "-" | "*" | "/";

function applyOp(a: number, b: number, op: Op): number {
  switch (op) {
    case "+":
      return a + b;
    case "-":
      return a - b;
    case "*":
      return a * b;
    case "/":
      return a / b;
  }
}

function formatResult(n: number): string {
  if (!isFinite(n) || Number.isNaN(n)) return "Error";
  if (n === 0) return "0";
  const abs = Math.abs(n);
  let out: string;
  if (abs >= 1e12 || abs < 1e-9) {
    out = n.toExponential(6).replace(/\.?0+e/, "e");
  } else {
    const rounded = Number(n.toPrecision(12));
    out = String(rounded);
    if (out.length > 14 && !out.includes("e")) out = Number(n.toPrecision(9)).toString();
  }
  return out;
}

interface HistoryEntry {
  expr: string;
  result: string;
}

export default function BasicCalculatorModule() {
  const [display, setDisplay] = useState("0");
  const [acc, setAcc] = useState<number | null>(null);
  const [op, setOp] = useState<Op | null>(null);
  const [waiting, setWaiting] = useState(true);
  const [error, setError] = useState(false);
  const [history, setHistory] = useStickyState<HistoryEntry[]>("estardix.calc.basic.history", []);

  const resetAll = useCallback(() => {
    setDisplay("0");
    setAcc(null);
    setOp(null);
    setWaiting(true);
    setError(false);
  }, []);

  const inputDigit = useCallback(
    (d: string) => {
      if (error) resetAll();
      if (waiting) {
        setDisplay(d);
        setWaiting(false);
        return;
      }
      setDisplay((cur) => (cur === "0" ? d : cur.length >= 15 ? cur : cur + d));
    },
    [error, waiting, resetAll],
  );

  const inputDot = useCallback(() => {
    if (error) resetAll();
    if (waiting) {
      setDisplay("0.");
      setWaiting(false);
      return;
    }
    setDisplay((cur) => (cur.includes(".") ? cur : cur + "."));
  }, [error, waiting, resetAll]);

  const chooseOp = useCallback(
    (nextOp: Op) => {
      if (error) return;
      const current = parseFloat(display);
      if (!Number.isNaN(current)) {
        if (acc !== null && op !== null && !waiting) {
          const result = applyOp(acc, current, op);
          if (!isFinite(result)) {
            setError(true);
            setDisplay("Error");
            setAcc(null);
            setOp(null);
            setWaiting(true);
            return;
          }
          setAcc(result);
          setDisplay(formatResult(result));
        } else if (acc === null) {
          setAcc(current);
        }
      }
      setOp(nextOp);
      setWaiting(true);
    },
    [display, acc, op, waiting, error],
  );

  const equals = useCallback(() => {
    if (error || op === null || acc === null) return;
    const current = parseFloat(display);
    if (Number.isNaN(current)) return;
    const result = applyOp(acc, current, op);
    const entry: HistoryEntry = {
      expr: `${formatResult(acc)} ${op === "*" ? "×" : op === "/" ? "÷" : op} ${formatResult(current)}`,
      result: formatResult(result),
    };
    setHistory((h) => [entry, ...h].slice(0, 10));
    setDisplay(formatResult(result));
    setError(!isFinite(result));
    setAcc(null);
    setOp(null);
    setWaiting(true);
  }, [display, acc, op, error, setHistory]);

  const percent = useCallback(() => {
    if (error) return;
    const cur = parseFloat(display);
    if (!Number.isNaN(cur)) setDisplay(formatResult(cur / 100));
  }, [display, error]);

  const toggleSign = useCallback(() => {
    if (error || display === "0") return;
    setDisplay((d) => (d.startsWith("-") ? d.slice(1) : `-${d}`));
  }, [display, error]);

  const backspace = useCallback(() => {
    if (error || waiting) return;
    setDisplay((d) =>
      d.length <= 1 || (d.length === 2 && d.startsWith("-")) ? "0" : d.slice(0, -1),
    );
  }, [error, waiting]);

  /* --------------------------- keyboard ---------------------------- */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      const { key } = e;
      if (/^[0-9]$/.test(key)) inputDigit(key);
      else if (key === "." || key === ",") inputDot();
      else if (key === "+" || key === "-" || key === "*" || key === "/") chooseOp(key);
      else if (key === "Enter" || key === "=") {
        e.preventDefault();
        equals();
      } else if (key === "Backspace") backspace();
      else if (key === "Escape") resetAll();
      else if (key === "%") percent();
      else return;
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inputDigit, inputDot, chooseOp, equals, backspace, resetAll, percent]);

  const keys: Array<{ label: string; action: () => void; kind: "num" | "fn" | "op" | "eq" }> = [
    { label: "AC", action: resetAll, kind: "fn" },
    { label: "±", action: toggleSign, kind: "fn" },
    { label: "%", action: percent, kind: "fn" },
    { label: "÷", action: () => chooseOp("/"), kind: "op" },
    { label: "7", action: () => inputDigit("7"), kind: "num" },
    { label: "8", action: () => inputDigit("8"), kind: "num" },
    { label: "9", action: () => inputDigit("9"), kind: "num" },
    { label: "×", action: () => chooseOp("*"), kind: "op" },
    { label: "4", action: () => inputDigit("4"), kind: "num" },
    { label: "5", action: () => inputDigit("5"), kind: "num" },
    { label: "6", action: () => inputDigit("6"), kind: "num" },
    { label: "−", action: () => chooseOp("-"), kind: "op" },
    { label: "1", action: () => inputDigit("1"), kind: "num" },
    { label: "2", action: () => inputDigit("2"), kind: "num" },
    { label: "3", action: () => inputDigit("3"), kind: "num" },
    { label: "+", action: () => chooseOp("+"), kind: "op" },
    { label: "⌫", action: backspace, kind: "num" },
    { label: "0", action: () => inputDigit("0"), kind: "num" },
    { label: ".", action: inputDot, kind: "num" },
    { label: "=", action: equals, kind: "eq" },
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(320px,420px)_1fr]">
      <Panel title="Calculator" subtitle="Keyboard supported: digits, + − × ÷, Enter, Esc.">
        <div
          className={cn(
            "mb-4 rounded-xl border px-4 py-5 text-right font-mono",
            error ? "border-red-500/50 text-red-400" : "border-stroke bg-bg text-text-primary",
          )}
        >
          <div className="truncate text-3xl tabular-nums">{display}</div>
          {op !== null && acc !== null && !error && (
            <div className="mt-1 text-xs text-muted">
              {formatResult(acc)} {op === "*" ? "×" : op === "/" ? "÷" : op} …
            </div>
          )}
        </div>
        <div className="grid grid-cols-4 gap-2">
          {keys.map((k) => (
            <button
              key={k.label}
              type="button"
              onClick={k.action}
              className={cn(
                "select-none rounded-xl border py-3.5 font-mono text-lg transition-colors",
                k.kind === "num" &&
                  "border-stroke bg-surface text-text-primary hover:bg-stroke/60 active:bg-stroke",
                k.kind === "fn" &&
                  "border-stroke bg-surface/60 text-muted hover:text-text-primary hover:bg-stroke/40",
                k.kind === "op" &&
                  "border-[#4e85bf]/30 bg-[#4e85bf]/10 text-[#89aacc] hover:bg-[#4e85bf]/20",
                k.kind === "eq" &&
                  "accent-gradient border-transparent font-semibold text-[#0a0a0a] hover:brightness-110",
              )}
            >
              {k.label}
            </button>
          ))}
        </div>
      </Panel>

      <Panel
        title="History"
        subtitle="Last 10 calculations."
        right={
          history.length > 0 ? (
            <button
              type="button"
              onClick={() => setHistory([])}
              className="rounded-full border border-stroke bg-surface px-3 py-1.5 text-xs text-muted transition-colors hover:border-red-500/40 hover:text-red-400"
            >
              Clear
            </button>
          ) : undefined
        }
      >
        {history.length === 0 ? (
          <p className="text-sm text-muted">Calculations will appear here.</p>
        ) : (
          <ul className="space-y-2">
            {history.map((h, i) => (
              <li
                key={`${i}-${h.expr}`}
                className="flex items-baseline justify-between gap-4 rounded-xl border border-stroke bg-bg px-4 py-2.5"
              >
                <span className="font-mono text-xs text-muted">
                  {h.expr.replace(/\*/g, "×").replace(/\//g, "÷")}
                </span>
                <span className="font-mono text-sm font-semibold text-text-primary">
                  = {h.result}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
