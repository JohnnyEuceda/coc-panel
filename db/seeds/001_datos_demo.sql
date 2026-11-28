-- =============================================================================
-- COC Panel · Datos de DEMOSTRACIÓN
-- Placas, motoristas y proveedores son FICTICIOS. No usar datos reales aquí.
-- Se carga solo si CARGAR_DATOS_DEMO=true y solo una vez.
-- =============================================================================

INSERT INTO grupo_informe (codigo, nombre, orden) VALUES
    ('1', 'Grupo 1', 1),
    ('2', 'Grupo 2', 2),
    ('3', 'Grupo 3', 3);

INSERT INTO proceso (codigo, nombre, grupo_informe_id, color, orden, plantilla_bitacora) VALUES
    ('GRANEL',      'Granel',                       (SELECT id FROM grupo_informe WHERE codigo = '1'), '#16a34a', 10,
     'https://portalcmi.sharepoint.com/teams/CentrodeMonitoreo/Documentos%20compartidos/Informes/1.%20Granel/{yyyy}/{MM}%20{Mes}/Control%20de%20Tiempo%20Granel%20{dd}-{MM}-{yyyy}.xlsx?web=1'),
    ('POLLO_VIVO',  'Pollo Vivo',                   (SELECT id FROM grupo_informe WHERE codigo = '1'), '#ea580c', 20, NULL),
    ('MOLINOS',     'DIA Molinos Modernos',         (SELECT id FROM grupo_informe WHERE codigo = '1'), '#ca8a04', 30, NULL),
    ('INCUBADORA',  'Incubadora',                   (SELECT id FROM grupo_informe WHERE codigo = '2'), '#db2777', 40, NULL),
    ('ALDESA',      'Aldesa (Materia Prima)',       (SELECT id FROM grupo_informe WHERE codigo = '2'), '#7c3aed', 50, NULL),
    ('BUQUE',       'Buque (Barco)',                (SELECT id FROM grupo_informe WHERE codigo = '2'), '#2563eb', 60, NULL),
    ('IMPO_EXPO',   'Importaciones - Exportaciones', (SELECT id FROM grupo_informe WHERE codigo = '2'), '#0891b2', 70, NULL),
    ('LOGISTICA',   'Logística',                    (SELECT id FROM grupo_informe WHERE codigo = '3'), '#dc2626', 80, NULL),
    ('AIS_BAKERY',  'AIS Bakery',                   (SELECT id FROM grupo_informe WHERE codigo = '3'), '#9333ea', 90, NULL);

INSERT INTO proveedor (nombre, telefono) VALUES
    ('Transportes Demo Norte', '0000-0001'),
    ('Transportes Demo Sur',   '0000-0002'),
    ('Flota Propia (demo)',    '0000-0003');

INSERT INTO tipo_unidad (codigo, nombre, es_remolque) VALUES
    ('CABEZAL',   'Cabezal',                         FALSE),
    ('GRANELERA', 'Granelera (traileta con toldo)',  TRUE),
    ('PIPA',      'Pipa',                            TRUE),
    ('CHURUMBUL', 'Churumbul',                       FALSE),
    ('JAULERO',   'Camión jaulero',                  FALSE),
    ('THERMO',    'Furgón refrigerado (Thermo King)', TRUE),
    ('CAM_REF',   'Camión pequeño refrigerado',      FALSE),
    ('CAM_INC',   'Camioncito climatizado',          FALSE),
    ('CAJON',     'Cajón seco',                      TRUE);

INSERT INTO tipo_ubicacion (codigo, nombre) VALUES
    ('PLANTA',        'Planta'),
    ('INCUBADORA',    'Incubadora'),
    ('REPRODUCTORA',  'Reproductora'),
    ('GRANJA',        'Granja'),
    ('DISTRIBUIDORA', 'Distribuidora / CD'),
    ('BODEGA',        'Bodega externa'),
    ('PUERTO',        'Puerto'),
    ('CLIENTE',       'Cliente'),
    ('FRONTERA',      'Frontera');

