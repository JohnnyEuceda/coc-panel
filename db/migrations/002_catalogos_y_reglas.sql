-- =============================================================================
-- COC Panel · Migración 002 · Catálogos editables y reglas de negocio
-- Fecha: 2026-11-28
-- -----------------------------------------------------------------------------
--  * grupo_informe → grupo (pestañas creadas por el usuario), N:M con proceso
--  * proveedor → empresa, con los procesos a los que da transporte (N:M)
--  * motorista: nombres y apellidos separados, DNI, procesos autorizados (N:M)
--  * unidad: proceso obligatorio (1)
--  * ubicación (plantel): rol ORIGEN / DESTINO por proceso (N:M con rol)
--  * viaje: observación final
-- Los datos existentes se transforman; nada se pierde.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Grupos (pestañas) ↔ procesos, muchos a muchos
-- ---------------------------------------------------------------------------
ALTER TABLE grupo_informe RENAME TO grupo;
ALTER SEQUENCE grupo_informe_id_seq RENAME TO grupo_id_seq;
ALTER TABLE grupo RENAME CONSTRAINT grupo_informe_pkey TO grupo_pkey;
ALTER TABLE grupo DROP COLUMN codigo;
ALTER TABLE grupo ALTER COLUMN nombre TYPE VARCHAR(60);
ALTER TABLE grupo ADD COLUMN creado_en TIMESTAMPTZ NOT NULL DEFAULT now();
ALTER TABLE grupo ADD CONSTRAINT uq_grupo_nombre UNIQUE (nombre);
ALTER TABLE grupo ADD CONSTRAINT ck_grupo_nombre CHECK (length(trim(nombre)) > 0);

CREATE TABLE grupo_proceso (
    grupo_id    SMALLINT NOT NULL REFERENCES grupo (id)   ON DELETE CASCADE,
    proceso_id  INTEGER  NOT NULL REFERENCES proceso (id) ON DELETE CASCADE,
    PRIMARY KEY (grupo_id, proceso_id)
);
CREATE INDEX ix_grupo_proceso_proceso ON grupo_proceso (proceso_id);

INSERT INTO grupo_proceso (grupo_id, proceso_id)
SELECT grupo_informe_id, id FROM proceso WHERE grupo_informe_id IS NOT NULL;

ALTER TABLE proceso DROP COLUMN grupo_informe_id;

-- Procesos creados desde la interfaz no necesitan código; el nombre es único.
ALTER TABLE proceso ALTER COLUMN codigo DROP NOT NULL;
ALTER TABLE proceso ADD CONSTRAINT uq_proceso_nombre UNIQUE (nombre);
ALTER TABLE proceso ADD CONSTRAINT ck_proceso_nombre CHECK (length(trim(nombre)) > 0);

-- ---------------------------------------------------------------------------
-- 2. Proveedor → Empresa (solo nombre) + procesos a los que da transporte
-- ---------------------------------------------------------------------------
ALTER TABLE proveedor RENAME TO empresa;
ALTER SEQUENCE proveedor_id_seq RENAME TO empresa_id_seq;
ALTER TABLE empresa RENAME CONSTRAINT proveedor_pkey TO empresa_pkey;
ALTER TABLE empresa RENAME CONSTRAINT proveedor_nombre_key TO uq_empresa_nombre;
ALTER TABLE empresa DROP COLUMN telefono;
ALTER TABLE empresa ADD CONSTRAINT ck_empresa_nombre CHECK (length(trim(nombre)) > 0);

ALTER TABLE unidad RENAME COLUMN proveedor_id TO empresa_id;
ALTER TABLE unidad RENAME CONSTRAINT unidad_proveedor_id_fkey TO unidad_empresa_id_fkey;
ALTER INDEX ix_unidad_proveedor RENAME TO ix_unidad_empresa;

ALTER TABLE motorista RENAME COLUMN proveedor_id TO empresa_id;
ALTER TABLE motorista RENAME CONSTRAINT motorista_proveedor_id_fkey TO motorista_empresa_id_fkey;
ALTER INDEX ix_motorista_proveedor RENAME TO ix_motorista_empresa;

CREATE TABLE empresa_proceso (
    empresa_id  INTEGER NOT NULL REFERENCES empresa (id) ON DELETE CASCADE,
    proceso_id  INTEGER NOT NULL REFERENCES proceso (id) ON DELETE CASCADE,
    PRIMARY KEY (empresa_id, proceso_id)
);
CREATE INDEX ix_empresa_proceso_proceso ON empresa_proceso (proceso_id);

-- ---------------------------------------------------------------------------
-- 3. Unidad: proceso obligatorio
-- ---------------------------------------------------------------------------
ALTER TABLE unidad ADD COLUMN proceso_id INTEGER REFERENCES proceso (id);
UPDATE unidad u
   SET proceso_id = (SELECT v.proceso_id FROM viaje v WHERE v.unidad_id = u.id ORDER BY v.id LIMIT 1);
UPDATE unidad SET proceso_id = (SELECT id FROM proceso ORDER BY id LIMIT 1) WHERE proceso_id IS NULL;
ALTER TABLE unidad ALTER COLUMN proceso_id SET NOT NULL;
CREATE INDEX ix_unidad_proceso ON unidad (proceso_id);
ALTER TABLE unidad ADD CONSTRAINT ck_unidad_placa CHECK (length(trim(placa)) > 0);

-- ---------------------------------------------------------------------------
-- 4. Motorista: nombres, apellidos, DNI y procesos autorizados
-- ---------------------------------------------------------------------------
ALTER TABLE motorista
    ADD COLUMN nombre1   VARCHAR(40),
    ADD COLUMN nombre2   VARCHAR(40),
    ADD COLUMN apellido1 VARCHAR(40),
    ADD COLUMN apellido2 VARCHAR(40),
    ADD COLUMN dni       VARCHAR(20);

