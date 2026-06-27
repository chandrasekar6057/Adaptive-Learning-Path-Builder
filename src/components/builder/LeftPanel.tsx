import { useMemo, useState } from "react";
import { Search, FileQuestion, BookOpen, Info, Sparkles, Plus, X, Play, CheckCircle2 } from "lucide-react";
import type { NodeType } from "@/types/builder";
import type { Component, ComponentType } from "@/types/builder";
import { getCategory, CATEGORY_LABEL, nodeStyle, type Category } from "@/lib/category";
import { toast } from "sonner";

interface Props {
  components: Component[];
  onAdd: (c: Component) => void;
  onCreateComponent: (c: Component) => Promise<void> | void;
}

type Filter = "all" | "unit" | "assessment";

export function LeftPanel({ components, onAdd, onCreateComponent }: Props) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [creating, setCreating] = useState(false);

  const filtered = useMemo(
    () =>
      components.filter(
        (c) =>
          (filter === "all" || c.type === filter) &&
          (q === "" ||
            c.title.toLowerCase().includes(q.toLowerCase()) ||
            c.shortDescription.toLowerCase().includes(q.toLowerCase())),
      ),
    [components, q, filter],
  );

  return (
    <aside className="w-72 shrink-0 border-r bg-panel flex flex-col">
      <div className="px-5 pt-5 pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-brand" />
            <h2 className="text-sm font-semibold">Content Library</h2>
          </div>
          <button
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-md brand-gradient text-white shadow-sm hover:opacity-95"
            title="Create custom component"
          >
            <Plus className="h-3 w-3" /> New
          </button>
        </div>
        <p className="text-xs text-muted-foreground mt-1">Drag onto canvas or click to add</p>

        <div className="relative mt-3">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search…"
            className="w-full h-8 pl-8 pr-2 text-sm rounded-md border bg-background focus:outline-none focus:ring-2 focus:ring-brand/30"
          />
        </div>

        <div className="mt-2.5 inline-flex rounded-md bg-secondary p-0.5 text-[11px] font-medium w-full">
          {(["all", "unit", "assessment"] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`flex-1 px-2 py-1 rounded capitalize transition ${
                filter === f ? "bg-white shadow-sm text-foreground" : "text-muted-foreground"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="px-3 space-y-2 overflow-y-auto flex-1 pb-4 scroll-thin">
        {/* Flow controls — Start / End */}
        <div className="pt-1 pb-1">
          <div className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground px-1 mb-1.5">Flow Controls</div>
          <div className="grid grid-cols-2 gap-2">
            <FlowControlCard
              nodeType="start"
              label="Start"
              hint="Entry point"
              wrap="bg-gradient-to-br from-emerald-50 to-emerald-100/60 border-emerald-300 text-emerald-900"
              icon="bg-emerald-500 text-white"
              Icon={Play}
            />
            <FlowControlCard
              nodeType="end"
              label="End"
              hint="Completion"
              wrap="bg-gradient-to-br from-slate-50 to-slate-100 border-slate-300 text-slate-900"
              icon="bg-slate-800 text-white"
              Icon={CheckCircle2}
            />
          </div>
          <div className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground px-1 mt-3 mb-1.5">Content</div>
        </div>

        {filtered.map((c) => {
          const isAssess = c.type === "assessment";
          const cat = getCategory(c);
          const s = nodeStyle(c.type, cat);
          return (
            <div
              key={c.id}
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData("application/component", JSON.stringify(c));
                e.dataTransfer.effectAllowed = "copy";
              }}
              onClick={() => onAdd(c)}
              className={`group cursor-grab active:cursor-grabbing rounded-lg border-2 p-3 hover:shadow-elegant hover:-translate-y-0.5 transition-all ${s.wrap}`}
            >
              <div className="flex items-start gap-2.5">
                <span className={`flex h-9 w-9 items-center justify-center rounded-lg shrink-0 ${s.icon}`}>
                  {isAssess ? <FileQuestion className="h-4 w-4" /> : <BookOpen className="h-4 w-4" />}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold truncate">{c.title}</div>
                  <div className="text-xs opacity-75 mt-0.5 line-clamp-2">{c.shortDescription}</div>
                  <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                    <span className={`text-[10px] uppercase font-bold tracking-wider px-1.5 py-0.5 rounded ${s.chip}`}>{c.type}</span>
                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${s.chip}`}>{CATEGORY_LABEL[cat]}</span>
                    <span className="text-[11px] opacity-70">{c.approximateDurationMinutes} min</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {filtered.length === 0 && (
          <p className="text-xs text-muted-foreground text-center py-6">No matches.</p>
        )}

        <div className="mt-4 rounded-lg bg-brand-soft border border-brand/20 p-3">
          <div className="flex items-center gap-2 text-brand">
            <Info className="h-4 w-4" />
            <span className="text-sm font-semibold">How it works</span>
          </div>
          <ul className="mt-2 space-y-1.5 text-xs text-foreground/80 list-disc list-inside marker:text-brand/60">
            <li>Drop sections or assessments</li>
            <li>Click <b>New</b> to add your own component</li>
            <li>Connect nodes top → bottom</li>
            <li>Add rules to branch on score</li>
            <li>Run Preview to simulate a learner</li>
          </ul>
        </div>
      </div>

      {creating && (
        <CreateComponentDialog
          onClose={() => setCreating(false)}
          onSubmit={async (c) => {
            await onCreateComponent(c);
            setCreating(false);
            toast.success("Component added to library");
          }}
        />
      )}
    </aside>
  );
}

