import type { Node, Edge } from "@xyflow/react";
import type { PathNode, PathEdge, Rule, RuleMetric, RuleOperator } from "@/types/builder";
import { Plus, X, Trash2 } from "lucide-react";

interface Props {
  selectedNode: Node | null;
  selectedEdge: Edge | null;
  nodes: Node[];
  onUpdateNode: (id: string, patch: Partial<PathNode>) => void;
  onUpdateEdge: (id: string, patch: Partial<PathEdge>) => void;
  onDelete: () => void;
}

export function RightPanel({
  selectedNode,
  selectedEdge,
  nodes,
  onUpdateNode,
  onUpdateEdge,
  onDelete,
}: Props) {
  const hasSelection = selectedNode || selectedEdge;
  return (
    <aside className="w-80 shrink-0 border-l bg-panel flex flex-col">
      <div className="px-5 pt-5 pb-3 flex items-center justify-between border-b">
        <h2 className="text-base font-semibold">Properties</h2>
        {hasSelection && (
          <button
            onClick={onDelete}
            className="text-destructive hover:bg-destructive/10 rounded p-1.5 transition"
            aria-label="Delete selected"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-5">
        {!hasSelection && (
          <p className="text-sm text-muted-foreground">
            Select a node or connection to edit its properties.
          </p>
        )}
        {selectedNode && (
          <NodeProperties
            node={selectedNode}
            onUpdate={(patch) => onUpdateNode(selectedNode.id, patch)}
          />
        )}
        {selectedEdge && (
          <EdgeProperties
            edge={selectedEdge}
            nodes={nodes}
            onUpdate={(patch) => onUpdateEdge(selectedEdge.id, patch)}
          />
        )}
      </div>
    </aside>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-xs font-medium text-foreground/80">{label}</label>
      {children}
    </div>
  );
}

const inputCls =
  "w-full h-9 rounded-md border bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring/40 transition";

function NodeProperties({
  node,
  onUpdate,
}: {
  node: Node;
  onUpdate: (patch: Partial<PathNode>) => void;
}) {
  const data = node.data as { label: string; nodeType: string; subtitle?: string };
  const config = (node.data as { config?: PathNode["config"] }).config ?? {};
  return (
    <div className="space-y-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">
        {data.nodeType}
      </p>

      <Field label="Label">
        <input
          className={inputCls}
          value={data.label}
          onChange={(e) => onUpdate({ label: e.target.value })}
        />
      </Field>

      <Field label="Description">
        <textarea
          className={`${inputCls} h-20 py-2 resize-none`}
          placeholder="Enter description"
          onChange={(e) => onUpdate({ description: e.target.value })}
        />
      </Field>

      <div className="pt-2 border-t">
        <h3 className="text-sm font-semibold mb-3">Section Details</h3>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Duration (min)">
            <input
              type="number"
              className={inputCls}
              value={config.approximateDurationMinutes ?? 0}
              onChange={(e) =>
                onUpdate({
                  config: {
                    ...config,
                    approximateDurationMinutes: Number(e.target.value),
                  },
                })
              }
            />
          </Field>
          {data.nodeType === "assessment" && (
            <>
              <Field label="Max score">
                <input
                  type="number"
                  className={inputCls}
                  value={config.assessment?.maxScore ?? 100}
                  onChange={(e) =>
                    onUpdate({
                      config: {
                        ...config,
                        assessment: {
                          maxScore: Number(e.target.value),
                          passingScore: config.assessment?.passingScore ?? 50,
                        },
                      },
                    })
                  }
                />
              </Field>
              <Field label="Passing score">
                <input
                  type="number"
                  className={inputCls}
                  value={config.assessment?.passingScore ?? 50}
                  onChange={(e) =>
                    onUpdate({
                      config: {
                        ...config,
                        assessment: {
                          maxScore: config.assessment?.maxScore ?? 100,
                          passingScore: Number(e.target.value),
                        },
                      },
                    })
                  }
                />
              </Field>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const METRIC_OPTIONS: Record<"assessment" | "unit", { value: RuleMetric; label: string }[]> = {
  assessment: [
    { value: "completion", label: "Completion" },
    { value: "passed", label: "Passed" },
    { value: "score", label: "Score" },
    { value: "score_range", label: "Score range" },
  ],
  unit: [
    { value: "completion", label: "Completion" },
    { value: "time_spent_minutes", label: "Time spent (min)" },
    { value: "percentage_completion", label: "Percentage completion" },
  ],
};

const OP_OPTIONS: { value: RuleOperator; label: string }[] = [
  { value: "eq", label: "Equals" },
  { value: "ne", label: "Not equals" },
  { value: "gt", label: "Greater than" },
  { value: "gte", label: "Greater or equal" },
  { value: "lt", label: "Less than" },
  { value: "lte", label: "Less or equal" },
  { value: "between", label: "Between" },
];

function EdgeProperties({
  edge,
  nodes,
  onUpdate,
}: {
  edge: Edge;
  nodes: Node[];
  onUpdate: (patch: Partial<PathEdge>) => void;
}) {
  const data = edge.data as Partial<PathEdge> & { conditions?: PathEdge["conditions"] };
  const conditions = data.conditions ?? { operator: "AND", rules: [] };
  const sourceNode = nodes.find((n) => n.id === edge.source);

  const update = (rules: Rule[]) =>
    onUpdate({ conditions: { ...conditions, rules } });

  const addRule = () => {
    const srcType =
      (sourceNode?.data as { nodeType?: string })?.nodeType === "assessment"
        ? "assessment"
        : "unit";
    const newRule: Rule = {
      id: `rule-${Date.now()}`,
      sourceType: srcType as "assessment" | "unit",
      sourceNodeId: edge.source,
      metric: "completion",
      operator: "eq",
      value: true,
    };
    update([...conditions.rules, newRule]);
  };

  const updateRule = (id: string, patch: Partial<Rule>) =>
    update(conditions.rules.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  const removeRule = (id: string) =>
    update(conditions.rules.filter((r) => r.id !== id));

  return (
    <div className="space-y-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">Connection</p>

      <Field label="Label">
        <input
          className={inputCls}
          value={data.label ?? ""}
          placeholder="e.g. Score below passing"
          onChange={(e) => onUpdate({ label: e.target.value })}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Priority">
          <input
            type="number"
            min={1}
            className={inputCls}
            value={data.priority ?? 1}
            onChange={(e) => onUpdate({ priority: Number(e.target.value) })}
          />
        </Field>
        <Field label="Default route">
          <select
            className={inputCls}
            value={data.isDefault ? "yes" : "no"}
            onChange={(e) => onUpdate({ isDefault: e.target.value === "yes" })}
          >
            <option value="no">No</option>
            <option value="yes">Yes</option>
          </select>
        </Field>
      </div>

      <div className="pt-3 border-t">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold">Assignment Conditions</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Define when this route is taken
            </p>
          </div>
          <button
            onClick={addRule}
            className="inline-flex items-center gap-1 text-xs font-medium text-node-assessment-foreground hover:bg-node-assessment rounded px-2 py-1"
          >
            <Plus className="h-3 w-3" /> Add
          </button>
        </div>

        {conditions.rules.length > 1 && (
          <div className="mt-3">
            <Field label="Combine with">
              <select
                className={inputCls}
                value={conditions.operator}
                onChange={(e) =>
                  onUpdate({
                    conditions: {
                      ...conditions,
                      operator: e.target.value as "AND" | "OR",
                    },
                  })
                }
              >
                <option value="AND">All must match (AND)</option>
                <option value="OR">Any must match (OR)</option>
              </select>
            </Field>
          </div>
        )}

        <div className="mt-3 space-y-3">
          {conditions.rules.map((rule, idx) => (
            <RuleEditor
              key={rule.id}
              index={idx}
              rule={rule}
              onChange={(patch) => updateRule(rule.id, patch)}
              onRemove={() => removeRule(rule.id)}
            />
          ))}
          {conditions.rules.length === 0 && (
            <p className="text-xs text-muted-foreground italic">
              No conditions — this route is always available.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function RuleEditor({
  rule,
  index,
  onChange,
  onRemove,
}: {
  rule: Rule;
  index: number;
  onChange: (patch: Partial<Rule>) => void;
  onRemove: () => void;
}) {
  const metrics = METRIC_OPTIONS[rule.sourceType];
  const isBool = rule.metric === "completion" || rule.metric === "passed";
  const isRange = rule.operator === "between" || rule.metric === "score_range";

  return (
    <div className="rounded-md border bg-card p-3 space-y-2.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold">Condition {index + 1}</span>
        <button
          onClick={onRemove}
          className="text-muted-foreground hover:text-destructive"
          aria-label="Remove condition"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      <Field label="Metric">
        <select
          className={inputCls}
          value={rule.metric}
          onChange={(e) => {
            const metric = e.target.value as RuleMetric;
            const patch: Partial<Rule> = { metric };
            if (metric === "completion" || metric === "passed") {
              patch.value = true;
              patch.operator = "eq";
            } else if (metric === "score_range") {
              patch.operator = "between";
              patch.range = { min: 0, max: 49, minInclusive: true, maxInclusive: true };
            } else {
              patch.value = 0;
              patch.operator = "gte";
            }
            onChange(patch);
          }}
        >
          {metrics.map((m) => (
            <option key={m.value} value={m.value}>
              {m.label}
            </option>
          ))}
        </select>
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="Operator">
          <select
            className={inputCls}
            value={rule.operator}
            disabled={isBool}
            onChange={(e) => onChange({ operator: e.target.value as RuleOperator })}
          >
            {OP_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>

        {isBool ? (
          <Field label="Value">
            <select
              className={inputCls}
              value={rule.value ? "true" : "false"}
              onChange={(e) => onChange({ value: e.target.value === "true" })}
            >
              <option value="true">True</option>
              <option value="false">False</option>
            </select>
          </Field>
        ) : isRange ? (
          <Field label="Range (min / max)">
            <div className="flex gap-1.5">
              <input
                type="number"
                className={inputCls}
                value={rule.range?.min ?? 0}
                onChange={(e) =>
                  onChange({
                    range: {
                      min: Number(e.target.value),
                      max: rule.range?.max ?? 0,
                      minInclusive: true,
                      maxInclusive: true,
                    },
                  })
                }
              />
              <input
                type="number"
                className={inputCls}
                value={rule.range?.max ?? 0}
                onChange={(e) =>
                  onChange({
                    range: {
                      min: rule.range?.min ?? 0,
                      max: Number(e.target.value),
                      minInclusive: true,
                      maxInclusive: true,
                    },
                  })
                }
              />
            </div>
          </Field>
        ) : (
          <Field label="Value">
            <input
              type="number"
              className={inputCls}
              value={Number(rule.value ?? 0)}
              onChange={(e) => onChange({ value: Number(e.target.value) })}
            />
          </Field>
        )}
      </div>
    </div>
  );
}
