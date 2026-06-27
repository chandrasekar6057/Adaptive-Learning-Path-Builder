import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/components")({
  server: {
    handlers: {
      GET: async () => {
        const { listComponents } = await import("@/server/store.server");
        const items = listComponents();
        return Response.json(
          { items, totalCount: items.length },
          { headers: { Link: '</api/schemas/available-content>; rel="describedby"' } },
        );
      },
      POST: async ({ request }) => {
        const { addComponent } = await import("@/server/store.server");
        const body = await request.json();
        if (!body?.title || !body?.type || !body?.approximateDurationMinutes) {
          return new Response("Invalid component", { status: 400 });
        }
        const saved = addComponent(body);
        return Response.json(saved, { status: 201 });
      },
    },
  },
});