function CreateComponentDialog({ onClose, onSubmit }: { onClose: () => void; onSubmit: (c: Component) => Promise<void> | void }) {
  const [title, setTitle] = useState("");
  const [shortDescription, setShort] = useState("");
  const [type, setType] = useState<ComponentType>("unit");
  const [category, setCategory] = useState<Category>("math");
  const [duration, setDuration] = useState(20);
  const [maxScore, setMaxScore] = useState(100);
  const [passingScore, setPassingScore] = useState(60);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !shortDescription.trim()) return;
    // Encode category into id so getCategory() picks it up (schema disallows extra fields).
    const id = `cmp-custom-${category}-${Date.now()}`;
    const payload: Component = {
      id,
      title: `${title} (${CATEGORY_LABEL[category]})`,
      shortDescription,
      type,
      approximateDurationMinutes: duration,
      ...(type === "assessment"
        ? { metadata: { assessment: { maxScore, passingScore } } }
        : { metadata: { unit: { recommendedMinutes: Math.max(1, duration - 5) } } }),
    };
    await onSubmit(payload);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="bg-card rounded-xl shadow-elegant border w-full max-w-md p-5 space-y-3"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold">Create custom component</h3>
          <button type="button" onClick={onClose} className="h-7 w-7 inline-flex items-center justify-center rounded hover:bg-secondary">
            <X className="h-4 w-4" />
          </button>
        </div>

        <Field label="Title">
          <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={120} className="w-full h-9 px-2.5 rounded-md border bg-background text-sm" placeholder="e.g. Trigonometry Refresher" />
        </Field>
        <Field label="Short description">
          <textarea value={shortDescription} onChange={(e) => setShort(e.target.value)} required maxLength={280} rows={2} className="w-full px-2.5 py-1.5 rounded-md border bg-background text-sm" placeholder="What this content covers…" />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Type">
            <select value={type} onChange={(e) => setType(e.target.value as ComponentType)} className="w-full h-9 px-2 rounded-md border bg-background text-sm">
              <option value="unit">Unit</option>
              <option value="assessment">Assessment</option>
            </select>
          </Field>
          <Field label="Category">
            <select value={category} onChange={(e) => setCategory(e.target.value as Category)} className="w-full h-9 px-2 rounded-md border bg-background text-sm">
              {(Object.keys(CATEGORY_LABEL) as Category[]).map((k) => (
                <option key={k} value={k}>{CATEGORY_LABEL[k]}</option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="Duration (minutes)">
          <input type="number" min={1} max={600} value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="w-full h-9 px-2.5 rounded-md border bg-background text-sm" />
        </Field>

        {type === "assessment" && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Max score">
              <input type="number" min={1} value={maxScore} onChange={(e) => setMaxScore(Number(e.target.value))} className="w-full h-9 px-2.5 rounded-md border bg-background text-sm" />
            </Field>
            <Field label="Passing score">
              <input type="number" min={0} value={passingScore} onChange={(e) => setPassingScore(Number(e.target.value))} className="w-full h-9 px-2.5 rounded-md border bg-background text-sm" />
            </Field>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="h-9 px-3 text-sm rounded-md border hover:bg-secondary">Cancel</button>
          <button type="submit" className="h-9 px-4 text-sm rounded-md brand-gradient text-white font-semibold shadow-sm">Create</button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className="mt-1">{children}</div>
    </label>
  );
}

function FlowControlCard({
  nodeType, label, hint, wrap, icon, Icon,
}: { nodeType: NodeType; label: string; hint: string; wrap: string; icon: string; Icon: typeof Play }) {
  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("application/flow-node", nodeType);
        e.dataTransfer.effectAllowed = "copy";
      }}
      className={`cursor-grab active:cursor-grabbing rounded-lg border-2 p-2.5 hover:shadow-elegant hover:-translate-y-0.5 transition-all ${wrap}`}
      title={`Drag to add ${label}`}
    >
      <div className="flex items-center gap-2">
        <span className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${icon}`}>
          <Icon className="h-4 w-4" />
        </span>
        <div className="min-w-0">
          <div className="text-sm font-semibold leading-tight">{label}</div>
          <div className="text-[10px] opacity-75">{hint}</div>
        </div>
      </div>
    </div>
  );
}
