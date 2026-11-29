-- =============================================================================
-- COC Panel · Datos de DEMOSTRACIÓN (esquema vigente: migraciones 001 + 002)
-- Placas, motoristas, DNI y empresas son FICTICIOS. No usar datos reales aquí.
-- Se carga solo si CARGAR_DATOS_DEMO=true y solo una vez.
-- =============================================================================

INSERT INTO proceso (codigo, nombre, color, orden) VALUES
    ('GRANEL',     'Granel',                        '#16a34a', 10),
    ('POLLO_VIVO', 'Pollo Vivo',                    '#ea580c', 20),
    ('MOLINOS',    'DIA Molinos Modernos',          '#ca8a04', 30),
    ('INCUBADORA', 'Incubadora',                    '#db2777', 40),
    ('ALDESA',     'Aldesa (Materia Prima)',        '#7c3aed', 50),
    ('BUQUE',      'Buque (Barco)',                 '#2563eb', 60),
    ('IMPO_EXPO',  'Importaciones - Exportaciones', '#0891b2', 70),
    ('LOGISTICA',  'Logística',                     '#dc2626', 80),
    ('AIS_BAKERY', 'AIS Bakery',                    '#9333ea', 90);

-- Pestañas de ejemplo (equivalen a los grupos del Calendario de Monitoreo)
INSERT INTO grupo (nombre, orden) VALUES ('Grupo 1', 1), ('Grupo 2', 2), ('Grupo 3', 3);
INSERT INTO grupo_proceso (grupo_id, proceso_id)
SELECT g.id, p.id
FROM (VALUES
    ('Grupo 1', 'GRANEL'), ('Grupo 1', 'POLLO_VIVO'), ('Grupo 1', 'MOLINOS'),
    ('Grupo 2', 'INCUBADORA'), ('Grupo 2', 'ALDESA'), ('Grupo 2', 'BUQUE'), ('Grupo 2', 'IMPO_EXPO'),
    ('Grupo 3', 'LOGISTICA'), ('Grupo 3', 'AIS_BAKERY')
) AS x (grupo, proceso)
JOIN grupo g   ON g.nombre = x.grupo
JOIN proceso p ON p.codigo = x.proceso;

INSERT INTO empresa (nombre, comentarios) VALUES
    ('Transportes Demo Norte', 'Demo: GPS en dos plataformas (una por proceso).'),
    ('Transportes Demo Sur',   NULL),
    ('Flota Propia (demo)',    'Demo: unidades propias de CMI.');

INSERT INTO empresa_proceso (empresa_id, proceso_id)
SELECT e.id, p.id
FROM (VALUES
    ('Transportes Demo Norte', 'GRANEL'), ('Transportes Demo Norte', 'BUQUE'),
    ('Transportes Demo Norte', 'IMPO_EXPO'), ('Transportes Demo Norte', 'ALDESA'),
    ('Transportes Demo Sur', 'POLLO_VIVO'), ('Transportes Demo Sur', 'ALDESA'), ('Transportes Demo Sur', 'BUQUE'),
    ('Flota Propia (demo)', 'INCUBADORA'), ('Flota Propia (demo)', 'LOGISTICA'), ('Flota Propia (demo)', 'AIS_BAKERY')
) AS x (empresa, proceso)
JOIN empresa e ON e.nombre = x.empresa
JOIN proceso p ON p.codigo = x.proceso;

INSERT INTO tipo_unidad (codigo, nombre, es_remolque) VALUES
    ('CABEZAL',   'Cabezal',                          FALSE),
    ('CAMION',    'Camión',                           FALSE),
    ('GRANELERA', 'Granelera (traileta con toldo)',   TRUE),
    ('PIPA',      'Pipa',                             TRUE),
    ('CHURUMBUL', 'Churumbul',                        FALSE),
    ('JAULERO',   'Camión jaulero',                   FALSE),
    ('THERMO',    'Furgón refrigerado (Thermo King)', TRUE),
    ('CAM_REF',   'Camión pequeño refrigerado',       FALSE),
    ('CAM_INC',   'Camioncito climatizado',           FALSE),
    ('CAJON',     'Cajón seco',                       TRUE)
ON CONFLICT (centro_id, codigo) DO NOTHING; -- Cabezal y Camión ya los crea la migración 005

