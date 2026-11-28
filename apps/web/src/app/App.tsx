import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAhora } from '../shared/hooks/useAhora';
import { useTema } from '../shared/hooks/useTema';
import { notificacionesDisponibles, pedirPermisoNotificaciones, prepararAudio } from '../shared/lib/avisos';
import { apiDetenciones } from '../features/detenciones/api';
import { PanelAlertas } from '../features/detenciones/PanelAlertas';
import type { UmbralConfigurado } from '../features/detenciones/tipos';
import { useAlertasDetencion } from '../features/detenciones/useAlertasDetencion';
import { apiGrupos, type Grupo } from '../features/grupos/api';
import type { PestanaActiva } from '../features/grupos/PestanasGrupos';
import { VistaMotoristas } from '../features/motoristas/VistaMotoristas';
import { apiProcesos } from '../features/procesos/api';
import type { Proceso } from '../features/procesos/tipos';
import { apiResumen, type Resumen } from '../features/resumen/TarjetasResumen';
import { FormularioViaje } from '../features/viajes/FormularioViaje';
import { useViajes } from '../features/viajes/useViajes';
import { VistaHistorial } from '../features/viajes/VistaHistorial';
import { VistaCatalogos } from './VistaCatalogos';
import { VistaConfiguracion } from './VistaConfiguracion';
import { VistaMonitoreo } from './VistaMonitoreo';

type Vista = 'monitoreo' | 'historial' | 'motoristas' | 'catalogos' | 'configuracion';

const VISTAS: { id: Vista; etiqueta: string }[] = [
  { id: 'monitoreo', etiqueta: '🛰️ Monitoreo' },
  { id: 'historial', etiqueta: '📜 Historial' },
  { id: 'motoristas', etiqueta: '👤 Motoristas' },
  { id: 'catalogos', etiqueta: '🚛 Catálogos' },
  { id: 'configuracion', etiqueta: '⚙️ Configuración' },
];

const REFRESCO_RESUMEN_MS = 30_000;

/**
 * Capa de aplicación del frontend: carga lo compartido (procesos, grupos,
 * umbrales, viajes en ruta), mantiene las alertas activas en cualquier
 * pantalla y compone las vistas de cada feature.
 */