INSERT INTO ubicacion (codigo, nombre, tipo_ubicacion_id, municipio) VALUES
    ('SOSOA',     'Planta de Proceso Sosoa',     (SELECT id FROM tipo_ubicacion WHERE codigo = 'PLANTA'),        NULL),
    ('GRANEL',    'Planta ABA Granel',           (SELECT id FROM tipo_ubicacion WHERE codigo = 'PLANTA'),        'Puerto Cortés'),
    ('INC_CMY',   'Incubadora Comayagua',        (SELECT id FROM tipo_ubicacion WHERE codigo = 'INCUBADORA'),    'Comayagua'),
    ('INC_SOS',   'Incubadora Sosoa',            (SELECT id FROM tipo_ubicacion WHERE codigo = 'INCUBADORA'),    NULL),
    ('REP_TAM',   'Reproductora Támara',         (SELECT id FROM tipo_ubicacion WHERE codigo = 'REPRODUCTORA'),  NULL),
    ('GRJ_DEMO1', 'Granja Demo 1',               (SELECT id FROM tipo_ubicacion WHERE codigo = 'GRANJA'),        NULL),
    ('GRJ_DEMO2', 'Granja Demo 2',               (SELECT id FROM tipo_ubicacion WHERE codigo = 'GRANJA'),        NULL),
    ('TLQ',       'Distribuidora Tiloarque',     (SELECT id FROM tipo_ubicacion WHERE codigo = 'DISTRIBUIDORA'), 'Tegucigalpa'),
    ('SPS',       'Distribuidora San Pedro Sula', (SELECT id FROM tipo_ubicacion WHERE codigo = 'DISTRIBUIDORA'), 'San Pedro Sula'),
    ('CHO',       'Distribuidora Choluteca',     (SELECT id FROM tipo_ubicacion WHERE codigo = 'DISTRIBUIDORA'), 'Choluteca'),
    ('TEH',       'Terminal TEH Puerto Cortés',  (SELECT id FROM tipo_ubicacion WHERE codigo = 'PUERTO'),        'Puerto Cortés'),
    ('BOD_COA2',  'Bodega Coalsa 2',             (SELECT id FROM tipo_ubicacion WHERE codigo = 'BODEGA'),        'Puerto Cortés'),
    ('CLI_DEMO',  'Cliente Demo',                (SELECT id FROM tipo_ubicacion WHERE codigo = 'CLIENTE'),       NULL),
    ('FRONT_GT',  'Frontera Guatemala (demo)',   (SELECT id FROM tipo_ubicacion WHERE codigo = 'FRONTERA'),      NULL);

INSERT INTO unidad (placa, tipo_unidad_id, proveedor_id) VALUES
    ('DEMO-001', (SELECT id FROM tipo_unidad WHERE codigo = 'PIPA'),      (SELECT id FROM proveedor WHERE nombre = 'Transportes Demo Norte')),
    ('DEMO-002', (SELECT id FROM tipo_unidad WHERE codigo = 'CHURUMBUL'), (SELECT id FROM proveedor WHERE nombre = 'Transportes Demo Norte')),
    ('DEMO-003', (SELECT id FROM tipo_unidad WHERE codigo = 'JAULERO'),   (SELECT id FROM proveedor WHERE nombre = 'Transportes Demo Sur')),
    ('DEMO-004', (SELECT id FROM tipo_unidad WHERE codigo = 'JAULERO'),   (SELECT id FROM proveedor WHERE nombre = 'Transportes Demo Sur')),
    ('DEMO-005', (SELECT id FROM tipo_unidad WHERE codigo = 'CAM_INC'),   (SELECT id FROM proveedor WHERE nombre = 'Flota Propia (demo)')),
    ('DEMO-006', (SELECT id FROM tipo_unidad WHERE codigo = 'GRANELERA'), (SELECT id FROM proveedor WHERE nombre = 'Transportes Demo Norte')),
    ('DEMO-007', (SELECT id FROM tipo_unidad WHERE codigo = 'GRANELERA'), (SELECT id FROM proveedor WHERE nombre = 'Transportes Demo Sur')),
    ('DEMO-008', (SELECT id FROM tipo_unidad WHERE codigo = 'THERMO'),    (SELECT id FROM proveedor WHERE nombre = 'Flota Propia (demo)')),
    ('DEMO-009', (SELECT id FROM tipo_unidad WHERE codigo = 'CAM_REF'),   (SELECT id FROM proveedor WHERE nombre = 'Flota Propia (demo)')),
    ('DEMO-010', (SELECT id FROM tipo_unidad WHERE codigo = 'CAJON'),     (SELECT id FROM proveedor WHERE nombre = 'Transportes Demo Norte'));

