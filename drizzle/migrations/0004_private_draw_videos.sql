CREATE TABLE public.roleta_videos (
 id uuid PRIMARY KEY,
 user_id uuid NOT NULL,
 draw_id text NOT NULL,
 draw_title text NOT NULL,
 winner_name text,
 prize text NOT NULL DEFAULT '',
 recorded_at timestamptz NOT NULL,
 expires_at timestamptz NOT NULL,
 duration_seconds double precision NOT NULL CHECK(duration_seconds >= 0),
 size_bytes bigint NOT NULL CHECK(size_bytes > 0 AND size_bytes <= 524288000),
 mime_type text NOT NULL CHECK(mime_type IN ('video/mp4','video/webm')),
 file_name text NOT NULL,
 storage_path text NOT NULL UNIQUE,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','ready')),
 deleted_at timestamptz
);
GRANT SELECT, INSERT, UPDATE ON public.roleta_videos TO authenticated;
GRANT ALL ON public.roleta_videos TO service_role;
ALTER TABLE public.roleta_videos ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.roleta_video_guard() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
 IF TG_OP='INSERT' THEN
  IF NEW.recorded_at > now() + interval '5 minutes' OR NEW.recorded_at <= now() - interval '7 days' THEN RAISE EXCEPTION 'Invalid recording date'; END IF;
  NEW.expires_at := NEW.recorded_at + interval '7 days';
  NEW.storage_path := NEW.user_id::text || '/' || NEW.id::text || CASE WHEN NEW.mime_type='video/mp4' THEN '.mp4' ELSE '.webm' END;
  NEW.status := 'pending'; NEW.deleted_at := NULL;
 ELSE
  IF (to_jsonb(NEW) - 'deleted_at' - 'status') IS DISTINCT FROM (to_jsonb(OLD) - 'deleted_at' - 'status') THEN RAISE EXCEPTION 'Immutable video metadata'; END IF;
  IF OLD.deleted_at IS NOT NULL THEN NEW.deleted_at := OLD.deleted_at; END IF;
  IF NEW.deleted_at IS NOT NULL THEN NEW.deleted_at := coalesce(OLD.deleted_at, now()); END IF;
  IF NEW.status='ready' AND OLD.status='pending' AND NOT EXISTS(SELECT 1 FROM storage.objects WHERE bucket_id='draw-videos' AND name=OLD.storage_path) THEN RAISE EXCEPTION 'Video not uploaded'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER roleta_video_guard BEFORE INSERT OR UPDATE ON public.roleta_videos FOR EACH ROW EXECUTE FUNCTION public.roleta_video_guard();
CREATE POLICY own_video_read ON public.roleta_videos FOR SELECT TO authenticated USING(user_id=auth.uid() AND public.roleta_can_use());
CREATE POLICY own_video_insert ON public.roleta_videos FOR INSERT TO authenticated WITH CHECK(user_id=auth.uid() AND public.roleta_can_use());
CREATE POLICY own_video_update ON public.roleta_videos FOR UPDATE TO authenticated USING(user_id=auth.uid() AND public.roleta_can_use()) WITH CHECK(user_id=auth.uid() AND public.roleta_can_use());
CREATE INDEX roleta_video_expiry ON public.roleta_videos(expires_at);
CREATE INDEX roleta_video_account ON public.roleta_videos(user_id, recorded_at DESC);
CREATE POLICY own_video_file_read ON storage.objects FOR SELECT TO authenticated USING(bucket_id='draw-videos' AND (storage.foldername(name))[1]=auth.uid()::text AND EXISTS(SELECT 1 FROM public.roleta_videos v WHERE v.storage_path=name AND v.user_id=auth.uid() AND v.expires_at>now() AND v.deleted_at IS NULL));
CREATE POLICY own_video_file_insert ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id='draw-videos' AND (storage.foldername(name))[1]=auth.uid()::text AND public.roleta_can_use() AND EXISTS(SELECT 1 FROM public.roleta_videos v WHERE v.storage_path=name AND v.user_id=auth.uid() AND v.status='pending' AND v.expires_at>now() AND v.deleted_at IS NULL));
CREATE POLICY own_video_file_delete ON storage.objects FOR DELETE TO authenticated USING(bucket_id='draw-videos' AND (storage.foldername(name))[1]=auth.uid()::text AND public.roleta_can_use());