export function App() {
  const [tema, alternarTema] = useTema();
  const [vista, setVista] = useState<Vista>('monitoreo');
  const [pestana, setPestana] = useState<PestanaActiva>('todos');
  const [procesos, setProcesos] = useState<Proceso[]>([]);
  const [grupos, setGrupos] = useState<Grupo[]>([]);
  const [umbrales, setUmbrales] = useState<UmbralConfigurado[]>([]);
  const [resumen, setResumen] = useState<Resumen | null>(null);
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [nuevoViaje, setNuevoViaje] = useState(false);
  const [permiso, setPermiso] = useState<NotificationPermission | 'no-disponible'>(
    notificacionesDisponibles() ? Notification.permission : 'no-disponible',
  );

  const cargarProcesos = useCallback(async () => {
    try {
      setProcesos(await apiProcesos.listar());
    } catch (e) {
      setErrorGeneral(`No se pudo conectar con la API: ${(e as Error).message}`);
    }
  }, []);

  const cargarResumen = useCallback(async () => {
    try {
      setResumen(await apiResumen.obtener());
    } catch {
      /* el resumen no es crítico */
    }
  }, []);

  useEffect(() => {
    void cargarProcesos();
    void cargarResumen();
    apiGrupos.listar().then(setGrupos, () => undefined);
    apiDetenciones.listarUmbrales().then(setUmbrales, () => undefined);
    const intervalo = window.setInterval(() => void cargarResumen(), REFRESCO_RESUMEN_MS);
    return () => window.clearInterval(intervalo);
  }, [cargarProcesos, cargarResumen]);

  // Las alertas vigilan TODOS los procesos activos, en cualquier pantalla.
  const idsActivos = useMemo(() => procesos.filter((p) => p.activo).map((p) => p.id), [procesos]);
  const { viajes, desfaseMs, cargando, error, recargar } = useViajes(idsActivos);
  const ahora = useAhora(desfaseMs);
  const { alertas, descartar, descartarDeViaje } = useAlertasDetencion(viajes, umbrales, ahora);

  const alCambiar = useCallback(async () => {
    await Promise.all([recargar(), cargarResumen()]);
  }, [recargar, cargarResumen]);

  const procesoSugerido = typeof pestana === 'number' ? grupos.find((g) => g.id === pestana)?.procesoIds : undefined;

  return (
    <div className="app" onClick={prepararAudio}>
      <header className="cabecera">
        <div className="cabecera__marca">
          <h1>🛰️ COC Panel</h1>
          <span className="cabecera__sub">Centro de Operaciones y Control</span>
        </div>
        <nav className="navegacion" aria-label="Secciones">
          {VISTAS.map((v) => (
            <button
              key={v.id}
              className={`navegacion__item ${vista === v.id ? 'navegacion__item--activo' : ''}`}
              onClick={() => setVista(v.id)}
              aria-current={vista === v.id ? 'page' : undefined}
            >
              {v.etiqueta}
            </button>
          ))}
        </nav>
        <div className="cabecera__lado">
          <span className="reloj mono">{new Date(ahora).toLocaleTimeString('es-HN', { hour12: false })}</span>
          {permiso === 'default' && (
            <button className="boton boton--secundario" onClick={async () => setPermiso(await pedirPermisoNotificaciones())}>
              🔔 Notificaciones
            </button>
          )}
          <button
            className="boton boton--secundario"
            onClick={alternarTema}
            title={tema === 'claro' ? 'Cambiar a modo noche' : 'Cambiar a modo día'}
            aria-label="Cambiar tema"
          >
            {tema === 'claro' ? '🌙' : '☀️'}
          </button>
          <button className="boton" onClick={() => setNuevoViaje(true)} disabled={procesos.length === 0}>
            🚚 Nuevo viaje
          </button>
        </div>
      </header>

      <main className="contenido">
        {(errorGeneral || error) && (
          <p className="error error--barra" role="alert">
            {errorGeneral ?? error}
            <button className="boton boton--fantasma" onClick={() => setErrorGeneral(null)}>
              ✕
            </button>
          </p>
        )}

        <PanelAlertas alertas={alertas} onDescartar={descartar} />

        {vista === 'monitoreo' && (
          <VistaMonitoreo
            procesos={procesos}
            grupos={grupos}
            setGrupos={setGrupos}
            pestana={pestana}
            setPestana={setPestana}
            viajes={viajes}
            umbrales={umbrales}
            resumen={resumen}
            ahora={ahora}
            cargando={cargando}
            onCambio={alCambiar}
            onDescartarAlertas={descartarDeViaje}
            onError={setErrorGeneral}
          />
        )}
        {vista === 'historial' && <VistaHistorial procesos={procesos} onCambio={() => void alCambiar()} />}
        {vista === 'motoristas' && <VistaMotoristas procesos={procesos} />}
        {vista === 'catalogos' && <VistaCatalogos procesos={procesos} />}
        {vista === 'configuracion' && (
          <VistaConfiguracion
            procesos={procesos}
            umbrales={umbrales}
            onProcesosCambiados={async () => {
              await cargarProcesos();
              await alCambiar();
            }}
            onUmbralesGuardados={setUmbrales}
          />
        )}
      </main>

      {nuevoViaje && (
        <FormularioViaje
          procesos={procesos}
          procesoSugerido={procesoSugerido?.length === 1 ? procesoSugerido[0] : null}
          onCerrar={() => setNuevoViaje(false)}
          onGuardado={() => {
            setNuevoViaje(false);
            void alCambiar();
          }}
        />
      )}
    </div>
  );
}
