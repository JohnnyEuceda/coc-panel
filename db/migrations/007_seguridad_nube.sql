-- =============================================================================
-- COC Panel · Migración 007 · Seguridad para la nube (Supabase)
--
-- Supabase publica por defecto las tablas de "public" en su Data API
-- (con los roles anon/authenticated). COC Panel NO usa esa API: todo pasa por
-- nuestra API con sesión, permisos y RLS. Esta migración:
--   1. Activa RLS en las tablas que aún no lo tenían (usuarios, sesiones,
--      roles, centros, catálogos fijos…), con una política SOLO para coc_app.
--      Cualquier otro rol que no sea el dueño (p. ej. anon) no ve nada.
--   2. Quita a anon/authenticated todo permiso sobre nuestras tablas,
--      secuencias y funciones (si esos roles existen; en Docker local no).
-- =============================================================================

-- El rol de la API se crea aquí (sin login) para poder nombrarlo en las
-- políticas; al arrancar, la API le pone LOGIN y contraseña.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'coc_app') THEN
        CREATE ROLE coc_app;
    END IF;
END $$;

-- 1. RLS en todas las tablas de public que no lo tengan
DO $$
DECLARE t TEXT;
BEGIN
    FOR t IN
        SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
        WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity
    LOOP
        EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
        EXECUTE format('CREATE POLICY p_api ON %I TO coc_app USING (true) WITH CHECK (true)', t);
    END LOOP;
END $$;

-- 2. Sin acceso para los roles de la Data API de Supabase
DO $$
DECLARE r TEXT;
BEGIN
    FOREACH r IN ARRAY ARRAY['anon', 'authenticated'] LOOP
        IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) THEN
            EXECUTE format('REVOKE ALL ON ALL TABLES IN SCHEMA public FROM %I', r);
            EXECUTE format('REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM %I', r);
            EXECUTE format('REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM %I', r);
            EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM %I', r);
            EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM %I', r);
            EXECUTE format('ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM %I', r);
        END IF;
    END LOOP;
END $$;
