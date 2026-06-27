import type { Node, Edge } from "@xyflow/react";
import { Activity, Clock, GitBranch, Network, AlertTriangle, CheckCircle2 } from "lucide-react";
import type { ValidationIssue } from "@/lib/validatePath";

interface Props {
  nodes: Node[];
  edges: Edge[];
  issues: ValidationIssue[];
}

export function StatsBar({ nodes, edges, issues }: Props) {
  const totalMin = nodes.reduce((s, n) => {
    const m = (n.data as { config?: { approximateDurationMinutes?: number } }).config?.approximateDurationMinutes ?? 0;
    return s + m;
  }, 0);
  const branches = nodes.filter((n) => edges.filter((e) => e.source === n.id).length > 1).length;
  const errs = issues.filter((i) => i.severity === "error").length;
  const warns = issues.filter((i) => i.severity === "warning").length;

  const Item = ({ icon: Icon, label, value, accent }: { icon: typeof Activity; label: string; value: string; accent?: string }) => (
    <div className="flex items-center gap-2 px-3 py-1.5">
      <Icon className={`h-3.5 w-3.5 ${accent ?? "text-muted-foreground"}`} />
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className="text-xs font-semibold tabular-nums">{value}</span>
    </div>
  );

  return (
    <div className="absolute bottom-4 left-4 z-10 flex items-center gap-0 bg-panel/95 backdrop-blur border rounded-lg shadow-elegant divide-x">
      <Item icon={Network} label="Nodes" value={String(nodes.length)} />
      <Item icon={Activity} label="Edges" value={String(edges.length)} />
      <Item icon={GitBranch} label="Branches" value={String(branches)} />
      <Item icon={Clock} label="Est." value={`${totalMin}m`} />
      {errs + warns === 0 ? (
        <Item icon={CheckCircle2} label="Valid" value="✓" accent="text-emerald-600" />
      ) : (
        <Item
          icon={AlertTriangle}
          label={errs > 0 ? "Errors" : "Warnings"}
          value={String(errs + warns)}
          accent={errs > 0 ? "text-destructive" : "text-amber-600"}
        />
      )}
    </div>
  );
}