-- Separa el nombre existente: 1 palabra → nombre; 2 → nombre + apellido;
-- 3 → nombre + 2 apellidos; 4+ → 2 nombres + 2 apellidos.
UPDATE motorista m SET
    nombre1   = p.a[1],
    nombre2   = CASE WHEN p.n >= 4 THEN p.a[2] END,
    apellido1 = CASE WHEN p.n >= 4 THEN p.a[3] WHEN p.n >= 2 THEN p.a[2] ELSE '-' END,
    apellido2 = CASE WHEN p.n >= 4 THEN array_to_string(p.a[4:p.n], ' ') WHEN p.n = 3 THEN p.a[3] END,
    dni       = 'PENDIENTE-' || m.id,
    telefono  = COALESCE(NULLIF(trim(m.telefono), ''), 'PENDIENTE')
FROM (
    SELECT id, regexp_split_to_array(trim(nombre), '\s+') AS a,
           cardinality(regexp_split_to_array(trim(nombre), '\s+')) AS n
    FROM motorista
) p
WHERE p.id = m.id;

ALTER TABLE motorista
    ALTER COLUMN nombre1   SET NOT NULL,
    ALTER COLUMN apellido1 SET NOT NULL,
    ALTER COLUMN dni       SET NOT NULL,
    ALTER COLUMN telefono  SET NOT NULL;
ALTER TABLE motorista ADD CONSTRAINT uq_motorista_dni UNIQUE (dni);
ALTER TABLE motorista DROP COLUMN nombre;
-- Columna derivada mantenida por la base (no se escribe a mano).
ALTER TABLE motorista ADD COLUMN nombre_completo VARCHAR(170)
    GENERATED ALWAYS AS (
        nombre1 || COALESCE(' ' || nombre2, '') || ' ' || apellido1 || COALESCE(' ' || apellido2, '')
    ) STORED;

CREATE TABLE motorista_proceso (
    motorista_id  INTEGER NOT NULL REFERENCES motorista (id) ON DELETE CASCADE,
    proceso_id    INTEGER NOT NULL REFERENCES proceso (id)   ON DELETE CASCADE,
    PRIMARY KEY (motorista_id, proceso_id)
);
CREATE INDEX ix_motorista_proceso_proceso ON motorista_proceso (proceso_id);

INSERT INTO motorista_proceso (motorista_id, proceso_id)
SELECT DISTINCT motorista_id, proceso_id FROM viaje;

-- Lista negra: historial de bloqueos. Un bloqueo abierto (levantado_en NULL)
-- impide asignar al motorista a un viaje. Solo puede haber uno abierto.
CREATE TABLE motorista_bloqueo (
    id                BIGSERIAL   PRIMARY KEY,
    motorista_id      INTEGER     NOT NULL REFERENCES motorista (id) ON DELETE CASCADE,
    motivo            TEXT        NOT NULL CHECK (length(trim(motivo)) > 0),
    bloqueado_en      TIMESTAMPTZ NOT NULL DEFAULT now(),
    levantado_en      TIMESTAMPTZ,
    nota_levantamiento TEXT,
    CONSTRAINT ck_bloqueo_fechas CHECK (levantado_en IS NULL OR levantado_en >= bloqueado_en)
);
CREATE UNIQUE INDEX ux_bloqueo_abierto ON motorista_bloqueo (motorista_id) WHERE levantado_en IS NULL;

-- La empresa da transporte a los procesos de sus unidades y motoristas.
INSERT INTO empresa_proceso (empresa_id, proceso_id)
SELECT empresa_id, proceso_id FROM unidad
UNION
SELECT m.empresa_id, mp.proceso_id FROM motorista m JOIN motorista_proceso mp ON mp.motorista_id = m.id;

-- ---------------------------------------------------------------------------
-- 5. Plantel (ubicación): rol por proceso. Un plantel puede ser origen en un
--    proceso y destino en otro (o ambos en el mismo).
-- ---------------------------------------------------------------------------
ALTER TABLE ubicacion ALTER COLUMN codigo DROP NOT NULL;
ALTER TABLE ubicacion ALTER COLUMN tipo_ubicacion_id DROP NOT NULL;
ALTER TABLE ubicacion ADD CONSTRAINT uq_ubicacion_nombre UNIQUE (nombre);
ALTER TABLE ubicacion ADD CONSTRAINT ck_ubicacion_nombre CHECK (length(trim(nombre)) > 0);

CREATE TABLE ubicacion_proceso (
    ubicacion_id  INTEGER     NOT NULL REFERENCES ubicacion (id) ON DELETE CASCADE,
    proceso_id    INTEGER     NOT NULL REFERENCES proceso (id)   ON DELETE CASCADE,
    rol           VARCHAR(10) NOT NULL CHECK (rol IN ('ORIGEN', 'DESTINO')),
    PRIMARY KEY (ubicacion_id, proceso_id, rol)
);
CREATE INDEX ix_ubicacion_proceso_proceso ON ubicacion_proceso (proceso_id, rol);

INSERT INTO ubicacion_proceso (ubicacion_id, proceso_id, rol)
SELECT origen_id, proceso_id, 'ORIGEN' FROM viaje
UNION
SELECT destino_id, proceso_id, 'DESTINO' FROM viaje;

-- ---------------------------------------------------------------------------
-- 6. Viaje: comentario al finalizar + índice para el historial
-- ---------------------------------------------------------------------------
ALTER TABLE viaje ADD COLUMN observacion_final TEXT;
CREATE INDEX ix_viaje_llegada ON viaje (llegada_en);