INSERT INTO motorista (nombre, telefono, proveedor_id) VALUES
    ('Motorista Demo Uno',    '0000-1001', (SELECT id FROM proveedor WHERE nombre = 'Transportes Demo Norte')),
    ('Motorista Demo Dos',    '0000-1002', (SELECT id FROM proveedor WHERE nombre = 'Transportes Demo Norte')),
    ('Motorista Demo Tres',   '0000-1003', (SELECT id FROM proveedor WHERE nombre = 'Transportes Demo Sur')),
    ('Motorista Demo Cuatro', '0000-1004', (SELECT id FROM proveedor WHERE nombre = 'Transportes Demo Sur')),
    ('Motorista Demo Cinco',  '0000-1005', (SELECT id FROM proveedor WHERE nombre = 'Flota Propia (demo)')),
    ('Motorista Demo Seis',   '0000-1006', (SELECT id FROM proveedor WHERE nombre = 'Flota Propia (demo)'));

-- Viajes en ruta de ejemplo (salidas escalonadas en el pasado reciente)
INSERT INTO viaje (proceso_id, motorista_id, unidad_id, origen_id, destino_id, salida_en, observaciones)
SELECT p.id, m.id, u.id, o.id, d.id, now() - v.hace, v.obs
FROM (VALUES
    ('GRANEL',     'Motorista Demo Uno',    'DEMO-001', 'GRANEL',  'GRJ_DEMO1', interval '95 minutes', 'Alimento engorde'),
    ('GRANEL',     'Motorista Demo Dos',    'DEMO-002', 'GRANEL',  'CLI_DEMO',  interval '40 minutes', NULL),
    ('POLLO_VIVO', 'Motorista Demo Tres',   'DEMO-003', 'GRJ_DEMO1', 'SOSOA',   interval '70 minutes', NULL),
    ('POLLO_VIVO', 'Motorista Demo Cuatro', 'DEMO-004', 'GRJ_DEMO2', 'SOSOA',   interval '25 minutes', NULL),
    ('INCUBADORA', 'Motorista Demo Cinco',  'DEMO-005', 'INC_CMY', 'GRJ_DEMO2', interval '50 minutes', 'Pollitos'),
    ('BUQUE',      'Motorista Demo Uno',    'DEMO-006', 'TEH',     'GRANEL',    interval '35 minutes', 'Soya'),
    ('ALDESA',     'Motorista Demo Tres',   'DEMO-007', 'BOD_COA2','GRANEL',    interval '15 minutes', 'DDGS'),
    ('LOGISTICA',  'Motorista Demo Seis',   'DEMO-008', 'SOSOA',   'SPS',       interval '120 minutes', NULL),
    ('LOGISTICA',  'Motorista Demo Cinco',  'DEMO-009', 'TLQ',     'CLI_DEMO',  interval '30 minutes', NULL),
    ('IMPO_EXPO',  'Motorista Demo Dos',    'DEMO-010', 'FRONT_GT','SOSOA',     interval '200 minutes', 'Importación demo')
) AS v (proceso, motorista, placa, origen, destino, hace, obs)
JOIN proceso   p ON p.codigo = v.proceso
JOIN motorista m ON m.nombre = v.motorista
JOIN unidad    u ON u.placa  = v.placa
JOIN ubicacion o ON o.codigo = v.origen
JOIN ubicacion d ON d.codigo = v.destino;

-- Ejemplo de umbrales propios de un proceso (Pollo Vivo es más estricto)
INSERT INTO umbral_detencion (proceso_id, minutos, mensaje) VALUES
    ((SELECT id FROM proceso WHERE codigo = 'POLLO_VIVO'), 3,  'Pollo vivo: llamar al motorista (riesgo de asfixia)'),
    ((SELECT id FROM proceso WHERE codigo = 'POLLO_VIVO'), 8,  'Pollo vivo: llamar al coordinador de seguridad de la zona');
