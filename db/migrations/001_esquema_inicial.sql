-- =============================================================================
-- COC Panel · Migración 001 · Esquema inicial (3FN)
-- Fecha: 2026-11-28
-- -----------------------------------------------------------------------------
-- Reglas de diseño:
--   * Cada tabla describe UNA cosa. Los atributos dependen solo de su clave (3FN).
--   * Los catálogos (tipos, estados, grupos) son tablas, no textos repetidos.
--   * El viaje NO guarda el proveedor: se obtiene de la unidad o del motorista,
--     así se evita una dependencia transitiva (viaje → unidad → proveedor).
--   * Las reglas de negocio simples viven como CHECK / UNIQUE en la base, además
--     de validarse en el dominio de la API.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Grupos de informes (los 1, 2, 3 del Calendario de Monitoreo: A1, B2, ...)
-- ---------------------------------------------------------------------------
CREATE TABLE grupo_informe (
    id          SMALLSERIAL PRIMARY KEY,
    codigo      VARCHAR(10)  NOT NULL UNIQUE,
    nombre      VARCHAR(80)  NOT NULL,
    orden       SMALLINT     NOT NULL DEFAULT 0
);

-- ---------------------------------------------------------------------------
-- Proceso: entidad global que engloba los viajes (Granel, Pollo Vivo, ...)
-- ---------------------------------------------------------------------------
CREATE TABLE proceso (
    id                  SERIAL       PRIMARY KEY,
    codigo              VARCHAR(30)  NOT NULL UNIQUE,
    nombre              VARCHAR(100) NOT NULL,
    grupo_informe_id    SMALLINT     REFERENCES grupo_informe (id),
    color               CHAR(7)      NOT NULL DEFAULT '#64748b'
                        CHECK (color ~ '^#[0-9a-fA-F]{6}$'),
    -- URL de la bitácora del día con marcadores {dd} {MM} {yyyy} {Mes}
    plantilla_bitacora  TEXT,
    orden               SMALLINT     NOT NULL DEFAULT 0,
    activo              BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en           TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Proveedor de transporte (transportista tercerizado o flota propia)
-- ---------------------------------------------------------------------------
CREATE TABLE proveedor (
    id          SERIAL       PRIMARY KEY,
    nombre      VARCHAR(120) NOT NULL UNIQUE,
    telefono    VARCHAR(30),
    activo      BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------------
-- Tipo de unidad (cabezal, pipa, churumbul, jaulero, thermo king, ...)
-- ---------------------------------------------------------------------------
CREATE TABLE tipo_unidad (
    id           SMALLSERIAL PRIMARY KEY,
    codigo       VARCHAR(20) NOT NULL UNIQUE,
    nombre       VARCHAR(80) NOT NULL,
    es_remolque  BOOLEAN     NOT NULL DEFAULT FALSE
);

-- ---------------------------------------------------------------------------
-- Unidad (vehículo). Pertenece a un proveedor y es de un tipo.
-- ---------------------------------------------------------------------------
CREATE TABLE unidad (
    id               SERIAL      PRIMARY KEY,
    placa            VARCHAR(20) NOT NULL UNIQUE,
    numero_registro  VARCHAR(30),
    tipo_unidad_id   SMALLINT    NOT NULL REFERENCES tipo_unidad (id),
    proveedor_id     INTEGER     NOT NULL REFERENCES proveedor (id),
    activo           BOOLEAN     NOT NULL DEFAULT TRUE,
    creado_en        TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX ix_unidad_proveedor ON unidad (proveedor_id);

-- ---------------------------------------------------------------------------
-- Motorista. Trabaja para un proveedor.
-- ---------------------------------------------------------------------------
CREATE TABLE motorista (
    id            SERIAL       PRIMARY KEY,
    nombre        VARCHAR(120) NOT NULL,
    telefono      VARCHAR(30),
    proveedor_id  INTEGER      NOT NULL REFERENCES proveedor (id),
    activo        BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en     TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX ix_motorista_proveedor ON motorista (proveedor_id);

-- ---------------------------------------------------------------------------
-- Tipo de ubicación (planta, distribuidora, granja, reproductora, bodega, ...)
-- ---------------------------------------------------------------------------
CREATE TABLE tipo_ubicacion (
    id      SMALLSERIAL PRIMARY KEY,
    codigo  VARCHAR(20) NOT NULL UNIQUE,
    nombre  VARCHAR(80) NOT NULL
);

-- ---------------------------------------------------------------------------
-- Ubicación: sirve como origen o destino de un viaje.
-- ---------------------------------------------------------------------------
CREATE TABLE ubicacion (
    id                 SERIAL       PRIMARY KEY,
    codigo             VARCHAR(30)  NOT NULL UNIQUE,
    nombre             VARCHAR(120) NOT NULL,
    tipo_ubicacion_id  SMALLINT     NOT NULL REFERENCES tipo_ubicacion (id),
    municipio          VARCHAR(80),
    latitud            NUMERIC(9, 6) CHECK (latitud  BETWEEN -90  AND 90),
    longitud           NUMERIC(9, 6) CHECK (longitud BETWEEN -180 AND 180),
    activo             BOOLEAN      NOT NULL DEFAULT TRUE
);

-- ---------------------------------------------------------------------------
-- Estado del viaje (catálogo fijo; los ids se usan en código)
-- ---------------------------------------------------------------------------
CREATE TABLE estado_viaje (
    id      SMALLINT    PRIMARY KEY,
    codigo  VARCHAR(20) NOT NULL UNIQUE,
    nombre  VARCHAR(40) NOT NULL
);
INSERT INTO estado_viaje (id, codigo, nombre) VALUES
    (1, 'EN_RUTA',    'En ruta'),
    (2, 'FINALIZADO', 'Finalizado'),
    (3, 'CANCELADO',  'Cancelado');

-- ---------------------------------------------------------------------------
-- Viaje: un traslado de una unidad con un motorista, de un origen a un destino,
-- dentro de un proceso.
-- ---------------------------------------------------------------------------
CREATE TABLE viaje (
    id               BIGSERIAL   PRIMARY KEY,
    proceso_id       INTEGER     NOT NULL REFERENCES proceso (id),
    motorista_id     INTEGER     NOT NULL REFERENCES motorista (id),
    unidad_id        INTEGER     NOT NULL REFERENCES unidad (id),
    origen_id        INTEGER     NOT NULL REFERENCES ubicacion (id),
    destino_id       INTEGER     NOT NULL REFERENCES ubicacion (id),
    estado_viaje_id  SMALLINT    NOT NULL DEFAULT 1 REFERENCES estado_viaje (id),
    salida_en        TIMESTAMPTZ NOT NULL DEFAULT now(),
    llegada_en       TIMESTAMPTZ,
    observaciones    TEXT,
    creado_en        TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT ck_viaje_origen_destino CHECK (origen_id <> destino_id),
    CONSTRAINT ck_viaje_llegada        CHECK (llegada_en IS NULL OR llegada_en >= salida_en)
);
CREATE INDEX ix_viaje_estado_proceso ON viaje (estado_viaje_id, proceso_id, salida_en);
CREATE INDEX ix_viaje_salida         ON viaje (salida_en);

-- ---------------------------------------------------------------------------
-- Detención: periodo en que un viaje estuvo detenido (cronómetro asistido).
-- Solo puede haber UNA detención abierta (fin_en NULL) por viaje.
-- ---------------------------------------------------------------------------
CREATE TABLE detencion (
    id         BIGSERIAL   PRIMARY KEY,
    viaje_id   BIGINT      NOT NULL REFERENCES viaje (id) ON DELETE CASCADE,
    inicio_en  TIMESTAMPTZ NOT NULL DEFAULT now(),
    fin_en     TIMESTAMPTZ,
    motivo     TEXT,
    CONSTRAINT ck_detencion_fin CHECK (fin_en IS NULL OR fin_en >= inicio_en)
);
CREATE UNIQUE INDEX ux_detencion_abierta ON detencion (viaje_id) WHERE fin_en IS NULL;
CREATE INDEX ix_detencion_viaje ON detencion (viaje_id);

-- ---------------------------------------------------------------------------
-- Umbrales configurables del cronómetro de detención.
-- proceso_id NULL = regla global. Si un proceso tiene sus propios umbrales,
-- reemplazan a los globales para ese proceso.
-- ---------------------------------------------------------------------------
CREATE TABLE umbral_detencion (
    id          SERIAL       PRIMARY KEY,
    proceso_id  INTEGER      REFERENCES proceso (id) ON DELETE CASCADE,
    minutos     INTEGER      NOT NULL CHECK (minutos > 0 AND minutos <= 1440),
    mensaje     VARCHAR(200) NOT NULL CHECK (length(trim(mensaje)) > 0),
    CONSTRAINT uq_umbral_proceso_minutos UNIQUE NULLS NOT DISTINCT (proceso_id, minutos)
);

-- Regla global por defecto (protocolo vigente del COC)
INSERT INTO umbral_detencion (proceso_id, minutos, mensaje) VALUES
    (NULL, 5,  'Llamar al motorista'),
    (NULL, 10, 'Llamar al coordinador de seguridad de la zona');
