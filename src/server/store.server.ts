import type { Component, LearningPath } from "@/types/builder";
import { SEED_PATH, SEED_COMPONENTS } from "@/data/seed";

// Process-wide in-memory stores (Cloudflare Workers have no persistent FS).
const paths = new Map<string, LearningPath>();
paths.set(SEED_PATH.id!, SEED_PATH);

const components = new Map<string, Component>();
SEED_COMPONENTS.forEach((c) => components.set(c.id, c));

// Per-path version history (most recent first), capped.
const HISTORY_LIMIT = 10;
export interface VersionEntry {
  version: number;
  savedAt: string;
  status: LearningPath["status"];
  snapshot: LearningPath;
}
const versions = new Map<string, VersionEntry[]>();
versions.set(SEED_PATH.id!, [
  { version: SEED_PATH.version ?? 1, savedAt: new Date().toISOString(), status: SEED_PATH.status, snapshot: SEED_PATH },
]);

// --- Paths
export function getPath(id: string): LearningPath | undefined { return paths.get(id); }
export function listPaths(): LearningPath[] { return Array.from(paths.values()); }
export function savePath(path: LearningPath): LearningPath {
  const id = path.id || `lp-${Date.now()}`;
  const saved: LearningPath = { ...path, id, version: (path.version ?? 0) + 1 };
  paths.set(id, saved);
  const list = versions.get(id) ?? [];
  list.unshift({ version: saved.version!, savedAt: new Date().toISOString(), status: saved.status, snapshot: saved });
  versions.set(id, list.slice(0, HISTORY_LIMIT));
  return saved;
}

export function listVersions(id: string): Array<Omit<VersionEntry, "snapshot">> {
  return (versions.get(id) ?? []).map(({ snapshot: _s, ...meta }) => meta);
}
export function getVersion(id: string, version: number): VersionEntry | undefined {
  return (versions.get(id) ?? []).find((v) => v.version === version);
}
export function restoreVersion(id: string, version: number): LearningPath | undefined {
  const v = getVersion(id, version);
  if (!v) return undefined;
  return savePath({ ...v.snapshot, id });
}

// --- Components
export function listComponents(): Component[] { return Array.from(components.values()); }
export function addComponent(c: Component): Component {
  const id = c.id || `cmp-custom-${Date.now()}`;
  const saved: Component = { ...c, id };
  components.set(id, saved);
  return saved;
}
