import { expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  rows: [] as { id: string; storage_path: string }[],
  remove: vi.fn(),
  erase: vi.fn(),
}));
vi.mock("@/integrations/supabase/cron-auth", () => ({ authenticateCronRequest: mocks.auth }));
vi.mock("@/integrations/supabase/client.server", () => ({
  supabaseAdmin: {
    from: (table: string) => {
      if (table !== "roleta_videos") throw new Error("Touched draw table");
      return {
        select: () => ({ or: () => ({ limit: async () => ({ data: mocks.rows, error: null }) }) }),
        delete: () => ({ in: mocks.erase }),
      };
    },
    storage: { from: () => ({ remove: mocks.remove }) },
  },
}));
import { Route } from "@/routes/api/public/videos-cleanup";
const handler = () => {
  const handlers = Route.options.server?.handlers;
  if (typeof handlers === "function" || !handlers?.POST) throw new Error("Missing handler");
  return handlers.POST;
};
it("rejects unauthenticated cleanup before any privileged operation", async () => {
  mocks.auth.mockResolvedValue(new Response("Unauthorized", { status: 401 }));
  const post = handler();
  if (typeof post !== "function") throw new Error("Missing POST");
  const response = await post({
    request: new Request("http://localhost/api/public/videos-cleanup", { method: "POST" }),
  } as never);
  if (!(response instanceof Response)) throw new Error("Expected response");
  expect(response.status).toBe(401);
  expect(mocks.remove).not.toHaveBeenCalled();
});
it("removes video files before deleting only their metadata", async () => {
  mocks.auth.mockResolvedValue(null);
  mocks.rows = [{ id: "v", storage_path: "a/v.mp4" }];
  mocks.remove.mockResolvedValue({ error: null });
  mocks.erase.mockResolvedValue({ error: null });
  const post = handler();
  if (typeof post !== "function") throw new Error("Missing POST");
  const response = await post({
    request: new Request("http://localhost/api/public/videos-cleanup", { method: "POST" }),
  } as never);
  if (!(response instanceof Response)) throw new Error("Expected response");
  expect(response.status).toBe(200);
  expect(mocks.remove).toHaveBeenCalledWith(["a/v.mp4"]);
  expect(mocks.erase).toHaveBeenCalledWith("id", ["v"]);
  expect(mocks.remove.mock.invocationCallOrder[0]).toBeLessThan(
    mocks.erase.mock.invocationCallOrder[0] ?? 0,
  );
});
