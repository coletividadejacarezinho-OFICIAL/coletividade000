REVOKE ALL ON public.roleta_state, public.roleta_access, public.user_roles FROM anon, authenticated;
GRANT SELECT ON public.roleta_state, public.roleta_access, public.user_roles TO authenticated;
GRANT ALL ON public.roleta_state, public.roleta_access, public.user_roles TO service_role;
CREATE UNIQUE INDEX roleta_single_owner ON public.user_roles(role);