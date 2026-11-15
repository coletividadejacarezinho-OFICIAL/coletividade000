CREATE TABLE public.user_roles (user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY, role text NOT NULL CHECK (role = 'owner'));
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_role ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE TABLE public.roleta_access (email text PRIMARY KEY, CHECK (email = lower(trim(email))));
GRANT SELECT ON public.roleta_access TO authenticated;
GRANT ALL ON public.roleta_access TO service_role;
ALTER TABLE public.roleta_access ENABLE ROW LEVEL SECURITY;
CREATE TABLE public.roleta_state (id integer PRIMARY KEY CHECK (id = 1), payload jsonb, revision bigint NOT NULL DEFAULT 0);
GRANT SELECT ON public.roleta_state TO authenticated;
GRANT ALL ON public.roleta_state TO service_role;
ALTER TABLE public.roleta_state ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.roleta_is_owner() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'owner') $$;
CREATE FUNCTION public.roleta_can_use() RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$ SELECT EXISTS(SELECT 1 FROM auth.users u WHERE u.id = auth.uid() AND u.email_confirmed_at IS NOT NULL AND EXISTS(SELECT 1 FROM auth.identities i WHERE i.user_id=u.id AND i.provider='google') AND (EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=u.id AND r.role='owner') OR EXISTS(SELECT 1 FROM public.roleta_access a WHERE a.email=lower(u.email)))) $$;
REVOKE ALL ON FUNCTION public.roleta_is_owner(), public.roleta_can_use() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.roleta_is_owner(), public.roleta_can_use() TO authenticated;
CREATE POLICY owner_access_list ON public.roleta_access FOR SELECT TO authenticated USING (public.roleta_is_owner());
CREATE POLICY member_read_state ON public.roleta_state FOR SELECT TO authenticated USING (public.roleta_can_use());
CREATE FUNCTION public.roleta_enter() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE uid uuid := auth.uid(); mail text; owner_flag boolean;
BEGIN
SELECT lower(u.email) INTO mail FROM auth.users u WHERE u.id=uid AND u.email_confirmed_at IS NOT NULL AND EXISTS(SELECT 1 FROM auth.identities i WHERE i.user_id=u.id AND i.provider='google');
IF mail IS NULL THEN RAISE EXCEPTION 'Google account required'; END IF;
PERFORM pg_advisory_xact_lock(8126001);
IF NOT EXISTS(SELECT 1 FROM public.user_roles WHERE role='owner') THEN
INSERT INTO public.user_roles(user_id,role) VALUES(uid,'owner');
INSERT INTO public.roleta_state(id) VALUES(1) ON CONFLICT DO NOTHING;
END IF;
owner_flag := public.roleta_is_owner();
RETURN jsonb_build_object('allowed',public.roleta_can_use(),'owner',owner_flag,'email',mail);
END $$;
CREATE FUNCTION public.roleta_save(expected_revision bigint, new_payload jsonb) RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE next_revision bigint;
BEGIN
IF NOT public.roleta_can_use() THEN RAISE EXCEPTION 'Forbidden'; END IF;
IF new_payload->>'version' <> '1' OR jsonb_typeof(new_payload->'draws') <> 'array' OR jsonb_typeof(new_payload->'merchants') <> 'array' OR jsonb_typeof(new_payload->'settings') <> 'object' THEN RAISE EXCEPTION 'Invalid data'; END IF;
UPDATE public.roleta_state SET payload=new_payload, revision=revision+1 WHERE id=1 AND revision=expected_revision AND (payload IS NOT NULL OR public.roleta_is_owner()) RETURNING revision INTO next_revision;
IF next_revision IS NULL THEN RAISE EXCEPTION 'Conflict'; END IF;
RETURN next_revision;
END $$;
CREATE FUNCTION public.roleta_authorize(target_email text, remove_access boolean DEFAULT false) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE mail text := lower(trim(target_email));
BEGIN
IF NOT public.roleta_is_owner() THEN RAISE EXCEPTION 'Forbidden'; END IF;
IF mail !~ '^[a-z0-9.!#$%&''*+/=?^_`{|}~-]+@gmail[.]com$' THEN RAISE EXCEPTION 'Invalid Gmail'; END IF;
IF EXISTS(SELECT 1 FROM auth.users WHERE id=auth.uid() AND lower(email)=mail) THEN RAISE EXCEPTION 'Owner cannot be removed'; END IF;
IF remove_access THEN DELETE FROM public.roleta_access WHERE email=mail; ELSE INSERT INTO public.roleta_access(email) VALUES(mail) ON CONFLICT DO NOTHING; END IF;
END $$;
REVOKE ALL ON FUNCTION public.roleta_enter(), public.roleta_save(bigint,jsonb), public.roleta_authorize(text,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.roleta_enter(), public.roleta_save(bigint,jsonb), public.roleta_authorize(text,boolean) TO authenticated;
CREATE POLICY roleta_logo_read ON storage.objects FOR SELECT TO authenticated USING (bucket_id='merchant-logos' AND public.roleta_can_use());
CREATE POLICY roleta_logo_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id='merchant-logos' AND public.roleta_can_use());
CREATE POLICY roleta_logo_delete ON storage.objects FOR DELETE TO authenticated USING (bucket_id='merchant-logos' AND public.roleta_can_use());