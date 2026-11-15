CREATE OR REPLACE FUNCTION public.roleta_logo_unused(file_path text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public
AS $$ SELECT NOT EXISTS (SELECT 1 FROM public.roleta_account_state s CROSS JOIN LATERAL jsonb_array_elements(coalesce(s.payload->'merchants','[]'::jsonb)) m WHERE m->>'logo' = 'storage:' || file_path) $$;
REVOKE ALL ON FUNCTION public.roleta_logo_unused(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.roleta_logo_unused(text) TO authenticated, service_role;
DROP POLICY IF EXISTS roleta_logo_delete ON storage.objects;
CREATE POLICY roleta_logo_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id='merchant-logos' AND public.roleta_can_use() AND ((storage.foldername(name))[1]=auth.uid()::text OR (strpos(name,'/')=0 AND public.roleta_is_owner())) AND public.roleta_logo_unused(name));
REVOKE ALL ON FUNCTION public.roleta_authorize(text, boolean) FROM PUBLIC, anon, authenticated;
COMMENT ON FUNCTION public.roleta_authorize(text, boolean) IS 'DEPRECATED: individual Google accounts have no invitation or authorization feature.';
COMMENT ON TABLE public.roleta_access IS 'DEPRECATED: individual Google accounts do not use Gmail authorization lists; historical data is preserved.';
COMMENT ON TABLE public.roleta_state IS 'DEPRECATED: replaced by per-account roleta_account_state; historical data is preserved.';
COMMENT ON FUNCTION public.roleta_is_owner() IS 'Legacy logo ownership only; never used for app access or invitations.';