REVOKE ALL ON public.roleta_account_state FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.roleta_account_state TO authenticated;
GRANT ALL ON public.roleta_account_state TO service_role;