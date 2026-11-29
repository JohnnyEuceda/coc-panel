-- =============================================================================
-- COC Panel · Migración 006 · SaaS: centros de monitoreo, usuarios, roles,
-- sesiones, responsabilidad de monitoreo y aislamiento por centro (RLS)
-- Fecha: 2026-11-29
-- -----------------------------------------------------------------------------
--  * centro_operacion: cada COC (tenant). Los datos existentes pasan al centro 1.
--  * permiso / rol / rol_permiso: roles con los privilegios que elija el
--    usuario global. "Operador" viene creado de fábrica.
--  * usuario: pertenece a UN centro, tiene un rol y un número consecutivo por
--    centro. El usuario global (es_global) tiene todos los privilegios.
--  * sesion: sesiones en servidor (se guarda solo el hash del token).
--  * intento_acceso: bloqueo por intentos fallidos de inicio de sesión.
--  * monitoreo_operador: qué procesos tuvo "En vivo" cada operador y cuándo.
--  * Row Level Security: cada consulta solo ve las filas de SU centro. Lo
--    aplica la base aunque el código tuviera un error (defensa en profundidad).
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Funciones de contexto (las fija la API al inicio de cada transacción)
-- ---------------------------------------------------------------------------
CREATE FUNCTION coc_centro() RETURNS INTEGER LANGUAGE sql STABLE AS
$$ SELECT NULLIF(current_setting('app.centro_id', true), '')::INTEGER $$;

CREATE FUNCTION coc_usuario() RETURNS INTEGER LANGUAGE sql STABLE AS
$$ SELECT NULLIF(current_setting('app.usuario_id', true), '')::INTEGER $$;

-- Procesos internos (migraciones, autenticación): ven todo.
CREATE FUNCTION coc_sistema() RETURNS BOOLEAN LANGUAGE sql STABLE AS
$$ SELECT COALESCE(current_setting('app.sistema', true), '') = 'on' $$;

