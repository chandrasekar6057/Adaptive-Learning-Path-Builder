import { createFileRoute } from "@tanstack/react-router";
import learningPath from "@/data/schemas/learning-path.schema.json";
import availableContent from "@/data/schemas/available-content.schema.json";

const SCHEMAS: Record<string, unknown> = {
  "learning-path": learningPath,
  "available-content": availableContent,
};

export const Route = createFileRoute("/api/schemas/$name")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const key = params.name.replace(/\.json$/, "");
        const schema = SCHEMAS[key];
        if (!schema) return new Response("Schema not found", { status: 404 });
        return new Response(JSON.stringify(schema, null, 2), {
          headers: { "Content-Type": "application/schema+json", "Cache-Control": "public, max-age=300" },
        });
      },
    },
  },
});
