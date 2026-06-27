import { useMemo, useState } from "react";
import type { Node, Edge } from "@xyflow/react";
import type { PathEdge, Rule } from "@/types/builder";
import { X, ChevronRight, RotateCcw, Sparkles, Play } from "lucide-react";

interface Props {
  nodes: Node[];
  edges: Edge[];
  onClose: () => void;
  onHighlight: (nodeId: string | null) => void;
}

interface Step {
  nodeId: string;
  label: string;
  type: string;
  outcome?: { score?: number; passed?: boolean; completion?: boolean };
  chosenEdge?: { id: string; label?: string };
}

function evalRule(rule: Rule, outcome: Step["outcome"]): boolean {
  if (!outcome) return false;
  switch (rule.metric) {
    case "completion": return outcome.completion === Boolean(rule.value);
    case "passed":     return outcome.passed === Boolean(rule.value);
    case "score": {
      const v = outcome.score ?? 0; const target = Number(rule.value ?? 0);
      switch (rule.operator) {
        case "eq": return v === target;
        case "ne": return v !== target;
        case "gt": return v > target;
        case "gte": return v >= target;
        case "lt": return v < target;
        case "lte": return v <= target;
        default: return false;
      }
    }
    case "score_range": {
      const v = outcome.score ?? 0; const r = rule.range; if (!r) return false;
      return v >= r.min && v <= r.max;
    }
    case "percentage_completion":
    case "time_spent_minutes": {
      const v = rule.metric === "percentage_completion" ? 100 : 30; // simulated learner default
      const t = Number(rule.value ?? 0);
      return rule.operator === "gte" ? v >= t : v === t;
    }
    default: return false;
  }
}

function pickEdge(out: Edge[], outcome: Step["outcome"]): Edge | undefined {
  const sorted = [...out].sort((a, b) => {
    const pa = (a.data as Partial<PathEdge>)?.priority ?? 999;
    const pb = (b.data as Partial<PathEdge>)?.priority ?? 999;
    return pa - pb;
  });
  for (const e of sorted) {
    const d = e.data as Partial<PathEdge>;
    const cond = d.conditions;
    if (!cond || cond.rules.length === 0) return e;
    const results = cond.rules.map((r) => evalRule(r, outcome));
    const ok = cond.operator === "OR" ? results.some(Boolean) : results.every(Boolean);
    if (ok) return e;
  }
  return sorted.find((e) => (e.data as Partial<PathEdge>)?.isDefault) ?? sorted[0];
}

