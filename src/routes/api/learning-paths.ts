import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/learning-paths")({
  server: {
    handlers: {
      GET: async () => {
        const { listPaths } = await import("@/server/store.server");
        return Response.json({ items: listPaths() });
      },
      POST: async ({ request }) => {
        const { savePath } = await import("@/server/store.server");
        const { validateLearningPath } = await import("@/lib/validateLearningPath");
        const body = await request.json();
        const result = validateLearningPath(body);
        if (!result.valid) {
          return Response.json({ error: "schema_validation_failed", issues: result.errors }, { status: 400 });
        }
        const saved = savePath(body);
        return Response.json(saved, { status: 201 });
      },
    },
  },
});
