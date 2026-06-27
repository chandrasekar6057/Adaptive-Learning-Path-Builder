import type { Component, LearningPath } from "@/types/builder";

export const SEED_COMPONENTS: Component[] = [
  // --- Math
  {
    id: "cmp-assess-math-1",
    title: "Math Module 1 Assessment",
    shortDescription: "Baseline math diagnostic used to route learners.",
    type: "assessment",
    approximateDurationMinutes: 35,
    metadata: { assessment: { maxScore: 100, passingScore: 50 } },
  },
  { id: "cmp-unit-math-2-easy", title: "Math Module 2 - Easy", shortDescription: "Foundational math remediation unit.", type: "unit", approximateDurationMinutes: 35, metadata: { unit: { recommendedMinutes: 30 } } },
  { id: "cmp-unit-math-2-advanced", title: "Math Module 2 - Advanced", shortDescription: "Advanced math content for high performers.", type: "unit", approximateDurationMinutes: 35, metadata: { unit: { recommendedMinutes: 30 } } },
  { id: "cmp-assess-math-final", title: "Math Final Assessment", shortDescription: "Completion check confirming math mastery.", type: "assessment", approximateDurationMinutes: 25, metadata: { assessment: { maxScore: 100, passingScore: 70 } } },

  // --- Reading
  { id: "cmp-assess-reading-1", title: "Reading & Comp Module 1", shortDescription: "Baseline reading comprehension diagnostic.", type: "assessment", approximateDurationMinutes: 32, metadata: { assessment: { maxScore: 100, passingScore: 60 } } },
  { id: "cmp-unit-reading-2-easy", title: "R&C Module 2 - Easy", shortDescription: "Foundational reading remediation unit.", type: "unit", approximateDurationMinutes: 32, metadata: { unit: { recommendedMinutes: 28 } } },
  { id: "cmp-unit-reading-2-advanced", title: "R&C Module 2 - Advanced", shortDescription: "Advanced reading comprehension unit.", type: "unit", approximateDurationMinutes: 32, metadata: { unit: { recommendedMinutes: 28 } } },
  { id: "cmp-assess-reading-final", title: "Reading Final Assessment", shortDescription: "Completion check confirming reading mastery.", type: "assessment", approximateDurationMinutes: 20, metadata: { assessment: { maxScore: 100, passingScore: 70 } } },

  // --- Writing
  { id: "cmp-unit-writing-essentials", title: "Writing Essentials", shortDescription: "Grammar, sentence structure, and tone basics.", type: "unit", approximateDurationMinutes: 28, metadata: { unit: { recommendedMinutes: 25 } } },
  { id: "cmp-assess-writing-1", title: "Writing Diagnostic", shortDescription: "Diagnostic essay scored on rubric.", type: "assessment", approximateDurationMinutes: 30, metadata: { assessment: { maxScore: 100, passingScore: 55 } } },

  // --- Science
  { id: "cmp-unit-science-intro", title: "Science Foundations", shortDescription: "Cross-discipline science fundamentals.", type: "unit", approximateDurationMinutes: 40, metadata: { unit: { recommendedMinutes: 35 } } },
  { id: "cmp-assess-science-1", title: "Science Diagnostic", shortDescription: "Routes learners across science strands.", type: "assessment", approximateDurationMinutes: 30, metadata: { assessment: { maxScore: 100, passingScore: 60 } } },

  // --- Review / Completed
  { id: "cmp-unit-review-summary", title: "Course Review & Recap", shortDescription: "Spaced repetition recap before completion.", type: "unit", approximateDurationMinutes: 20, metadata: { unit: { recommendedMinutes: 15 } } },
  { id: "cmp-assess-completion", title: "Completion Assessment", shortDescription: "Final completion assessment with certificate.", type: "assessment", approximateDurationMinutes: 45, metadata: { assessment: { maxScore: 100, passingScore: 75 } } },
];

export const SEED_PATH: LearningPath = {
  id: "lp-sat-adaptive-001",
  name: "SAT Adaptive Path",
  description: "Routes learners based on math and reading performance.",
  status: "draft",
  version: 1,
  canvas: { zoom: 0.85, offsetX: 0, offsetY: 0 },
  nodes: [
    { id: "node-start", componentId: "system-start", type: "start", label: "Start Assessment", position: { x: 360, y: 40 } },
    { id: "node-math-1", componentId: "cmp-assess-math-1", type: "assessment", label: "Math Module 1", position: { x: 360, y: 160 }, config: { approximateDurationMinutes: 35, assessment: { maxScore: 100, passingScore: 50 } } },
    { id: "node-math-2-easy", componentId: "cmp-unit-math-2-easy", type: "unit", label: "Math Module 2 - Easy", position: { x: 160, y: 300 }, config: { approximateDurationMinutes: 35 } },
    { id: "node-math-2-advanced", componentId: "cmp-unit-math-2-advanced", type: "unit", label: "Math Module 2 - Advanced", position: { x: 560, y: 300 }, config: { approximateDurationMinutes: 35 } },
  ],
  edges: [
    { id: "edge-start-math1", sourceNodeId: "node-start", targetNodeId: "node-math-1", label: "Start assessment", priority: 1, isDefault: true, conditions: { operator: "AND", rules: [] } },
    { id: "edge-math1-easy", sourceNodeId: "node-math-1", targetNodeId: "node-math-2-easy", label: "Score below passing", priority: 1, isDefault: false, conditions: { operator: "AND", rules: [{ id: "rule-math1-low", sourceType: "assessment", sourceNodeId: "node-math-1", metric: "score_range", operator: "between", range: { min: 0, max: 49, minInclusive: true, maxInclusive: true } }] } },
    { id: "edge-math1-advanced", sourceNodeId: "node-math-1", targetNodeId: "node-math-2-advanced", label: "Passed assessment", priority: 2, isDefault: false, conditions: { operator: "AND", rules: [{ id: "rule-math1-passed", sourceType: "assessment", sourceNodeId: "node-math-1", metric: "passed", operator: "eq", value: true }] } },
  ],
};
