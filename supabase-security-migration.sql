-- ══════════════════════════════════════════════════════════════════════════
--  OUTLAWS SYNDICATE — Permisos y columna de recordatorios
--  Ejecutar en: Supabase Dashboard > SQL Editor > New Query. Se puede repetir.
--  La web usa la clave de servicio, que no necesita políticas: sin ellas, la
--  clave pública no puede leer ni escribir nada.
-- ══════════════════════════════════════════════════════════════════════════
BEGIN;

ALTER TABLE known_events ADD COLUMN IF NOT EXISTS reminded BOOLEAN NOT NULL DEFAULT false;

DO $$
DECLARE t TEXT; p RECORD;
BEGIN
  FOREACH t IN ARRAY ARRAY['inventory', 'items_library', 'import_meta', 'push_subscriptions', 'known_events']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon, authenticated', t);
    FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = t
    LOOP
      EXECUTE format('DROP POLICY %I ON public.%I', p.policyname, t);
    END LOOP;
  END LOOP;
END $$;

COMMIT;