INSERT INTO unidad (placa, numero_registro, tipo_unidad_id, empresa_id, proceso_id)
SELECT x.placa, x.reg, t.id, e.id, p.id
FROM (VALUES
    ('DEMO-1001', '101', 'PIPA',      'Transportes Demo Norte', 'GRANEL'),
    ('DEMO-1002', '102', 'CHURUMBUL', 'Transportes Demo Norte', 'GRANEL'),
    ('DEMO-2003', '203', 'JAULERO',   'Transportes Demo Sur',   'POLLO_VIVO'),
    ('DEMO-2004', '204', 'JAULERO',   'Transportes Demo Sur',   'POLLO_VIVO'),
    ('DEMO-3005', '305', 'CAM_INC',   'Flota Propia (demo)',    'INCUBADORA'),
    ('DEMO-1006', '106', 'GRANELERA', 'Transportes Demo Norte', 'BUQUE'),
    ('DEMO-2007', '207', 'GRANELERA', 'Transportes Demo Sur',   'ALDESA'),
    ('DEMO-3008', '308', 'THERMO',    'Flota Propia (demo)',    'LOGISTICA'),
    ('DEMO-3009', '309', 'CAM_REF',   'Flota Propia (demo)',    'LOGISTICA'),
    ('DEMO-1010', NULL,  'CABEZAL',   'Transportes Demo Norte', 'IMPO_EXPO'),
    ('TCB-1028',  '1028','CABEZAL',   'Transportes Demo Norte', 'GRANEL')
) AS x (placa, reg, tipo, empresa, proceso)
JOIN tipo_unidad t ON t.codigo = x.tipo
JOIN empresa e     ON e.nombre = x.empresa
JOIN proceso p     ON p.codigo = x.proceso;

INSERT INTO motorista (nombre1, nombre2, apellido1, apellido2, dni, telefono, empresa_id)
SELECT x.n1, x.n2, x.a1, x.a2, x.dni, x.tel, e.id
FROM (VALUES
    ('Mario',   'José',   'Demo', 'Uno',    '0000-0000-00001', '9000-0001', 'Transportes Demo Norte'),
    ('Luis',    NULL,     'Demo', 'Dos',    '0000-0000-00002', '9000-0002', 'Transportes Demo Norte'),
    ('Carlos',  'Andrés', 'Demo', 'Tres',   '0000-0000-00003', '9000-0003', 'Transportes Demo Sur'),
    ('Pedro',   NULL,     'Demo', 'Cuatro', '0000-0000-00004', '9000-0004', 'Transportes Demo Sur'),
    ('José',    'Luis',   'Demo', 'Cinco',  '0000-0000-00005', '9000-0005', 'Flota Propia (demo)'),
    ('Ana',     NULL,     'Demo', 'Seis',   '0000-0000-00006', '9000-0006', 'Flota Propia (demo)')
) AS x (n1, n2, a1, a2, dni, tel, empresa)
JOIN empresa e ON e.nombre = x.empresa;

INSERT INTO motorista_proceso (motorista_id, proceso_id)
SELECT m.id, p.id
FROM (VALUES
    ('0000-0000-00001', 'GRANEL'), ('0000-0000-00001', 'BUQUE'),
    ('0000-0000-00002', 'GRANEL'), ('0000-0000-00002', 'IMPO_EXPO'),
    ('0000-0000-00003', 'POLLO_VIVO'), ('0000-0000-00003', 'ALDESA'),
    ('0000-0000-00004', 'POLLO_VIVO'),
    ('0000-0000-00005', 'INCUBADORA'), ('0000-0000-00005', 'LOGISTICA'),
    ('0000-0000-00006', 'LOGISTICA'), ('0000-0000-00006', 'AIS_BAKERY')
) AS x (dni, proceso)
JOIN motorista m ON m.dni = x.dni
JOIN proceso p   ON p.codigo = x.proceso;

INSERT INTO ubicacion (nombre) VALUES
    ('Planta de Proceso Sosoa'), ('Planta ABA Granel'), ('Incubadora Comayagua'),
    ('Reproductora Támara'), ('Granja Demo 1'), ('Granja Demo 2'),
    ('Distribuidora Tiloarque'), ('Distribuidora San Pedro Sula'), ('Distribuidora Choluteca'),
    ('Terminal TEH Puerto Cortés'), ('Bodega Coalsa 2'), ('Cliente Demo'), ('Frontera Guatemala (demo)');

-- Tipos de plantel de la demo (los base los crea la migración 005)
INSERT INTO tipo_ubicacion (codigo, nombre) VALUES ('PUERTO', 'Puerto'), ('FRONTERA', 'Frontera / aduana')
ON CONFLICT (centro_id, codigo) DO NOTHING;

