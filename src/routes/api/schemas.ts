import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/schemas")({
  server: {
    handlers: {
      GET: async () =>
        Response.json({
          items: [
            { name: "available-content", url: "/api/schemas/available-content", title: "Available Content API Response" },
            { name: "learning-path", url: "/api/schemas/learning-path", title: "Learning Path Save Payload" },
          ],
        }),
    },
  },
});
