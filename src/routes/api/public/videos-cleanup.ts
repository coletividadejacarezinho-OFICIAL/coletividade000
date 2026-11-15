import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
export const Route = createFileRoute("/api/public/videos-cleanup")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const rejected = await authenticateCronRequest(request);
        if (rejected) return rejected;
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const cutoff = new Date().toISOString();
        const { data, error } = await supabaseAdmin
          .from("roleta_videos")
          .select("id,storage_path")
          .or(`expires_at.lte.${cutoff},deleted_at.not.is.null`)
          .limit(500);
        if (error) return new Response("Cleanup unavailable", { status: 503 });
        if (!data.length) return Response.json({ removed: 0 });
        const { error: fileError } = await supabaseAdmin.storage
          .from("draw-videos")
          .remove(data.map((v) => v.storage_path));
        if (fileError) return new Response("Cleanup retry required", { status: 503 });
        const { error: rowError } = await supabaseAdmin
          .from("roleta_videos")
          .delete()
          .in(
            "id",
            data.map((v) => v.id),
          );
        if (rowError) return new Response("Cleanup retry required", { status: 503 });
        return Response.json({ removed: data.length });
      },
    },
  },
});
