import { Handle, Position, type NodeProps } from "@xyflow/react";
import { Play, FileQuestion, Layers, CheckCircle2, BookOpen, Clock, Calculator, BookOpenCheck, PenLine, FlaskConical, Repeat } from "lucide-react";
import type { NodeType } from "@/types/builder";
import { type Category, nodeStyle, CATEGORY_LABEL } from "@/lib/category";

export interface BuilderNodeData {
  label: string;
  nodeType: NodeType;
  category?: Category;
  subtitle?: string;
  description?: string;
  isGroup?: boolean;
  config?: { approximateDurationMinutes?: number; assessment?: { maxScore: number; passingScore: number } };
  isPreviewActive?: boolean;
  [key: string]: unknown;
}

const CATEGORY_ICON: Record<Category, typeof Play> = {
  math: Calculator,
  reading: BookOpenCheck,
  writing: PenLine,
  science: FlaskConical,
  review: Repeat,
  general: BookOpen,
};

export function BuilderNode({ data, selected }: NodeProps) {
  const d = data as BuilderNodeData;
  const cat: Category = d.category ?? "general";
  const isGroup = d.isGroup;

  let wrap: string, icon: string, chip: string, Icon: typeof Play, tag: string;

  if (isGroup) {
    wrap = "bg-gradient-to-br from-fuchsia-50 to-purple-50 border-fuchsia-300 text-fuchsia-900";
    icon = "bg-fuchsia-500 text-white"; chip = "bg-fuchsia-100 text-fuchsia-700";
    Icon = Layers; tag = "Group";
  } else if (d.nodeType === "start") {
    const s = nodeStyle("start", cat);
    wrap = s.wrap + " border-2"; icon = s.icon; chip = s.chip; Icon = Play; tag = "Start";
  } else if (d.nodeType === "end") {
    const s = nodeStyle("end", cat);
    wrap = s.wrap + " border-2"; icon = s.icon; chip = s.chip; Icon = CheckCircle2; tag = "End";
  } else {
    const s = nodeStyle(d.nodeType, cat);
    wrap = s.wrap + " border-2"; icon = s.icon; chip = s.chip;
    Icon = d.nodeType === "assessment" ? FileQuestion : CATEGORY_ICON[cat];
    tag = d.nodeType === "assessment" ? "Assessment" : "Unit";
  }

  const duration = d.config?.approximateDurationMinutes;
  const assess = d.config?.assessment;

  return (
    <div
      className={[
        "relative min-w-[230px] rounded-xl px-3.5 py-2.5 shadow-node transition-all backdrop-blur-sm",
        wrap,
        selected ? "ring-2 ring-offset-2 ring-brand" : "hover:shadow-elegant",
        d.isPreviewActive ? "preview-active ring-2 ring-brand" : "",
      ].join(" ")}
    >
      <Handle type="target" position={Position.Top} className="!bg-brand" />
      <div className="flex items-center gap-2.5">
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg shadow-sm ${icon}`}>
          <Icon className="h-4 w-4" />
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-semibold truncate flex-1">{d.label}</span>
            <span className={`text-[9px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded ${chip}`}>{tag}</span>
          </div>
          <div className="text-[11px] opacity-80 mt-0.5 flex items-center gap-2 flex-wrap">
            {!isGroup && d.nodeType !== "start" && d.nodeType !== "end" && (
              <span className="font-medium">{CATEGORY_LABEL[cat]}</span>
            )}
            {duration !== undefined && (
              <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> {duration} min</span>
            )}
            {assess && <span>pass ≥ {assess.passingScore}/{assess.maxScore}</span>}
          </div>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-brand" />
    </div>
  );
}