UPDATE ubicacion u SET tipo_ubicacion_id = t.id
FROM (VALUES
    ('Planta de Proceso Sosoa', 'PLANTA'), ('Planta ABA Granel', 'PLANTA'), ('Incubadora Comayagua', 'PLANTA'),
    ('Reproductora Támara', 'GRANJA'), ('Granja Demo 1', 'GRANJA'), ('Granja Demo 2', 'GRANJA'),
    ('Distribuidora Tiloarque', 'CD'), ('Distribuidora San Pedro Sula', 'CD'), ('Distribuidora Choluteca', 'CD'),
    ('Terminal TEH Puerto Cortés', 'PUERTO'), ('Bodega Coalsa 2', 'BODEGA'), ('Cliente Demo', 'CLIENTE'),
    ('Frontera Guatemala (demo)', 'FRONTERA')
) AS x (nombre, tipo)
JOIN tipo_ubicacion t ON t.codigo = x.tipo
WHERE u.nombre = x.nombre;

-- Coordenadas aproximadas de ciudades (ejemplo), enlace al mapa y comentarios
UPDATE ubicacion SET latitud = 15.8250, longitud = -87.9290,
       enlace_mapa = 'https://www.google.com/maps?q=15.8250,-87.9290',
       comentarios = 'Demo: punto de referencia en Puerto Cortés.'
 WHERE nombre = 'Planta ABA Granel';
UPDATE ubicacion SET latitud = 14.0723, longitud = -87.1921,
       enlace_mapa = 'https://www.google.com/maps?q=14.0723,-87.1921'
 WHERE nombre = 'Distribuidora Tiloarque';

-- Roles por proceso: Granel sale de Planta ABA Granel hacia granjas/clientes, etc.
INSERT INTO ubicacion_proceso (ubicacion_id, proceso_id, rol)
SELECT u.id, p.id, x.rol
FROM (VALUES
    ('Planta ABA Granel', 'GRANEL', 'ORIGEN'),
    ('Granja Demo 1', 'GRANEL', 'DESTINO'), ('Granja Demo 2', 'GRANEL', 'DESTINO'),
    ('Reproductora Támara', 'GRANEL', 'DESTINO'), ('Cliente Demo', 'GRANEL', 'DESTINO'),
    ('Granja Demo 1', 'POLLO_VIVO', 'ORIGEN'), ('Granja Demo 2', 'POLLO_VIVO', 'ORIGEN'),
    ('Planta de Proceso Sosoa', 'POLLO_VIVO', 'DESTINO'),
    ('Incubadora Comayagua', 'INCUBADORA', 'ORIGEN'), ('Incubadora Comayagua', 'INCUBADORA', 'DESTINO'),
    ('Granja Demo 1', 'INCUBADORA', 'DESTINO'), ('Granja Demo 2', 'INCUBADORA', 'DESTINO'),
    ('Reproductora Támara', 'INCUBADORA', 'DESTINO'),
    ('Terminal TEH Puerto Cortés', 'BUQUE', 'ORIGEN'), ('Planta ABA Granel', 'BUQUE', 'DESTINO'),
    ('Bodega Coalsa 2', 'ALDESA', 'ORIGEN'), ('Planta ABA Granel', 'ALDESA', 'DESTINO'),
    ('Planta de Proceso Sosoa', 'LOGISTICA', 'ORIGEN'), ('Distribuidora Tiloarque', 'LOGISTICA', 'ORIGEN'),
    ('Distribuidora Tiloarque', 'LOGISTICA', 'DESTINO'), ('Distribuidora San Pedro Sula', 'LOGISTICA', 'DESTINO'),
    ('Distribuidora Choluteca', 'LOGISTICA', 'DESTINO'), ('Cliente Demo', 'LOGISTICA', 'DESTINO'),
    ('Frontera Guatemala (demo)', 'IMPO_EXPO', 'ORIGEN'), ('Planta de Proceso Sosoa', 'IMPO_EXPO', 'DESTINO'),
    ('Planta ABA Granel', 'IMPO_EXPO', 'DESTINO')
) AS x (ubicacion, proceso, rol)
JOIN ubicacion u ON u.nombre = x.ubicacion
JOIN proceso p   ON p.codigo = x.proceso;

