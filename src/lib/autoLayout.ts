import type { Node, Edge } from "@xyflow/react";

export interface LayoutNode { id: string; position: { x: number; y: number } }

// Simple level-based layered layout (no extra deps).
export function autoLayout(nodes: Node[], edges: Edge[]): LayoutNode[] {
  if (nodes.length === 0) return [];
  const children = new Map<string, string[]>();
  const indeg = new Map<string, number>();
  nodes.forEach((n) => { children.set(n.id, []); indeg.set(n.id, 0); });
  edges.forEach((e) => {
    if (!children.has(e.source) || !children.has(e.target)) return;
    children.get(e.source)!.push(e.target);
    indeg.set(e.target, (indeg.get(e.target) ?? 0) + 1);
  });

  const level = new Map<string, number>();
  const queue: string[] = [];
  nodes.forEach((n) => { if ((indeg.get(n.id) ?? 0) === 0) { level.set(n.id, 0); queue.push(n.id); } });
  while (queue.length) {
    const id = queue.shift()!;
    const lv = level.get(id)!;
    for (const c of children.get(id) ?? []) {
      const next = Math.max(level.get(c) ?? 0, lv + 1);
      if (next !== level.get(c)) { level.set(c, next); queue.push(c); }
    }
  }
  // any orphans
  nodes.forEach((n) => { if (!level.has(n.id)) level.set(n.id, 0); });

  const byLevel = new Map<number, string[]>();
  level.forEach((lv, id) => {
    if (!byLevel.has(lv)) byLevel.set(lv, []);
    byLevel.get(lv)!.push(id);
  });

  const COL = 280, ROW = 140;
  const result: LayoutNode[] = [];
  [...byLevel.keys()].sort((a, b) => a - b).forEach((lv) => {
    const ids = byLevel.get(lv)!;
    const total = ids.length;
    ids.forEach((id, i) => {
      const x = (i - (total - 1) / 2) * COL + 600;
      const y = lv * ROW + 60;
      result.push({ id, position: { x, y } });
    });
  });
  return result;
}
