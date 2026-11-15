import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
const schema = readFileSync("drizzle/migrations/0000_shared_roleta_google_access.sql", "utf8");
const grants = readFileSync("drizzle/migrations/0001_narrow_roleta_api_grants.sql", "utf8");
it("requires a verified Google identity for access", () => {
  expect(schema).toContain("u.email_confirmed_at IS NOT NULL");
  expect(schema).toContain("i.provider='google'");
});
it("serializes the first-owner claim and enforces one owner", () => {
  expect(schema).toContain("pg_advisory_xact_lock(8126001)");
  expect(grants).toContain("CREATE UNIQUE INDEX roleta_single_owner ON public.user_roles(role)");
});
it("only the owner can authorize or remove a Gmail", () => {
  const authorization = schema.split("CREATE FUNCTION public.roleta_authorize")[1];
  expect(authorization).toContain(
    "IF NOT public.roleta_is_owner() THEN RAISE EXCEPTION 'Forbidden'",
  );
  expect(authorization).toContain("Owner cannot be removed");
});
it("blocks direct writes and anonymous reads at the privilege boundary", () => {
  expect(grants).toContain(
    "REVOKE ALL ON public.roleta_state, public.roleta_access, public.user_roles FROM anon, authenticated",
  );
  expect(grants).toContain(
    "GRANT SELECT ON public.roleta_state, public.roleta_access, public.user_roles TO authenticated",
  );
});