-- Viajes en ruta de ejemplo (coherentes con las reglas)
INSERT INTO viaje (proceso_id, motorista_id, unidad_id, origen_id, destino_id, salida_en, observaciones)
SELECT p.id, m.id, un.id, o.id, d.id, now() - x.hace, x.obs
FROM (VALUES
    ('GRANEL',     '0000-0000-00001', 'DEMO-1001', 'Planta ABA Granel',          'Granja Demo 1',                interval '95 minutes',  'Alimento engorde'),
    ('GRANEL',     '0000-0000-00002', 'DEMO-1002', 'Planta ABA Granel',          'Cliente Demo',                 interval '40 minutes',  NULL),
    ('POLLO_VIVO', '0000-0000-00003', 'DEMO-2003', 'Granja Demo 1',              'Planta de Proceso Sosoa',      interval '70 minutes',  NULL),
    ('POLLO_VIVO', '0000-0000-00004', 'DEMO-2004', 'Granja Demo 2',              'Planta de Proceso Sosoa',      interval '25 minutes',  NULL),
    ('INCUBADORA', '0000-0000-00005', 'DEMO-3005', 'Incubadora Comayagua',       'Granja Demo 2',                interval '50 minutes',  'Pollitos'),
    ('BUQUE',      '0000-0000-00001', 'DEMO-1006', 'Terminal TEH Puerto Cortés', 'Planta ABA Granel',            interval '35 minutes',  'Soya'),
    ('ALDESA',     '0000-0000-00003', 'DEMO-2007', 'Bodega Coalsa 2',            'Planta ABA Granel',            interval '15 minutes',  'DDGS'),
    ('LOGISTICA',  '0000-0000-00006', 'DEMO-3008', 'Planta de Proceso Sosoa',    'Distribuidora San Pedro Sula', interval '120 minutes', NULL),
    ('LOGISTICA',  '0000-0000-00005', 'DEMO-3009', 'Distribuidora Tiloarque',    'Cliente Demo',                 interval '30 minutes',  NULL),
    ('IMPO_EXPO',  '0000-0000-00002', 'DEMO-1010', 'Frontera Guatemala (demo)',  'Planta de Proceso Sosoa',      interval '200 minutes', 'Importación demo')
) AS x (proceso, dni, placa, origen, destino, hace, obs)
JOIN proceso p    ON p.codigo  = x.proceso
JOIN motorista m  ON m.dni     = x.dni
JOIN unidad un    ON un.placa  = x.placa
JOIN ubicacion o  ON o.nombre  = x.origen
JOIN ubicacion d  ON d.nombre  = x.destino;

-- Algunos viajes ya finalizados (para el historial), con una detención cada uno
WITH nuevos AS (
    INSERT INTO viaje (proceso_id, motorista_id, unidad_id, origen_id, destino_id, estado_viaje_id,
                       salida_en, llegada_en, observaciones, observacion_final)
    SELECT p.id, m.id, un.id, o.id, d.id, 2, now() - x.salida, now() - x.llegada, NULL, x.fin
    FROM (VALUES
        ('GRANEL',     '0000-0000-00001', 'TCB-1028',  'Planta ABA Granel',       'Granja Demo 2',                interval '2 days',  interval '2 days' - interval '3 hours', 'Sin novedad'),
        ('POLLO_VIVO', '0000-0000-00004', 'DEMO-2004', 'Granja Demo 1',           'Planta de Proceso Sosoa',      interval '1 day',   interval '1 day' - interval '2 hours',  'Llegó con retraso por lluvia'),
        ('LOGISTICA',  '0000-0000-00006', 'DEMO-3008', 'Planta de Proceso Sosoa', 'Distribuidora Choluteca',      interval '5 hours', interval '1 hour',                      NULL)
    ) AS x (proceso, dni, placa, origen, destino, salida, llegada, fin)
    JOIN proceso p    ON p.codigo  = x.proceso
    JOIN motorista m  ON m.dni     = x.dni
    JOIN unidad un    ON un.placa  = x.placa
    JOIN ubicacion o  ON o.nombre  = x.origen
    JOIN ubicacion d  ON d.nombre  = x.destino
    RETURNING id, salida_en
)
INSERT INTO detencion (viaje_id, inicio_en, fin_en, motivo)
SELECT id, salida_en + interval '40 minutes', salida_en + interval '52 minutes', 'Demo: revisión en retén'
FROM nuevos;

-- Umbrales propios de ejemplo (Pollo Vivo es más estricto)
INSERT INTO umbral_detencion (proceso_id, minutos, mensaje) VALUES
    ((SELECT id FROM proceso WHERE codigo = 'POLLO_VIVO'), 3, 'Pollo vivo: llamar al motorista (riesgo de asfixia)'),
    ((SELECT id FROM proceso WHERE codigo = 'POLLO_VIVO'), 8, 'Pollo vivo: llamar al coordinador de seguridad de la zona');