export function PreviewMode({ nodes, edges, onClose, onHighlight }: Props) {
  const startNode = useMemo(
    () => nodes.find((n) => (n.data as { nodeType?: string }).nodeType === "start"),
    [nodes],
  );
  const [steps, setSteps] = useState<Step[]>(() =>
    startNode ? [{ nodeId: startNode.id, label: (startNode.data as { label: string }).label, type: "start", outcome: { completion: true } }] : [],
  );
  const [scoreInput, setScoreInput] = useState(75);

  const current = steps[steps.length - 1];
  const currentNode = current ? nodes.find((n) => n.id === current.nodeId) : undefined;
  const outgoing = current ? edges.filter((e) => e.source === current.nodeId) : [];

  const advance = (outcome: Step["outcome"]) => {
    if (!current) return;
    const chosen = pickEdge(outgoing, outcome);
    const updated: Step[] = [...steps.slice(0, -1), { ...current, outcome, chosenEdge: chosen ? { id: chosen.id, label: chosen.label as string | undefined } : undefined }];
    if (chosen) {
      const next = nodes.find((n) => n.id === chosen.target);
      if (next) {
        const d = next.data as { label: string; nodeType: string };
        updated.push({ nodeId: next.id, label: d.label, type: d.nodeType });
      }
    }
    setSteps(updated);
    onHighlight(updated[updated.length - 1]?.nodeId ?? null);
  };

  const reset = () => {
    if (!startNode) return;
    setSteps([{ nodeId: startNode.id, label: (startNode.data as { label: string }).label, type: "start", outcome: { completion: true } }]);
    onHighlight(startNode.id);
  };

  const isAssessment = currentNode && (currentNode.data as { nodeType?: string }).nodeType === "assessment";
  const isEnd = currentNode && (currentNode.data as { nodeType?: string }).nodeType === "end";
  const hasNext = outgoing.length > 0;

  return (
    <div className="absolute inset-0 z-30 bg-foreground/40 backdrop-blur-sm flex items-stretch justify-end animate-fade-in">
      <div className="w-[420px] bg-panel border-l shadow-elegant flex flex-col">
        <header className="px-5 py-4 border-b brand-gradient text-white">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4" />
              <h3 className="text-base font-semibold">Learner Simulator</h3>
            </div>
            <button onClick={onClose} className="p-1 rounded hover:bg-white/15"><X className="h-4 w-4" /></button>
          </div>
          <p className="text-xs opacity-90 mt-1">Walk the path as a learner. Conditions decide the route.</p>
        </header>

        <div className="flex-1 overflow-y-auto p-5 scroll-thin space-y-3">
          {steps.map((s, i) => (
            <div key={i} className="rounded-lg border bg-card p-3 shadow-sm animate-fade-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-wider font-bold text-brand">Step {i + 1}</span>
                  <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">{s.type}</span>
                </div>
              </div>
              <div className="text-sm font-semibold mt-1">{s.label}</div>
              {s.outcome && (
                <div className="text-xs text-muted-foreground mt-1">
                  {s.outcome.score !== undefined && <>score <b className="text-foreground">{s.outcome.score}</b> · </>}
                  {s.outcome.passed !== undefined && <>{s.outcome.passed ? "passed" : "failed"} · </>}
                  completed
                </div>
              )}
              {s.chosenEdge && (
                <div className="text-xs mt-1.5 inline-flex items-center gap-1 text-brand">
                  <ChevronRight className="h-3 w-3" /> via {s.chosenEdge.label || "default route"}
                </div>
              )}
            </div>
          ))}
          {steps.length === 0 && (
            <p className="text-sm text-muted-foreground">No Start node — add one to simulate.</p>
          )}
        </div>

        <footer className="border-t p-4 space-y-3 bg-secondary/40">
          {!current && null}
          {current && isEnd && (
            <div className="text-center">
              <p className="text-sm font-semibold text-emerald-700">🎉 Path complete</p>
            </div>
          )}
          {current && !isEnd && !hasNext && (
            <p className="text-xs text-amber-700">Dead end — no outgoing connection.</p>
          )}
          {current && !isEnd && hasNext && isAssessment && (
            <>
              <div>
                <label className="text-xs font-medium text-muted-foreground">Simulate score</label>
                <input
                  type="range" min={0} max={100} value={scoreInput}
                  onChange={(e) => setScoreInput(Number(e.target.value))}
                  className="w-full accent-brand mt-1"
                />
                <div className="flex justify-between text-[10px] text-muted-foreground"><span>0</span><span className="font-semibold text-foreground">{scoreInput}</span><span>100</span></div>
              </div>
              <button
                onClick={() => {
                  const cfg = (currentNode!.data as { config?: { assessment?: { passingScore: number } } }).config?.assessment;
                  const passed = scoreInput >= (cfg?.passingScore ?? 50);
                  advance({ score: scoreInput, passed, completion: true });
                }}
                className="w-full h-10 rounded-md brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95"
              >
                <Play className="h-4 w-4" /> Submit & Continue
              </button>
            </>
          )}
          {current && !isEnd && hasNext && !isAssessment && (
            <button
              onClick={() => advance({ completion: true })}
              className="w-full h-10 rounded-md brand-gradient text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95"
            >
              <ChevronRight className="h-4 w-4" /> Complete & Continue
            </button>
          )}
          <button
            onClick={reset}
            className="w-full h-9 rounded-md border text-sm font-medium inline-flex items-center justify-center gap-1.5 hover:bg-secondary"
          >
            <RotateCcw className="h-3.5 w-3.5" /> Restart
          </button>
        </footer>
      </div>
    </div>
  );
}
