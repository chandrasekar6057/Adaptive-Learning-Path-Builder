import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ReactFlow,
  ReactFlowProvider,
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  addEdge,
  useNodesState,
  useEdgesState,
  type Node,
  type Edge,
  type Connection,
  useReactFlow,
} from "@xyflow/react";
import {
  Eye, Save, Play, LayoutGrid, Undo2, Redo2, Download, Upload, Sparkles, AlertTriangle, CheckCircle2, History,
} from "lucide-react";

import { BuilderNode } from "@/components/builder/BuilderNode";
import { LeftPanel } from "@/components/builder/LeftPanel";
import { RightPanel } from "@/components/builder/RightPanel";
import { StatsBar } from "@/components/builder/StatsBar";
import { PreviewMode } from "@/components/builder/PreviewMode";
import { ThemeToggle } from "@/components/builder/ThemeToggle";
import { VersionHistory } from "@/components/builder/VersionHistory";
import { autoLayout } from "@/lib/autoLayout";
import { validatePath } from "@/lib/validatePath";
import { getCategory } from "@/lib/category";
import { decorateEdge } from "@/lib/edgeStyle";
import type { Component, LearningPath, PathEdge, PathNode } from "@/types/builder";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Adaptive Learning Path Builder" },
      { name: "description", content: "Design adaptive learning paths with conditional branching, drag-and-drop nodes, and a built-in learner simulator." },
    ],
  }),
  component: BuilderPage,
});

const PATH_ID = "lp-sat-adaptive-001";
const nodeTypes = { builder: BuilderNode };

function BuilderPage() {
  return (
    <ReactFlowProvider>
      <Builder />
    </ReactFlowProvider>
  );
}

function toFlowNodes(path: LearningPath, components: Component[]): Node[] {
  const byId = new Map(components.map((c) => [c.id, c]));
  return path.nodes.map((n) => {
    const c = byId.get(n.componentId);
    const cat = c ? getCategory(c) : getCategory({ id: n.componentId, title: n.label, shortDescription: "" });
    return {
      id: n.id,
      type: "builder",
      position: n.position,
      data: {
        label: n.label,
        nodeType: n.type,
        category: cat,
        description: n.description,
        config: n.config,
        componentId: n.componentId,
      },
    };
  });
}

function toFlowEdges(path: LearningPath): Edge[] {
  return path.edges.map((e) => {
    const labelText = e.label ?? (e.isDefault ? "default" : undefined);
    return decorateEdge({
      id: e.id,
      source: e.sourceNodeId,
      target: e.targetNodeId,
      label: labelText,
      type: "smoothstep",
      animated: true,
      data: { label: e.label, priority: e.priority, isDefault: e.isDefault, conditions: e.conditions },
    });
  });
}

