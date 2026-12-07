import { z } from "zod";
import { createFileRoute } from "@tanstack/react-router";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import CalculatorApp from "@/components/calculator/CalculatorApp";

const calculatorSearchSchema = z.object({
  module: z
    .enum(["summary", "binomial", "normal", "one-mean", "two-means", "regression", "calculator"])
    .optional()
    .catch("calculator"),
});

export const Route = createFileRoute("/calculator")({
  validateSearch: (search: Record<string, unknown>) => calculatorSearchSchema.parse(search),
  component: CalculatorProtected,
});

function CalculatorProtected() {
  return (
    <ProtectedRoute roles={["student", "teacher", "admin"]}>
      <CalculatorApp />
    </ProtectedRoute>
  );
}
