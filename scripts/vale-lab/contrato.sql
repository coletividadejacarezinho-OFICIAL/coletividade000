-- Contrato para laboratório isolado. A migração oficial cabe ao Lovable.
BEGIN;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.roleta_account_state FROM PUBLIC, anon, authenticated;
CREATE OR REPLACE FUNCTION public.roleta_save_v2(expected_revision bigint, new_payload jsonb, operation jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
  account uuid := auth.uid();
  previous jsonb;
  ledger jsonb;
  term integer;
  kind text := operation->>'kind';
  instant timestamptz;
  today date;
  stamp bigint;
  item jsonb;
  position_index integer;
  doc jsonb;
  winner jsonb;
BEGIN
  IF account IS NULL OR public.roleta_can_use() IS NOT TRUE THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF new_payload->>'version' IS DISTINCT FROM '1'
     OR jsonb_typeof(new_payload->'draws') IS DISTINCT FROM 'array'
     OR jsonb_typeof(new_payload->'merchants') IS DISTINCT FROM 'array'
     OR jsonb_typeof(new_payload->'settings') IS DISTINCT FROM 'object'
  THEN RAISE EXCEPTION 'Invalid data'; END IF;
  SELECT payload INTO previous FROM public.roleta_account_state
    WHERE user_id=account AND revision=expected_revision FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Conflict'; END IF;
  instant := clock_timestamp();
  stamp := floor(extract(epoch FROM instant)*1000)::bigint;
  today := (instant AT TIME ZONE 'America/Sao_Paulo')::date;
  ledger := coalesce(previous->'vouchers','[]'::jsonb);
  term := coalesce((previous->>'voucherDays')::integer,7);
  doc := new_payload - 'vouchers' - 'voucherDays';
  IF operation IS NULL THEN
    -- Old clients never own the voucher fields.
    NULL;
  ELSIF kind='days' THEN
    term := (operation->>'days')::integer;
  ELSIF kind='issue' THEN
    item := operation->'voucher';
    SELECT d->'winners'->0 INTO STRICT winner FROM jsonb_array_elements(doc->'draws') d
      WHERE d->>'id'=operation->>'drawId';
    IF jsonb_typeof(item->'winnerId') IS DISTINCT FROM 'string'
       OR jsonb_typeof(winner->'name') IS DISTINCT FROM 'string'
       OR jsonb_typeof(item->'address') IS DISTINCT FROM 'string'
       OR jsonb_typeof(item->'shop') IS DISTINCT FROM 'string'
       OR jsonb_typeof(item->'prize') IS DISTINCT FROM 'string'
       OR coalesce(item->>'code','') !~ '^[A-HJ-NP-Z2-9]{4}(-[A-HJ-NP-Z2-9]{4}){3}$'
       OR coalesce(item->>'winnerId','')='' OR item->>'winnerId' IS DISTINCT FROM winner->>'id'
       OR item->>'name' IS DISTINCT FROM winner->>'name'
       OR coalesce(trim(item->>'prize'),'')=''
       OR EXISTS(SELECT 1 FROM jsonb_array_elements(ledger) x WHERE x->>'code'=item->>'code'
                   OR x->>'winnerId'=item->>'winnerId')
    THEN RAISE EXCEPTION 'Invalid voucher'; END IF;
    item := jsonb_build_object('code',item->>'code','winnerId',item->>'winnerId',
      'name',winner->>'name','shop',item->>'shop','address',item->>'address','prize',item->>'prize',
      'issued',stamp,'until',to_char(today+term,'YYYY-MM-DD'));
    ledger := jsonb_build_array(item) || ledger;
  ELSIF kind='close' THEN
    SELECT value,(ordinality-1)::integer INTO STRICT item,position_index
      FROM jsonb_array_elements(ledger) WITH ORDINALITY WHERE value->>'code'=operation->>'code';
    IF item ? 'closed' OR (item->>'until')::date IS NULL OR (item->>'until')::date < today
       OR coalesce(operation->>'action','') NOT IN ('Utilizado','Cancelado')
    THEN RAISE EXCEPTION 'Voucher unavailable'; END IF;
    ledger := jsonb_set(ledger,ARRAY[position_index::text,'closed'],
      jsonb_build_object('action',operation->>'action','at',stamp));
  ELSE RAISE EXCEPTION 'Invalid operation';
  END IF;
  IF term IS NULL OR term NOT IN (1,3,7,15,30,60,90) THEN RAISE EXCEPTION 'Invalid term'; END IF;
  doc := doc || jsonb_build_object('vouchers',ledger,'voucherDays',term);
  UPDATE public.roleta_account_state SET payload=doc,revision=revision+1 WHERE user_id=account;
  RETURN jsonb_build_object('revision',expected_revision+1,'vouchers',ledger,'voucherDays',term);
END $$;
CREATE OR REPLACE FUNCTION public.roleta_save(expected_revision bigint,new_payload jsonb)
RETURNS bigint LANGUAGE sql SECURITY DEFINER SET search_path = pg_catalog AS $$
 SELECT (public.roleta_save_v2(expected_revision,new_payload,NULL)->>'revision')::bigint
$$;
REVOKE ALL ON FUNCTION public.roleta_save_v2(bigint,jsonb,jsonb),public.roleta_save(bigint,jsonb) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.roleta_save_v2(bigint,jsonb,jsonb),public.roleta_save(bigint,jsonb) TO authenticated;
COMMIT;
