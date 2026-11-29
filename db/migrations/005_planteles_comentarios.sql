-- =============================================================================
-- COC Panel · Migración 005 · Planteles completos, tipos editables y comentarios
-- Fecha: 2026-11-29
-- -----------------------------------------------------------------------------
--  * Tipos de plantel y de unidad editables desde la interfaz: el código pasa a
--    ser opcional y el nombre único.
--  * Plantel: enlace del mapa y comentarios (latitud/longitud ya existían).
--  * Empresa: comentarios.
--  * Viaje: comentarios históricos (N por viaje, solo se agregan).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Tipos de plantel (tabla tipo_ubicacion)
-- ---------------------------------------------------------------------------
ALTER TABLE tipo_ubicacion ALTER COLUMN codigo DROP NOT NULL;
ALTER TABLE tipo_ubicacion ADD CONSTRAINT uq_tipo_ubicacion_nombre UNIQUE (nombre);
ALTER TABLE tipo_ubicacion ADD CONSTRAINT ck_tipo_ubicacion_nombre CHECK (length(trim(nombre)) > 0);

-- Tipos base pedidos por el COC (si ya existen por código, se renombran).
INSERT INTO tipo_ubicacion (codigo, nombre) VALUES
    ('GRANJA',  'Granja'),
    ('CD',      'CD (Centro de Distribución)'),
    ('PLANTA',  'Planta'),
    ('CLIENTE', 'Cliente'),
    ('BODEGA',  'Bodega externa'),
    ('OPL',     'OPL (Operador Logístico)')
ON CONFLICT (codigo) DO UPDATE SET nombre = EXCLUDED.nombre;

-- Clasifica los planteles existentes sin tipo según su nombre (los que no
-- coincidan quedan sin tipo y se eligen al editarlos).
UPDATE ubicacion u
   SET tipo_ubicacion_id = t.id
  FROM tipo_ubicacion t
 WHERE u.tipo_ubicacion_id IS NULL
   AND t.codigo = CASE
         WHEN u.nombre ILIKE 'granja%' OR u.nombre ILIKE 'reproductora%' THEN 'GRANJA'
         WHEN u.nombre ILIKE 'planta%' OR u.nombre ILIKE 'incubadora%'   THEN 'PLANTA'
         WHEN u.nombre ILIKE 'distribuidora%' OR u.nombre ILIKE 'cd %'   THEN 'CD'
         WHEN u.nombre ILIKE 'bodega%'                                    THEN 'BODEGA'
         WHEN u.nombre ILIKE 'cliente%'                                   THEN 'CLIENTE'
       END;

-- ---------------------------------------------------------------------------
-- 2. Plantel: enlace del mapa y comentarios
-- ---------------------------------------------------------------------------
ALTER TABLE ubicacion
    ADD COLUMN enlace_mapa TEXT CHECK (enlace_mapa IS NULL OR enlace_mapa ~* '^https?://'),
    ADD COLUMN comentarios TEXT;
-- Latitud y longitud van juntas (las dos o ninguna).
ALTER TABLE ubicacion ADD CONSTRAINT ck_ubicacion_coordenadas
    CHECK ((latitud IS NULL) = (longitud IS NULL));

-- ---------------------------------------------------------------------------
-- 3. Tipos de unidad editables
-- ---------------------------------------------------------------------------
ALTER TABLE tipo_unidad ALTER COLUMN codigo DROP NOT NULL;
ALTER TABLE tipo_unidad ADD CONSTRAINT uq_tipo_unidad_nombre UNIQUE (nombre);
ALTER TABLE tipo_unidad ADD CONSTRAINT ck_tipo_unidad_nombre CHECK (length(trim(nombre)) > 0);

INSERT INTO tipo_unidad (codigo, nombre, es_remolque) VALUES
    ('CABEZAL', 'Cabezal', FALSE),
    ('CAMION',  'Camión',  FALSE)
ON CONFLICT (codigo) DO NOTHING;

-- Acceso a la plataforma GPS de la unidad (opcional). La contraseña se guarda
-- CIFRADA por la API (AES-256-GCM, clave en CLAVE_CIFRADO del .env); nunca en texto plano.
ALTER TABLE unidad
    ADD COLUMN gps_plataforma          VARCHAR(80),
    ADD COLUMN gps_usuario             VARCHAR(120),
    ADD COLUMN gps_contrasena_cifrada  TEXT;

-- ---------------------------------------------------------------------------
-- 4. Empresa: comentarios
-- ---------------------------------------------------------------------------
ALTER TABLE empresa ADD COLUMN comentarios TEXT;

-- ---------------------------------------------------------------------------
-- 5. Comentarios históricos del viaje (solo se agregan, no se editan)
-- ---------------------------------------------------------------------------
CREATE TABLE viaje_comentario (
    id         BIGSERIAL   PRIMARY KEY,
    viaje_id   BIGINT      NOT NULL REFERENCES viaje (id) ON DELETE CASCADE,
    texto      TEXT        NOT NULL CHECK (length(trim(texto)) > 0),
    creado_en  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_viaje_comentario_viaje ON viaje_comentario (viaje_id, creado_en);
