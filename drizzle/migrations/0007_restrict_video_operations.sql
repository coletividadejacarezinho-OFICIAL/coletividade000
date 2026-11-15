REVOKE ALL ON TABLE public.roleta_videos FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON TABLE public.roleta_videos TO authenticated;
GRANT ALL ON TABLE public.roleta_videos TO service_role;