function Builder() {
  const [nodes, setNodes, onNodesChange] = useNodesState<Node>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  const [components, setComponents] = useState<Component[]>([]);
  const [pathName, setPathName] = useState("SAT Adaptive Path");
  const [status, setStatus] = useState<"draft" | "published">("draft");
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [mode, setMode] = useState<"builder" | "preview">("builder");
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { screenToFlowPosition, zoomIn, zoomOut, fitView, getZoom, setViewport } = useReactFlow();
  const [zoom, setZoom] = useState(85);

  // Undo/redo
  const history = useRef<{ nodes: Node[]; edges: Edge[] }[]>([]);
  const future = useRef<{ nodes: Node[]; edges: Edge[] }[]>([]);
  const skipNext = useRef(false);
  const pushHistory = useCallback(() => {
    history.current.push({ nodes: JSON.parse(JSON.stringify(nodes)), edges: JSON.parse(JSON.stringify(edges)) });
    if (history.current.length > 50) history.current.shift();
    future.current = [];
  }, [nodes, edges]);

  // Initial load
  useEffect(() => {
    (async () => {
      const [cRes, pRes] = await Promise.all([
        fetch("/api/components"),
        fetch(`/api/learning-paths/${PATH_ID}`),
      ]);
      const cJson = await cRes.json();
      setComponents(cJson.items);
      if (pRes.ok) {
        const path: LearningPath = await pRes.json();
        setPathName(path.name);
        setStatus(path.status);
        setNodes(toFlowNodes(path, cJson.items));
        setEdges(toFlowEdges(path));
      }
    })();
  }, [setNodes, setEdges]);

  useEffect(() => {
    const t = setInterval(() => setZoom(Math.round(getZoom() * 100)), 250);
    return () => clearInterval(t);
  }, [getZoom]);

  // Decorate nodes with preview highlight
  const flowNodes = useMemo(
    () => nodes.map((n) => ({ ...n, data: { ...n.data, isPreviewActive: mode === "preview" && n.id === highlightId } })),
    [nodes, highlightId, mode],
  );

  const onConnect = useCallback((conn: Connection) => {
    pushHistory();
    setEdges((eds) =>
      addEdge(
        decorateEdge({
          ...conn,
          id: `edge-${Date.now()}`,
          source: conn.source!,
          target: conn.target!,
          type: "smoothstep",
          animated: true,
          data: { conditions: { operator: "AND", rules: [] }, priority: 1 },
        }),
        eds,
      ),
    );
  }, [setEdges, pushHistory]);

  const addComponentAsNode = useCallback(
    (c: Component, pos?: { x: number; y: number }) => {
      pushHistory();
      const id = `node-${c.id}-${Date.now()}`;
      const position = pos ?? { x: 400, y: 200 + nodes.length * 30 };
      const config =
        c.type === "assessment"
          ? { approximateDurationMinutes: c.approximateDurationMinutes, assessment: c.metadata?.assessment }
          : { approximateDurationMinutes: c.approximateDurationMinutes };
      setNodes((nds) => [
        ...nds,
        { id, type: "builder", position, data: { label: c.title, nodeType: c.type, category: getCategory(c), componentId: c.id, config } },
      ]);
    },
    [nodes.length, setNodes, pushHistory],
  );

  const addFlowControlNode = useCallback(
    (nodeType: "start" | "end", pos?: { x: number; y: number }) => {
      pushHistory();
      const id = `node-${nodeType}-${Date.now()}`;
      const position = pos ?? { x: 400, y: 200 + nodes.length * 30 };
      const label = nodeType === "start" ? "Start" : "End";
      const componentId = nodeType === "start" ? "system-start" : "system-end";
      setNodes((nds) => [
        ...nds,
        { id, type: "builder", position, data: { label, nodeType, componentId } },
      ]);
    },
    [nodes.length, setNodes, pushHistory],
  );

  const onDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const position = screenToFlowPosition({ x: e.clientX, y: e.clientY });
    const flow = e.dataTransfer.getData("application/flow-node");
    if (flow === "start" || flow === "end") {
      addFlowControlNode(flow, position);
      return;
    }
    const raw = e.dataTransfer.getData("application/component");
    if (!raw) return;
    const c: Component = JSON.parse(raw);
    addComponentAsNode(c, position);
  }, [addComponentAsNode, addFlowControlNode, screenToFlowPosition]);

  const onDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  }, []);

  const selectedNode = useMemo(() => nodes.find((n) => n.id === selectedNodeId) ?? null, [nodes, selectedNodeId]);
  const selectedEdge = useMemo(() => edges.find((e) => e.id === selectedEdgeId) ?? null, [edges, selectedEdgeId]);

  const updateNode = (id: string, patch: Partial<PathNode>) => {
    setNodes((nds) =>
      nds.map((n) => {
        if (n.id !== id) return n;
        const data = { ...n.data };
        if (patch.label !== undefined) data.label = patch.label;
        if (patch.description !== undefined) data.description = patch.description;
        if (patch.config !== undefined) data.config = patch.config;
        return { ...n, data };
      }),
    );
  };

  const updateEdge = (id: string, patch: Partial<PathEdge>) => {
    setEdges((eds) =>
      eds.map((e) => {
        if (e.id !== id) return e;
        const data = { ...(e.data as object), ...patch };
        const label = patch.label !== undefined ? patch.label : (e.label as string | undefined);
        return decorateEdge({ ...e, label, data });
      }),
    );
  };

  const deleteSelection = () => {
    pushHistory();
    if (selectedNodeId) {
      setNodes((nds) => nds.filter((n) => n.id !== selectedNodeId));
      setEdges((eds) => eds.filter((e) => e.source !== selectedNodeId && e.target !== selectedNodeId));
      setSelectedNodeId(null);
    }
    if (selectedEdgeId) {
      setEdges((eds) => eds.filter((e) => e.id !== selectedEdgeId));
      setSelectedEdgeId(null);
    }
  };

  const undo = () => {
    const prev = history.current.pop();
    if (!prev) return;
    future.current.push({ nodes, edges });
    skipNext.current = true;
    setNodes(prev.nodes); setEdges(prev.edges);
  };
  const redo = () => {
    const next = future.current.pop();
    if (!next) return;
    history.current.push({ nodes, edges });
    setNodes(next.nodes); setEdges(next.edges);
  };

  const runAutoLayout = () => {
    pushHistory();
    const layout = autoLayout(nodes, edges);
    const map = new Map(layout.map((l) => [l.id, l.position]));
    setNodes((nds) => nds.map((n) => ({ ...n, position: map.get(n.id) ?? n.position })));
    setTimeout(() => fitView({ padding: 0.2, duration: 400 }), 50);
    toast.success("Auto-arranged");
  };

  const buildPayload = (s: "draft" | "published"): LearningPath => ({
    id: PATH_ID,
    name: pathName || "Untitled Path",
    status: s,
    version: 1,
    canvas: { zoom: getZoom(), offsetX: 0, offsetY: 0 },
    nodes: nodes.map((n) => {
      const d = n.data as { label: string; nodeType: PathNode["type"]; componentId?: string; config?: PathNode["config"]; description?: string };
      return {
        id: n.id, componentId: d.componentId ?? "system-start", type: d.nodeType, label: d.label,
        description: d.description, position: n.position, config: d.config,
      };
    }),
    edges: edges.map((e) => {
      const d = (e.data ?? {}) as Partial<PathEdge>;
      return {
        id: e.id, sourceNodeId: e.source, targetNodeId: e.target, label: (e.label as string) ?? d.label,
        priority: d.priority ?? 1, isDefault: d.isDefault ?? false,
        conditions: d.conditions ?? { operator: "AND", rules: [] },
      };
    }),
  });

  const save = async (s: "draft" | "published") => {
    const payload = buildPayload(s);
    const res = await fetch(`/api/learning-paths/${PATH_ID}`, {
      method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
    if (res.ok) { setStatus(s); toast.success(s === "draft" ? "Draft saved" : "Path published 🎉"); }
    else {
      const body = await res.json().catch(() => null) as { error?: string; issues?: Array<{ path: string; message: string }> } | null;
      if (body?.error === "schema_validation_failed" && body.issues?.length) {
        toast.error("Schema validation failed", {
          description: body.issues.slice(0, 3).map((i) => `${i.path || "/"} ${i.message}`).join(" · "),
        });
      } else toast.error("Save failed");
    }
  };

  const reloadPath = useCallback(async () => {
    const res = await fetch(`/api/learning-paths/${PATH_ID}`);
    if (!res.ok) return;
    const path: LearningPath = await res.json();
    setPathName(path.name);
    setStatus(path.status);
    setNodes(toFlowNodes(path, components));
    setEdges(toFlowEdges(path));
  }, [components, setNodes, setEdges]);

  const exportJSON = () => {
    const payload = buildPayload(status);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `${pathName.replace(/\s+/g, "-").toLowerCase()}.json`; a.click();
    URL.revokeObjectURL(url);
  };

  const importJSON = async (file: File) => {
    try {
      const text = await file.text();
      const path: LearningPath = JSON.parse(text);
      pushHistory();
      setPathName(path.name);
      setStatus(path.status);
      setNodes(toFlowNodes(path, components));
      setEdges(toFlowEdges(path));
      setTimeout(() => fitView({ padding: 0.2 }), 50);
      toast.success("Imported");
    } catch {
      toast.error("Invalid JSON file");
    }
  };

  const issues = useMemo(() => validatePath(nodes, edges), [nodes, edges]);

  // Keyboard shortcuts
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "Delete" || e.key === "Backspace") { deleteSelection(); }
      else if ((e.metaKey || e.ctrlKey) && e.key === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
      else if ((e.metaKey || e.ctrlKey) && (e.key === "y" || (e.shiftKey && e.key === "z"))) { e.preventDefault(); redo(); }
      else if ((e.metaKey || e.ctrlKey) && e.key === "s") { e.preventDefault(); save("draft"); }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nodes, edges, selectedNodeId, selectedEdgeId]);

  return (
    <div className="h-screen flex flex-col bg-background text-foreground">
      {/* Header */}
      <header className="h-16 px-6 flex items-center justify-between border-b bg-panel/95 backdrop-blur z-20">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg brand-gradient flex items-center justify-center shadow-elegant">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <input
              value={pathName}
              onChange={(e) => setPathName(e.target.value)}
              className="text-base font-semibold bg-transparent border-0 focus:outline-none focus:ring-2 focus:ring-brand/30 rounded px-1 -mx-1 max-w-[280px]"
            />
            <div className="flex items-center gap-2 mt-0.5">
              <span className={`text-[10px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded ${
                status === "published" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
              }`}>{status}</span>
              <span className="text-xs text-muted-foreground">Adaptive Learning Path Builder</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-md bg-secondary p-0.5">
            <button
              onClick={() => setMode("builder")}
              className={`px-3 py-1.5 text-sm rounded font-medium transition ${mode === "builder" ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}
            >
              Builder
            </button>
            <button
              onClick={() => setMode("preview")}
              className={`px-3 py-1.5 text-sm rounded inline-flex items-center gap-1.5 font-medium transition ${mode === "preview" ? "brand-gradient text-white shadow" : "text-muted-foreground hover:text-foreground"}`}
            >
              <Eye className="h-3.5 w-3.5" /> Preview
            </button>
          </div>

          <div className="h-6 w-px bg-border mx-1" />

          <button onClick={undo} disabled={history.current.length === 0} className="h-9 w-9 inline-flex items-center justify-center rounded-md border hover:bg-secondary disabled:opacity-40" title="Undo (⌘Z)">
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button onClick={redo} disabled={future.current.length === 0} className="h-9 w-9 inline-flex items-center justify-center rounded-md border hover:bg-secondary disabled:opacity-40" title="Redo (⌘⇧Z)">
            <Redo2 className="h-3.5 w-3.5" />
          </button>
          <button onClick={runAutoLayout} className="h-9 px-3 inline-flex items-center gap-1.5 text-sm rounded-md border hover:bg-secondary" title="Auto-arrange">
            <LayoutGrid className="h-3.5 w-3.5" /> Arrange
          </button>
          <button onClick={exportJSON} className="h-9 w-9 inline-flex items-center justify-center rounded-md border hover:bg-secondary" title="Export JSON">
            <Download className="h-3.5 w-3.5" />
          </button>
          <button onClick={() => fileInputRef.current?.click()} className="h-9 w-9 inline-flex items-center justify-center rounded-md border hover:bg-secondary" title="Import JSON">
            <Upload className="h-3.5 w-3.5" />
          </button>
          <input ref={fileInputRef} type="file" accept="application/json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) importJSON(f); e.target.value = ""; }} />
          <button onClick={() => setHistoryOpen(true)} className="h-9 w-9 inline-flex items-center justify-center rounded-md border hover:bg-secondary" title="Version history">
            <History className="h-3.5 w-3.5" />
          </button>
          <ThemeToggle />

          <div className="h-6 w-px bg-border mx-1" />

          <button onClick={() => save("draft")} className="inline-flex items-center gap-1.5 h-9 px-3 text-sm rounded-md border hover:bg-secondary font-medium">
            <Save className="h-3.5 w-3.5" /> Save Draft
          </button>
          <button onClick={() => save("published")} className="inline-flex items-center gap-1.5 h-9 px-4 text-sm rounded-md brand-gradient text-white font-semibold shadow-elegant hover:opacity-95">
            <Play className="h-3.5 w-3.5 fill-current" /> Publish
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        <LeftPanel
          components={components}
          onAdd={(c) => addComponentAsNode(c)}
          onCreateComponent={async (c) => {
            const res = await fetch("/api/components", {
              method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(c),
            });
            if (res.ok) {
              const saved: Component = await res.json();
              setComponents((prev) => [...prev, saved]);
            } else {
              toast.error("Could not save component");
            }
          }}
        />

        {/* Canvas */}
        <div ref={wrapperRef} className="flex-1 relative canvas-bg" onDrop={onDrop} onDragOver={onDragOver}>
          <ReactFlow
            nodes={flowNodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={nodeTypes}
            onNodeClick={(_, n) => { setSelectedNodeId(n.id); setSelectedEdgeId(null); }}
            onEdgeClick={(_, e) => { setSelectedEdgeId(e.id); setSelectedNodeId(null); }}
            onPaneClick={() => { setSelectedNodeId(null); setSelectedEdgeId(null); }}
            onNodeDragStart={() => pushHistory()}
            fitView
            defaultEdgeOptions={{ type: "smoothstep", animated: true }}
            proOptions={{ hideAttribution: true }}
            minZoom={0.2}
            maxZoom={2}
          >
            <Background variant={BackgroundVariant.Dots} gap={22} size={1.2} color="oklch(0.85 0.02 280)" />
            <MiniMap
              pannable zoomable
              nodeColor={(n) => {
                const t = (n.data as { nodeType?: string })?.nodeType;
                if (t === "start") return "oklch(0.7 0.18 155)";
                if (t === "end") return "oklch(0.4 0.02 264)";
                if (t === "assessment") return "oklch(0.65 0.2 255)";
                return "oklch(0.65 0.18 240)";
              }}
              maskColor="oklch(0.95 0.01 260 / 0.6)"
            />
            <Controls showInteractive={false} />
          </ReactFlow>

          {/* Zoom HUD */}
          <div className="absolute top-4 right-4 inline-flex items-center bg-panel/95 backdrop-blur border rounded-md shadow-elegant">
            <button onClick={() => zoomOut()} className="px-2.5 py-1.5 hover:bg-secondary rounded-l-md text-base">−</button>
            <span className="px-3 text-sm font-semibold border-x tabular-nums">{zoom}%</span>
            <button onClick={() => zoomIn()} className="px-2.5 py-1.5 hover:bg-secondary text-base">+</button>
            <button onClick={() => { fitView({ padding: 0.2 }); setViewport(getViewport(getZoom())); }} className="px-2.5 py-1.5 hover:bg-secondary rounded-r-md border-l text-xs" aria-label="Fit view">⤢</button>
          </div>

          {/* Validation pill */}
          <div className="absolute top-4 left-4 z-10">
            {issues.length === 0 ? (
              <div className="inline-flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold px-2.5 py-1.5 rounded-md shadow-sm">
                <CheckCircle2 className="h-3.5 w-3.5" /> Path valid
              </div>
            ) : (
              <details className="bg-panel/95 backdrop-blur border rounded-md shadow-elegant text-xs max-w-xs">
                <summary className={`cursor-pointer inline-flex items-center gap-1.5 px-2.5 py-1.5 font-semibold ${issues.some((i) => i.severity === "error") ? "text-destructive" : "text-amber-700"}`}>
                  <AlertTriangle className="h-3.5 w-3.5" /> {issues.length} issue{issues.length > 1 ? "s" : ""}
                </summary>
                <ul className="px-3 pb-2 pt-1 space-y-1 max-h-48 overflow-y-auto">
                  {issues.map((i, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className={i.severity === "error" ? "text-destructive" : "text-amber-600"}>•</span>
                      <span className="text-foreground/80">{i.message}</span>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>

          <StatsBar nodes={nodes} edges={edges} issues={issues} />

          {mode === "preview" && (
            <PreviewMode nodes={nodes} edges={edges} onClose={() => { setMode("builder"); setHighlightId(null); }} onHighlight={setHighlightId} />
          )}
        </div>

        <RightPanel
          selectedNode={selectedNode}
          selectedEdge={selectedEdge}
          nodes={nodes}
          onUpdateNode={updateNode}
          onUpdateEdge={updateEdge}
          onDelete={deleteSelection}
        />
      </div>
      <VersionHistory pathId={PATH_ID} open={historyOpen} onClose={() => setHistoryOpen(false)} onRestored={reloadPath} />
    </div>
  );
}

// helper kept inline for header fit-view tweak
function getViewport(z: number) { return { x: 0, y: 0, zoom: z }; }
