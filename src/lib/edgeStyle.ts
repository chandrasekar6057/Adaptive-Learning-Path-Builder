import type { Edge } from "@xyflow/react";
import type { PathEdge } from "@/types/builder";

export type EdgeOutcome = "pass" | "fail" | "default";

export function getEdgeOutcome(data?: Partial<PathEdge>): EdgeOutcome {
  if (!data) return "default";
  if (data.isDefault) return "default";
  const rules = data.conditions?.rules ?? [];
  if (rules.length === 0) return "default";
  const r = rules[0];
  if (r.metric === "passed") return r.value ? "pass" : "fail";
  if (r.metric === "completion") return r.value ? "pass" : "default";
  if (r.metric === "score" || r.metric === "percentage_completion" || r.metric === "time_spent_minutes") {
    if (r.operator === "gte" || r.operator === "gt" || r.operator === "eq") return "pass";
    if (r.operator === "lte" || r.operator === "lt" || r.operator === "ne") return "fail";
  }
  if (r.metric === "score_range") return "pass";
  return "default";
}

const COLORS: Record<EdgeOutcome, { stroke: string; bg: string; text: string }> = {
  pass:    { stroke: "oklch(0.62 0.18 155)", bg: "oklch(0.95 0.06 155)", text: "oklch(0.32 0.13 155)" },
  fail:    { stroke: "oklch(0.6 0.22 25)",   bg: "oklch(0.95 0.05 25)",  text: "oklch(0.4 0.18 25)" },
  default: { stroke: "oklch(0.58 0.22 285)", bg: "oklch(0.96 0.04 285)", text: "oklch(0.35 0.14 285)" },
};

export function decorateEdge(e: Edge): Edge {
  const outcome = getEdgeOutcome(e.data as Partial<PathEdge>);
  const c = COLORS[outcome];
  return {
    ...e,
    style: { ...(e.style ?? {}), stroke: c.stroke, strokeWidth: 2 },
    markerEnd: { type: "arrowclosed" as never, color: c.stroke },
    labelStyle: { fill: c.text, fontWeight: 600, fontSize: 11 },
    labelBgStyle: { fill: c.bg, stroke: c.stroke, strokeWidth: 1 },
    labelBgPadding: [8, 4] as [number, number],
    labelBgBorderRadius: 999,
    className: `edge-${outcome}`,
  };
}

export const OUTCOME_LABEL: Record<EdgeOutcome, string> = {
  pass: "Pass", fail: "Fail", default: "Default",
};
