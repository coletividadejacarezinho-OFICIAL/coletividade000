CREATE TABLE public.roleta_account_state (user_id uuid PRIMARY KEY, payload jsonb, revision bigint NOT NULL DEFAULT 0);
GRANT SELECT ON public.roleta_account_state TO authenticated;
GRANT ALL ON public.roleta_account_state TO service_role;
ALTER TABLE public.roleta_account_state ENABLE ROW LEVEL SECURITY;
CREATE OR REPLACE FUNCTION public.roleta_can_use() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS(SELECT 1 FROM auth.users u WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL AND EXISTS(SELECT 1 FROM auth.identities i WHERE i.user_id=u.id AND i.provider='google')) $$;
CREATE POLICY own_account_read ON public.roleta_account_state FOR SELECT TO authenticated USING (user_id = auth.uid() AND public.roleta_can_use());
INSERT INTO public.roleta_account_state(user_id,payload,revision) SELECT r.user_id,s.payload,s.revision FROM public.user_roles r CROSS JOIN public.roleta_state s WHERE r.role='owner' AND s.id=1 ON CONFLICT (user_id) DO NOTHING;
REVOKE ALL ON public.roleta_state, public.roleta_access, public.user_roles FROM anon, authenticated;
REVOKE ALL ON FUNCTION public.roleta_authorize(text,boolean) FROM PUBLIC, anon, authenticated;
COMMENT ON TABLE public.roleta_state IS 'DEPRECATED: preserved legacy document; replaced by roleta_account_state';
COMMENT ON TABLE public.roleta_access IS 'DEPRECATED: Google accounts no longer require authorization';
COMMENT ON TABLE public.user_roles IS 'DEPRECATED: retained only to identify the original account for legacy logos';
CREATE OR REPLACE FUNCTION public.roleta_enter() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); mail text;
BEGIN
IF NOT public.roleta_can_use() THEN RAISE EXCEPTION 'Google account required'; END IF;
SELECT lower(email) INTO mail FROM auth.users WHERE id=uid;
INSERT INTO public.roleta_account_state(user_id) VALUES(uid) ON CONFLICT DO NOTHING;
RETURN jsonb_build_object('allowed',true,'userId',uid,'email',mail);
END $$;
CREATE OR REPLACE FUNCTION public.roleta_save(expected_revision bigint, new_payload jsonb) RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE next_revision bigint;
BEGIN
IF NOT public.roleta_can_use() THEN RAISE EXCEPTION 'Forbidden'; END IF;
IF new_payload IS NULL OR (new_payload->>'version') IS DISTINCT FROM '1' OR jsonb_typeof(new_payload->'draws') IS DISTINCT FROM 'array' OR jsonb_typeof(new_payload->'merchants') IS DISTINCT FROM 'array' OR jsonb_typeof(new_payload->'settings') IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'Invalid data'; END IF;
UPDATE public.roleta_account_state SET payload=new_payload, revision=revision+1 WHERE user_id=auth.uid() AND revision=expected_revision RETURNING revision INTO next_revision;
IF next_revision IS NULL THEN RAISE EXCEPTION 'Conflict'; END IF;
RETURN next_revision;
END $$;
REVOKE ALL ON FUNCTION public.roleta_enter(), public.roleta_save(bigint,jsonb), public.roleta_can_use() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.roleta_enter(), public.roleta_save(bigint,jsonb), public.roleta_can_use() TO authenticated;
DROP POLICY roleta_logo_read ON storage.objects;
DROP POLICY roleta_logo_insert ON storage.objects;
DROP POLICY roleta_logo_delete ON storage.objects;
CREATE POLICY roleta_logo_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id='merchant-logos' AND public.roleta_can_use() AND ((storage.foldername(name))[1]=auth.uid()::text OR (strpos(name,'/')=0 AND public.roleta_is_owner())));
CREATE POLICY roleta_logo_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='merchant-logos' AND public.roleta_can_use() AND (storage.foldername(name))[1]=auth.uid()::text);
CREATE POLICY roleta_logo_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id='merchant-logos' AND public.roleta_can_use() AND ((storage.foldername(name))[1]=auth.uid()::text OR (strpos(name,'/')=0 AND public.roleta_is_owner())));