-- ---------------------------------------------------------------------------
-- 2. Centros de operación (tenants)
-- ---------------------------------------------------------------------------
CREATE TABLE centro_operacion (
    id         SERIAL       PRIMARY KEY,
    nombre     VARCHAR(120) NOT NULL UNIQUE CHECK (length(trim(nombre)) > 0),
    pais       VARCHAR(60)  NOT NULL,
    activo     BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
INSERT INTO centro_operacion (id, nombre, pais) VALUES (1, 'COC Honduras', 'Honduras');
SELECT setval('centro_operacion_id_seq', 1);

-- ---------------------------------------------------------------------------
-- 3. Permisos, roles y usuarios
-- ---------------------------------------------------------------------------
CREATE TABLE permiso (
    clave        VARCHAR(60)  PRIMARY KEY,
    grupo        VARCHAR(40)  NOT NULL,
    descripcion  VARCHAR(200) NOT NULL,
    orden        SMALLINT     NOT NULL DEFAULT 0
);
INSERT INTO permiso (clave, grupo, descripcion, orden) VALUES
    ('monitoreo.ver',               'Operación',   'Ver Monitoreo en vivo y recibir alertas', 10),
    ('viajes.crear',                'Operación',   'Registrar viajes nuevos', 20),
    ('viajes.operar',               'Operación',   'Marcar detenido / reanudó / llegó a destino', 30),
    ('viajes.comentar',             'Operación',   'Agregar comentarios a los viajes', 40),
    ('viajes.editar_en_ruta',       'Operación',   'Editar viajes en ruta', 50),
    ('viajes.editar_finalizados',   'Operación',   'Editar viajes finalizados (historial)', 60),
    ('viajes.borrar',               'Operación',   'Borrar viajes', 70),
    ('historial.ver',               'Operación',   'Ver el historial de viajes', 80),
    ('estadisticas.ver',            'Operación',   'Ver estadísticas', 90),
    ('exportar',                    'Operación',   'Exportar a Excel / PDF', 100),
    ('catalogos.ver',               'Catálogos',   'Ver motoristas, unidades, empresas y planteles', 110),
    ('catalogos.editar',            'Catálogos',   'Agregar y editar (incluye activar / desactivar)', 120),
    ('catalogos.borrar',            'Catálogos',   'Borrar registros de catálogos', 130),
    ('motoristas.lista_negra',      'Catálogos',   'Poner motoristas en lista negra', 140),
    ('motoristas.quitar_lista_negra','Catálogos',  'Quitar motoristas de la lista negra', 150),
    ('unidades.acceso_gps',         'Catálogos',   'Ver y editar el acceso GPS (usuario / contraseña) de las unidades', 160),
    ('configuracion.procesos',      'Sistema',     'Crear y editar procesos', 170),
    ('configuracion.tiempos',       'Sistema',     'Configurar tiempos del cronómetro', 180),
    ('usuarios.gestionar',          'Sistema',     'Crear y editar usuarios de su centro (con roles iguales o menores)', 190);

CREATE TABLE rol (
    id           SERIAL       PRIMARY KEY,
    nombre       VARCHAR(60)  NOT NULL UNIQUE CHECK (length(trim(nombre)) > 0),
    descripcion  VARCHAR(200),
    creado_en    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE TABLE rol_permiso (
    rol_id   INTEGER     NOT NULL REFERENCES rol (id) ON DELETE CASCADE,
    permiso  VARCHAR(60) NOT NULL REFERENCES permiso (clave) ON DELETE CASCADE,
    PRIMARY KEY (rol_id, permiso)
);

-- Roles de fábrica:
--  * Operador: monitorea, agrega y edita; no borra ni edita finalizados.
--  * Gerente de centro: todo dentro de SU centro (incluye borrar y gestionar su equipo).
-- El usuario GLOBAL (único, del dueño de la plataforma) no usa rol: tiene todo y ve todos los centros.
INSERT INTO rol (id, nombre, descripcion) VALUES
    (1, 'Operador', 'Monitorea viajes, registra y edita catálogos; no borra ni edita viajes finalizados'),
    (2, 'Gerente de centro', 'Administra todo su centro: equipo, catálogos, viajes y configuración; incluye borrar');
SELECT setval('rol_id_seq', 2);
INSERT INTO rol_permiso (rol_id, permiso) SELECT 2, clave FROM permiso;
INSERT INTO rol_permiso (rol_id, permiso)
SELECT 1, clave FROM permiso WHERE clave IN (
    'monitoreo.ver', 'viajes.crear', 'viajes.operar', 'viajes.comentar', 'viajes.editar_en_ruta',
    'historial.ver', 'estadisticas.ver', 'exportar', 'catalogos.ver', 'catalogos.editar',
    'motoristas.lista_negra', 'unidades.acceso_gps');

CREATE TABLE usuario (
    id               SERIAL       PRIMARY KEY,
    centro_id        INTEGER      NOT NULL REFERENCES centro_operacion (id),
    rol_id           INTEGER      REFERENCES rol (id),
    es_global        BOOLEAN      NOT NULL DEFAULT FALSE,
    numero           INTEGER      NOT NULL CHECK (numero >= 0),
    nombre1          VARCHAR(40)  NOT NULL,
    nombre2          VARCHAR(40),
    apellido1        VARCHAR(40)  NOT NULL,
    apellido2        VARCHAR(40),
    nombre_completo  VARCHAR(170) GENERATED ALWAYS AS (
        nombre1 || COALESCE(' ' || nombre2, '') || ' ' || apellido1 || COALESCE(' ' || apellido2, '')
    ) STORED,
    correo           VARCHAR(160) NOT NULL CHECK (correo ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
    telefono         VARCHAR(30),
    hash_contrasena  TEXT         NOT NULL,
    debe_cambiar     BOOLEAN      NOT NULL DEFAULT TRUE,
    activo           BOOLEAN      NOT NULL DEFAULT TRUE,
    creado_en        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    ultimo_acceso    TIMESTAMPTZ,
    -- Un usuario normal siempre tiene rol; el global no lo necesita.
    CONSTRAINT ck_usuario_rol CHECK (es_global OR rol_id IS NOT NULL),
    CONSTRAINT uq_usuario_centro_numero UNIQUE (centro_id, numero)
);
CREATE UNIQUE INDEX uq_usuario_correo ON usuario (lower(correo));
-- Solo puede existir UN usuario global en toda la plataforma.
CREATE UNIQUE INDEX uq_usuario_global ON usuario (es_global) WHERE es_global;

-- ---------------------------------------------------------------------------
-- 4. Sesiones e intentos de acceso
-- ---------------------------------------------------------------------------
CREATE TABLE sesion (
    id               CHAR(64)     PRIMARY KEY,               -- SHA-256 del token (nunca el token)
    usuario_id       INTEGER      NOT NULL REFERENCES usuario (id) ON DELETE CASCADE,
    centro_activo_id INTEGER      NOT NULL REFERENCES centro_operacion (id),
    creada_en        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    ultimo_uso       TIMESTAMPTZ  NOT NULL DEFAULT now(),
    expira_en        TIMESTAMPTZ  NOT NULL,
    ip               VARCHAR(64),
    agente           VARCHAR(300)
);
CREATE INDEX ix_sesion_usuario ON sesion (usuario_id);

CREATE TABLE intento_acceso (
    id         BIGSERIAL    PRIMARY KEY,
    correo     VARCHAR(160) NOT NULL,
    ip         VARCHAR(64)  NOT NULL,
    exito      BOOLEAN      NOT NULL,
    creado_en  TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX ix_intento_correo ON intento_acceso (lower(correo), creado_en);
CREATE INDEX ix_intento_ip ON intento_acceso (ip, creado_en);

-- ---------------------------------------------------------------------------
-- 5. centro_id en los catálogos y procesos (datos existentes → centro 1)
-- ---------------------------------------------------------------------------
ALTER TABLE proceso          ADD COLUMN centro_id INTEGER REFERENCES centro_operacion (id);
ALTER TABLE empresa          ADD COLUMN centro_id INTEGER REFERENCES centro_operacion (id);
ALTER TABLE motorista        ADD COLUMN centro_id INTEGER REFERENCES centro_operacion (id);
ALTER TABLE unidad           ADD COLUMN centro_id INTEGER REFERENCES centro_operacion (id);
ALTER TABLE ubicacion        ADD COLUMN centro_id INTEGER REFERENCES centro_operacion (id);
ALTER TABLE tipo_unidad      ADD COLUMN centro_id INTEGER REFERENCES centro_operacion (id);
ALTER TABLE tipo_ubicacion   ADD COLUMN centro_id INTEGER REFERENCES centro_operacion (id);
ALTER TABLE umbral_detencion ADD COLUMN centro_id INTEGER REFERENCES centro_operacion (id);

UPDATE proceso SET centro_id = 1;
UPDATE empresa SET centro_id = 1;
UPDATE motorista SET centro_id = 1;
UPDATE unidad SET centro_id = 1;
UPDATE ubicacion SET centro_id = 1;
UPDATE tipo_unidad SET centro_id = 1;
UPDATE tipo_ubicacion SET centro_id = 1;
UPDATE umbral_detencion SET centro_id = 1;

-- Al insertar, el centro se toma del contexto de la petición.
ALTER TABLE proceso          ALTER COLUMN centro_id SET NOT NULL, ALTER COLUMN centro_id SET DEFAULT coc_centro();
ALTER TABLE empresa          ALTER COLUMN centro_id SET NOT NULL, ALTER COLUMN centro_id SET DEFAULT coc_centro();
ALTER TABLE motorista        ALTER COLUMN centro_id SET NOT NULL, ALTER COLUMN centro_id SET DEFAULT coc_centro();
ALTER TABLE unidad           ALTER COLUMN centro_id SET NOT NULL, ALTER COLUMN centro_id SET DEFAULT coc_centro();
ALTER TABLE ubicacion        ALTER COLUMN centro_id SET NOT NULL, ALTER COLUMN centro_id SET DEFAULT coc_centro();
ALTER TABLE tipo_unidad      ALTER COLUMN centro_id SET NOT NULL, ALTER COLUMN centro_id SET DEFAULT coc_centro();
ALTER TABLE tipo_ubicacion   ALTER COLUMN centro_id SET NOT NULL, ALTER COLUMN centro_id SET DEFAULT coc_centro();
ALTER TABLE umbral_detencion ALTER COLUMN centro_id SET NOT NULL, ALTER COLUMN centro_id SET DEFAULT coc_centro();

-- Unicidades por centro (dos centros pueden tener el mismo nombre de proceso, placa, etc.)
ALTER TABLE proceso DROP CONSTRAINT proceso_codigo_key;
ALTER TABLE proceso DROP CONSTRAINT uq_proceso_nombre;
ALTER TABLE proceso ADD CONSTRAINT uq_proceso_codigo UNIQUE (centro_id, codigo);
ALTER TABLE proceso ADD CONSTRAINT uq_proceso_nombre UNIQUE (centro_id, nombre);

ALTER TABLE empresa DROP CONSTRAINT uq_empresa_nombre;
ALTER TABLE empresa ADD CONSTRAINT uq_empresa_nombre UNIQUE (centro_id, nombre);

ALTER TABLE motorista DROP CONSTRAINT uq_motorista_dni;
ALTER TABLE motorista ADD CONSTRAINT uq_motorista_dni UNIQUE (centro_id, dni);
ALTER TABLE motorista ADD COLUMN comentarios TEXT;

ALTER TABLE unidad DROP CONSTRAINT unidad_placa_key;
ALTER TABLE unidad ADD CONSTRAINT uq_unidad_placa UNIQUE (centro_id, placa);

ALTER TABLE ubicacion DROP CONSTRAINT ubicacion_codigo_key;
ALTER TABLE ubicacion DROP CONSTRAINT uq_ubicacion_nombre;
ALTER TABLE ubicacion ADD CONSTRAINT uq_ubicacion_codigo UNIQUE (centro_id, codigo);
ALTER TABLE ubicacion ADD CONSTRAINT uq_ubicacion_nombre UNIQUE (centro_id, nombre);

ALTER TABLE tipo_unidad DROP CONSTRAINT tipo_unidad_codigo_key;
ALTER TABLE tipo_unidad DROP CONSTRAINT uq_tipo_unidad_nombre;
ALTER TABLE tipo_unidad ADD CONSTRAINT uq_tipo_unidad_codigo UNIQUE (centro_id, codigo);
ALTER TABLE tipo_unidad ADD CONSTRAINT uq_tipo_unidad_nombre UNIQUE (centro_id, nombre);

ALTER TABLE tipo_ubicacion DROP CONSTRAINT tipo_ubicacion_codigo_key;
ALTER TABLE tipo_ubicacion DROP CONSTRAINT uq_tipo_ubicacion_nombre;
ALTER TABLE tipo_ubicacion ADD CONSTRAINT uq_tipo_ubicacion_codigo UNIQUE (centro_id, codigo);
ALTER TABLE tipo_ubicacion ADD CONSTRAINT uq_tipo_ubicacion_nombre UNIQUE (centro_id, nombre);

ALTER TABLE umbral_detencion DROP CONSTRAINT uq_umbral_proceso_minutos;
ALTER TABLE umbral_detencion ADD CONSTRAINT uq_umbral_proceso_minutos UNIQUE NULLS NOT DISTINCT (centro_id, proceso_id, minutos);

-- Pestañas (grupos): ahora son de cada usuario.
ALTER TABLE grupo ADD COLUMN usuario_id INTEGER REFERENCES usuario (id) ON DELETE CASCADE;
ALTER TABLE grupo ALTER COLUMN usuario_id SET DEFAULT coc_usuario();
ALTER TABLE grupo DROP CONSTRAINT uq_grupo_nombre;
ALTER TABLE grupo ADD CONSTRAINT uq_grupo_nombre UNIQUE (usuario_id, nombre);

-- ---------------------------------------------------------------------------
-- 6. Responsabilidad de monitoreo: intervalos por operador y proceso
-- ---------------------------------------------------------------------------
CREATE TABLE monitoreo_operador (
    id          BIGSERIAL   PRIMARY KEY,
    usuario_id  INTEGER     NOT NULL REFERENCES usuario (id) ON DELETE CASCADE,
    proceso_id  INTEGER     NOT NULL REFERENCES proceso (id) ON DELETE CASCADE,
    desde       TIMESTAMPTZ NOT NULL,
    hasta       TIMESTAMPTZ NOT NULL,
    CONSTRAINT ck_monitoreo_intervalo CHECK (hasta >= desde)
);
CREATE INDEX ix_monitoreo_proceso ON monitoreo_operador (proceso_id, desde, hasta);
CREATE INDEX ix_monitoreo_usuario ON monitoreo_operador (usuario_id, proceso_id, hasta);

-- ---------------------------------------------------------------------------
-- 7. Row Level Security (FORCE: también aplica al dueño de las tablas)
-- ---------------------------------------------------------------------------
-- Tablas con centro_id directo
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['proceso','empresa','motorista','unidad','ubicacion','tipo_unidad','tipo_ubicacion','umbral_detencion']
  LOOP
    EXECUTE format('ALTER TABLE %I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('ALTER TABLE %I FORCE ROW LEVEL SECURITY', t);
    EXECUTE format(
      'CREATE POLICY p_centro ON %I USING (coc_sistema() OR centro_id = coc_centro()) WITH CHECK (coc_sistema() OR centro_id = coc_centro())', t);
  END LOOP;
END $$;

-- Tablas hijas: visibles solo si su "padre" es visible (y sus referencias son del mismo centro)
ALTER TABLE empresa_proceso ENABLE ROW LEVEL SECURITY;  ALTER TABLE empresa_proceso FORCE ROW LEVEL SECURITY;
CREATE POLICY p_centro ON empresa_proceso
  USING (coc_sistema() OR EXISTS (SELECT 1 FROM empresa e WHERE e.id = empresa_id))
  WITH CHECK (coc_sistema() OR (EXISTS (SELECT 1 FROM empresa e WHERE e.id = empresa_id)
                                AND EXISTS (SELECT 1 FROM proceso p WHERE p.id = proceso_id)));

ALTER TABLE motorista_proceso ENABLE ROW LEVEL SECURITY;  ALTER TABLE motorista_proceso FORCE ROW LEVEL SECURITY;
CREATE POLICY p_centro ON motorista_proceso
  USING (coc_sistema() OR EXISTS (SELECT 1 FROM motorista m WHERE m.id = motorista_id))
  WITH CHECK (coc_sistema() OR (EXISTS (SELECT 1 FROM motorista m WHERE m.id = motorista_id)
                                AND EXISTS (SELECT 1 FROM proceso p WHERE p.id = proceso_id)));

ALTER TABLE motorista_bloqueo ENABLE ROW LEVEL SECURITY;  ALTER TABLE motorista_bloqueo FORCE ROW LEVEL SECURITY;
CREATE POLICY p_centro ON motorista_bloqueo
  USING (coc_sistema() OR EXISTS (SELECT 1 FROM motorista m WHERE m.id = motorista_id))
  WITH CHECK (coc_sistema() OR EXISTS (SELECT 1 FROM motorista m WHERE m.id = motorista_id));

ALTER TABLE ubicacion_proceso ENABLE ROW LEVEL SECURITY;  ALTER TABLE ubicacion_proceso FORCE ROW LEVEL SECURITY;
CREATE POLICY p_centro ON ubicacion_proceso
  USING (coc_sistema() OR EXISTS (SELECT 1 FROM ubicacion u WHERE u.id = ubicacion_id))
  WITH CHECK (coc_sistema() OR (EXISTS (SELECT 1 FROM ubicacion u WHERE u.id = ubicacion_id)
                                AND EXISTS (SELECT 1 FROM proceso p WHERE p.id = proceso_id)));

-- Viaje: todas sus referencias deben ser del mismo centro.
ALTER TABLE viaje ENABLE ROW LEVEL SECURITY;  ALTER TABLE viaje FORCE ROW LEVEL SECURITY;
CREATE POLICY p_centro ON viaje
  USING (coc_sistema() OR EXISTS (SELECT 1 FROM proceso p WHERE p.id = proceso_id))
  WITH CHECK (coc_sistema() OR (
        EXISTS (SELECT 1 FROM proceso p   WHERE p.id = proceso_id)
    AND EXISTS (SELECT 1 FROM motorista m WHERE m.id = motorista_id)
    AND EXISTS (SELECT 1 FROM unidad u    WHERE u.id = unidad_id)
    AND EXISTS (SELECT 1 FROM ubicacion o WHERE o.id = origen_id)
    AND EXISTS (SELECT 1 FROM ubicacion d WHERE d.id = destino_id)));

ALTER TABLE detencion ENABLE ROW LEVEL SECURITY;  ALTER TABLE detencion FORCE ROW LEVEL SECURITY;
CREATE POLICY p_centro ON detencion
  USING (coc_sistema() OR EXISTS (SELECT 1 FROM viaje v WHERE v.id = viaje_id))
  WITH CHECK (coc_sistema() OR EXISTS (SELECT 1 FROM viaje v WHERE v.id = viaje_id));

ALTER TABLE viaje_comentario ENABLE ROW LEVEL SECURITY;  ALTER TABLE viaje_comentario FORCE ROW LEVEL SECURITY;
CREATE POLICY p_centro ON viaje_comentario
  USING (coc_sistema() OR EXISTS (SELECT 1 FROM viaje v WHERE v.id = viaje_id))
  WITH CHECK (coc_sistema() OR EXISTS (SELECT 1 FROM viaje v WHERE v.id = viaje_id));

-- Pestañas: cada usuario ve solo las suyas.
ALTER TABLE grupo ENABLE ROW LEVEL SECURITY;  ALTER TABLE grupo FORCE ROW LEVEL SECURITY;
CREATE POLICY p_usuario ON grupo
  USING (coc_sistema() OR usuario_id = coc_usuario())
  WITH CHECK (coc_sistema() OR usuario_id = coc_usuario());

ALTER TABLE grupo_proceso ENABLE ROW LEVEL SECURITY;  ALTER TABLE grupo_proceso FORCE ROW LEVEL SECURITY;
CREATE POLICY p_usuario ON grupo_proceso
  USING (coc_sistema() OR EXISTS (SELECT 1 FROM grupo g WHERE g.id = grupo_id))
  WITH CHECK (coc_sistema() OR (EXISTS (SELECT 1 FROM grupo g WHERE g.id = grupo_id)
                                AND EXISTS (SELECT 1 FROM proceso p WHERE p.id = proceso_id)));

-- Monitoreo: todos los del centro ven quién monitoreó; cada uno solo registra lo suyo.
ALTER TABLE monitoreo_operador ENABLE ROW LEVEL SECURITY;  ALTER TABLE monitoreo_operador FORCE ROW LEVEL SECURITY;
CREATE POLICY p_centro ON monitoreo_operador
  USING (coc_sistema() OR EXISTS (SELECT 1 FROM proceso p WHERE p.id = proceso_id))
  WITH CHECK (coc_sistema() OR (usuario_id = coc_usuario() AND EXISTS (SELECT 1 FROM proceso p WHERE p.id = proceso_id)));
