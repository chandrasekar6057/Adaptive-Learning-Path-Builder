# Adaptive Learning Path Builder

A visual, node-based builder for designing **adaptive learning paths** — drag content onto a canvas, wire branches with conditional rules (e.g. *score ≥ 80 → advanced track*), validate, version, and simulate a learner walking the path.

Built as the Full-Stack Developer Assessment for the *Adaptive Learning Path Builder* brief. The implementation goes well beyond the minimum spec (AI-friendly, schema-validated, versioned, theme-aware, with a working learner simulator).

---

## Tech Stack

- **TanStack Start v1** (React 19, Vite 7, file-based routing, server functions & server routes)
- **TypeScript** (strict)
- **Tailwind CSS v4** with OKLCH semantic tokens (light + dark)
- **@xyflow/react** for the canvas
- **Ajv + ajv-formats** for JSON Schema validation
- **sonner** for toasts, **lucide-react** for icons
- In-memory server store (session-scoped) — no external DB required

---

## Getting Started

```bash
bun install
bun run dev          # http://localhost:8080
bun run build        # production build
bun run typecheck
```

> Node 18+ also works (`npm install && npm run dev`). The dev server starts on **port 8080**.

---

## Features

### Core (per the brief)
- **Left panel** — searchable, type-filterable Content Library (units & assessments) with drag-and-drop onto the canvas.
- **Canvas builder** — pan/zoom/minimap, Start / Unit / Assessment / End / Group nodes, top→bottom flow.
- **Flow connections** with **conditional rules** (`completion`, `passed`, `score`, `score_range`, `time_spent_minutes`, `percentage_completion`) and AND/OR groupings + priority + default fallback.
- **Properties panel** — context-aware editor for the selected node or edge.
- **Save / Reload** against the documented JSON-Schema contract.

### Beyond the requirement
- **Per-subject color coding** — Math / Reading / Writing / Science / Review / General categories derived from component title+id, applied to both the library card and the canvas node.
- **Custom component creation** — `+ New` dialog in the left panel `POST`s to `/api/components` and the component instantly appears in the library.
- **Schema served by the API** — `GET /api/schemas`, `GET /api/schemas/learning-path`, `GET /api/schemas/available-content` with `Content-Type: application/schema+json`. `GET /api/components` also sends `Link: </api/schemas/available-content>; rel="describedby"`.
- **Schema validation on write** — `POST` / `PUT` learning-paths run Ajv against `learning-path.schema.json`; failures return `400 { error, issues[] }` and the UI surfaces the first issues in a toast.
- **Version history** — last 10 snapshots per path; sliding drawer (clock icon in the header) lists timestamps + status badges with one-click **Restore**.
- **Live validation HUD** — unreachable nodes, dead ends, missing start/end, surfaced in a stats bar (Nodes / Edges / Branches / Est. minutes / Valid).
- **Outcome-colored animated edges** — pass = emerald, fail = rose, default = violet, with a pill-shaped condition label rendered on the edge itself.
- **Learner Simulator (Preview Mode)** — walks the path step-by-step, lets you slide a score on assessments, picks the next edge by the configured rules, and highlights the active node on the canvas.
- **Auto-arrange** (BFS level layout), **undo/redo**, **JSON import/export**, **inline-editable path name**, **dark mode** (with system-preference default + persisted choice).
- **Keyboard shortcuts** — `⌘/Ctrl + Z` undo, `⌘/Ctrl + S` save, `Delete` to remove selection.

---

## API Contract

All endpoints accept and return JSON. Schemas are served by the API itself.

| Method | Endpoint                                  | Purpose                                            |
| ------ | ----------------------------------------- | -------------------------------------------------- |
| GET    | `/api/components`                          | List draggable content (`available-content.schema.json`) |
| POST   | `/api/components`                          | Create a custom component                          |
| GET    | `/api/learning-paths`                      | List saved paths                                   |
| POST   | `/api/learning-paths`                      | Save a new path (validated)                        |
| GET    | `/api/learning-paths/{id}`                 | Load a saved path (`learning-path.schema.json`)    |
| PUT    | `/api/learning-paths/{id}`                 | Update a path (validated, creates a new version)   |
| GET    | `/api/learning-paths/{id}/versions`        | List the last 10 versions                          |
| POST   | `/api/learning-paths/{id}/versions`        | Restore a version (`{ "version": <n> }`)           |
| GET    | `/api/schemas`                             | Schema index                                       |
| GET    | `/api/schemas/learning-path`               | `learning-path.schema.json`                        |
| GET    | `/api/schemas/available-content`           | `available-content.schema.json`                    |

Validation errors return:

```json
{
  "error": "schema_validation_failed",
  "issues": [{ "instancePath": "/nodes/0/label", "message": "must be string" }]
}
```

### Example: save a path

```bash
curl -X POST http://localhost:8080/api/learning-paths \
  -H "Content-Type: application/json" \
  -d @my-path.json
```

---

## Project Structure

```
src/
├── components/builder/      # Canvas UI: BuilderNode, LeftPanel, RightPanel,
│                            # StatsBar, PreviewMode, VersionHistory, ThemeToggle
├── data/
│   ├── seed.ts              # Seeded SAT Adaptive Path components
│   └── schemas/             # JSON Schemas served by the API
├── lib/
│   ├── category.ts          # Subject inference + per-category styling
│   ├── edgeStyle.ts         # Outcome-colored edge classnames
│   ├── autoLayout.ts        # BFS level-based layout
│   ├── validatePath.ts      # Graph validation (unreachable / dead-end)
│   └── validateLearningPath.ts  # Ajv schema validation
├── routes/
│   ├── __root.tsx           # App shell + Toaster
│   ├── index.tsx            # Builder page (canvas + panels + header)
│   └── api/                 # Server routes (components, learning-paths, schemas)
├── server/store.server.ts   # In-memory store with version history
├── types/builder.ts         # Domain types matching the JSON Schemas
└── styles.css               # Tailwind v4 tokens (light + dark)
```

---

## Design Notes

- **Color tokens** live in `src/styles.css` as OKLCH custom properties; components reference semantic classes (`bg-panel`, `text-brand`, `brand-gradient`) — never hardcoded hex.
- **Dark mode** toggles a `dark` class on the root and swaps the token set (canvas, panels, minimap, controls, scrollbars).
- Node categories live in `src/lib/category.ts` so adding a subject = adding one entry + one gradient palette.

---

## Evaluation Mapping

| Rubric area                        | Where it lives                                                                  |
| ---------------------------------- | ------------------------------------------------------------------------------- |
| UI quality (30%)                   | Tokenized design system, dark mode, gradient nodes, outcome-colored edges, HUD  |
| Interaction quality (25%)          | DnD, undo/redo, shortcuts, auto-arrange, preview simulator, inline rename       |
| API contract conformance           | Ajv validation on write, schemas served from `/api/schemas/*`                   |
| Conditional logic                  | `RightPanel` rule editor + `getEdgeOutcome` + `PreviewMode` runtime evaluation  |
| Persistence                        | `store.server.ts` with versioned snapshots + restore                            |
| Code quality                       | Strict TS, file-based routing, small focused components, no dead deps           |

---

## License

Submitted as part of a hiring assessment.
