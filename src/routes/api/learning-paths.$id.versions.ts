import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/learning-paths/$id/versions")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { listVersions } = await import("@/server/store.server");
        return Response.json({ items: listVersions(params.id) });
      },
      POST: async ({ params, request }) => {
        const { restoreVersion } = await import("@/server/store.server");
        const { version } = await request.json();
        if (typeof version !== "number") {
          return Response.json({ error: "version_required" }, { status: 400 });
        }
        const restored = restoreVersion(params.id, version);
        if (!restored) return new Response("Version not found", { status: 404 });
        return Response.json(restored);
      },
    },
  },
});
