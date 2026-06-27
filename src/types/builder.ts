export type ComponentType = "unit" | "assessment";
export type NodeType = "start" | "unit" | "assessment" | "end";

export interface Component {
  id: string;
  title: string;
  shortDescription: string;
  type: ComponentType;
  approximateDurationMinutes: number;
  metadata?: {
    assessment?: { maxScore: number; passingScore: number };
    unit?: { recommendedMinutes?: number };
  };
}

export interface PathNode {
  id: string;
  componentId: string;
  type: NodeType;
  label: string;
  description?: string;
  position: { x: number; y: number };
  config?: {
    approximateDurationMinutes?: number;
    assessment?: { maxScore: number; passingScore: number };
  };
}

export type RuleMetric =
  | "completion"
  | "passed"
  | "score"
  | "score_range"
  | "time_spent_minutes"
  | "percentage_completion";

export type RuleOperator = "eq" | "ne" | "gt" | "gte" | "lt" | "lte" | "between";

export interface Rule {
  id: string;
  sourceType: "assessment" | "unit";
  sourceNodeId: string;
  metric: RuleMetric;
  operator: RuleOperator;
  value?: boolean | number | string;
  range?: { min: number; max: number; minInclusive?: boolean; maxInclusive?: boolean };
}

export interface PathEdge {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  label?: string;
  priority?: number;
  isDefault?: boolean;
  conditions: { operator: "AND" | "OR"; rules: Rule[] };
}

export interface LearningPath {
  id?: string;
  name: string;
  description?: string;
  status: "draft" | "published";
  version?: number;
  canvas?: { zoom?: number; offsetX?: number; offsetY?: number };
  nodes: PathNode[];
  edges: PathEdge[];
}
