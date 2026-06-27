import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/learning-paths/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { getPath } = await import("@/server/store.server");
        const path = getPath(params.id);
        if (!path) return new Response("Not found", { status: 404 });
        return Response.json(path);
      },
      PUT: async ({ params, request }) => {
        const { savePath } = await import("@/server/store.server");
        const { validateLearningPath } = await import("@/lib/validateLearningPath");
        const body = await request.json();
        const payload = { ...body, id: params.id };
        const result = validateLearningPath(payload);
        if (!result.valid) {
          return Response.json({ error: "schema_validation_failed", issues: result.errors }, { status: 400 });
        }
        const saved = savePath(payload);
        return Response.json(saved);
      },
    },
  },
});
