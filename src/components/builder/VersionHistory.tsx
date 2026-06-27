import { useEffect, useState } from "react";
import { History, RotateCcw, X } from "lucide-react";
import { toast } from "sonner";

interface VersionMeta {
  version: number;
  savedAt: string;
  status: "draft" | "published";
}

interface Props {
  pathId: string;
  open: boolean;
  onClose: () => void;
  onRestored: () => void;
}

export function VersionHistory({ pathId, open, onClose, onRestored }: Props) {
  const [items, setItems] = useState<VersionMeta[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    fetch(`/api/learning-paths/${pathId}/versions`)
      .then((r) => r.json())
      .then((j) => setItems(j.items ?? []))
      .finally(() => setLoading(false));
  }, [open, pathId]);

  if (!open) return null;

  const restore = async (version: number) => {
    const res = await fetch(`/api/learning-paths/${pathId}/versions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version }),
    });
    if (res.ok) {
      toast.success(`Restored v${version}`);
      onRestored();
      onClose();
    } else {
      toast.error("Restore failed");
    }
  };

  return (
    <>
      <div className="fixed inset-0 bg-foreground/20 backdrop-blur-sm z-40" onClick={onClose} />
      <aside className="fixed right-0 top-0 bottom-0 w-[360px] bg-panel border-l shadow-elegant z-50 flex flex-col">
        <header className="h-14 px-4 flex items-center justify-between border-b">
          <div className="flex items-center gap-2 font-semibold">
            <History className="h-4 w-4 text-brand" /> Version History
          </div>
          <button onClick={onClose} className="h-8 w-8 inline-flex items-center justify-center rounded hover:bg-secondary">
            <X className="h-4 w-4" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-3 space-y-2 scroll-thin">
          {loading && <p className="text-xs text-muted-foreground px-2">Loading…</p>}
          {!loading && items.length === 0 && (
            <p className="text-xs text-muted-foreground px-2">No saved versions yet.</p>
          )}
          {items.map((v, idx) => (
            <div key={v.version} className="border rounded-lg p-3 hover:border-brand/40 hover:shadow-sm transition group">
              <div className="flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">v{v.version}</span>
                    {idx === 0 && <span className="text-[9px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded bg-brand/10 text-brand">Current</span>}
                    <span className={`text-[9px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded ${
                      v.status === "published" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                    }`}>{v.status}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5">{new Date(v.savedAt).toLocaleString()}</p>
                </div>
                <button
                  onClick={() => restore(v.version)}
                  disabled={idx === 0}
                  className="inline-flex items-center gap-1 text-xs px-2 py-1 rounded border hover:bg-secondary disabled:opacity-40 disabled:cursor-not-allowed"
                  title="Restore this version"
                >
                  <RotateCcw className="h-3 w-3" /> Restore
                </button>
              </div>
            </div>
          ))}
        </div>
        <footer className="px-4 py-3 border-t text-[11px] text-muted-foreground">
          Last {items.length} version{items.length === 1 ? "" : "s"} kept. Restoring creates a new version.
        </footer>
      </aside>
    </>
  );
}
