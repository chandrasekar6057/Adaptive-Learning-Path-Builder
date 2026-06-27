import type { Node, Edge } from "@xyflow/react";

export interface ValidationIssue {
  severity: "error" | "warning";
  message: string;
  nodeId?: string;
  edgeId?: string;
}

export function validatePath(nodes: Node[], edges: Edge[]): ValidationIssue[] {
  const issues: ValidationIssue[] = [];
  if (nodes.length === 0) return issues;

  const starts = nodes.filter((n) => (n.data as { nodeType?: string }).nodeType === "start");
  const ends = nodes.filter((n) => (n.data as { nodeType?: string }).nodeType === "end");

  if (starts.length === 0) issues.push({ severity: "error", message: "No Start node defined." });
  if (starts.length > 1) issues.push({ severity: "warning", message: "Multiple Start nodes found." });
  if (ends.length === 0) issues.push({ severity: "warning", message: "No End node — learners have no terminal step." });

  const incoming = new Map<string, number>();
  const outgoing = new Map<string, number>();
  nodes.forEach((n) => { incoming.set(n.id, 0); outgoing.set(n.id, 0); });
  edges.forEach((e) => {
    incoming.set(e.target, (incoming.get(e.target) ?? 0) + 1);
    outgoing.set(e.source, (outgoing.get(e.source) ?? 0) + 1);
  });

  nodes.forEach((n) => {
    const t = (n.data as { nodeType?: string; label?: string }).nodeType;
    const label = (n.data as { label?: string }).label ?? n.id;
    if (t !== "start" && (incoming.get(n.id) ?? 0) === 0) {
      issues.push({ severity: "warning", message: `"${label}" is unreachable (no incoming).`, nodeId: n.id });
    }
    if (t !== "end" && (outgoing.get(n.id) ?? 0) === 0) {
      issues.push({ severity: "warning", message: `"${label}" is a dead-end.`, nodeId: n.id });
    }
  });

  return issues;
}
