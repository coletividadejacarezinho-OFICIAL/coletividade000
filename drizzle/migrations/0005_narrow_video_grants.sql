REVOKE ALL ON public.roleta_videos FROM anon, PUBLIC;
REVOKE DELETE ON public.roleta_videos FROM authenticated;
GRANT SELECT, INSERT, UPDATE ON public.roleta_videos TO authenticated;
GRANT ALL ON public.roleta_videos TO service_role;