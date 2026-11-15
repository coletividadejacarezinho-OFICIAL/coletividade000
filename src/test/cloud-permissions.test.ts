import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
const schema = readFileSync("drizzle/migrations/0002_individual_google_roleta.sql", "utf8");
const grants = readFileSync("drizzle/migrations/0003_narrow_individual_account_grants.sql", "utf8");
it("limits account video privileges to read, reserve and mark deletion", () => {
  const videoGrants = readFileSync("drizzle/migrations/0007_restrict_video_operations.sql", "utf8");
  expect(videoGrants).toContain("REVOKE ALL ON TABLE public.roleta_videos FROM PUBLIC, anon, authenticated");
  const allowed = videoGrants.match(/GRANT (.+) ON TABLE public.roleta_videos TO authenticated/);
  expect(allowed?.[1]?.split(", ")).toEqual(["SELECT", "INSERT", "UPDATE"]);
});
it("requires a verified Google identity for access", () => {
  expect(schema).toContain("u.email_confirmed_at IS NOT NULL");
  expect(schema).toContain("i.provider='google'");
});
it("copies the legacy document only to its original account", () => {
  expect(schema).toContain("SELECT r.user_id,s.payload,s.revision");
  expect(schema).toContain("WHERE r.role='owner' AND s.id=1");
});
it("Google entry does not consult an authorization list", () => {
  const entry = schema.split("CREATE OR REPLACE FUNCTION public.roleta_enter()")[1]?.split("CREATE OR REPLACE FUNCTION public.roleta_save")[0];
  expect(entry).toContain("jsonb_build_object('allowed',true,'userId',uid,'email',mail)");
  expect(entry).not.toContain("roleta_access");
});
it("revokes legacy shared reads and authorization", () => {
  expect(schema).toContain(
    "REVOKE ALL ON public.roleta_state, public.roleta_access, public.user_roles FROM anon, authenticated",
  );
  expect(schema).toContain("REVOKE ALL ON FUNCTION public.roleta_authorize(text,boolean) FROM PUBLIC, anon, authenticated");
});
it("scopes document reads and revision-checked saves to the caller", () => {
  expect(schema).toContain("USING (user_id = auth.uid() AND public.roleta_can_use())");
  expect(schema).toContain("WHERE user_id=auth.uid() AND revision=expected_revision");
  expect(schema).toContain("GRANT SELECT ON public.roleta_account_state TO authenticated");
});
it("removes default public privileges before granting read-only account access", () => {
  expect(grants).toContain("REVOKE ALL ON public.roleta_account_state FROM PUBLIC, anon, authenticated");
  expect(grants).toContain("GRANT SELECT ON public.roleta_account_state TO authenticated");
  expect(grants).not.toMatch(/GRANT.*(?:INSERT|UPDATE|DELETE).*TO authenticated/);
});
it("scopes new logos by account and old logos by original ownership", () => {
  expect(schema).toContain("(storage.foldername(name))[1]=auth.uid()::text");
  expect(schema).toContain("strpos(name,'/')=0 AND public.roleta_is_owner()");
});
