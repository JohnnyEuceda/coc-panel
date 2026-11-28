import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAhora } from '../shared/hooks/useAhora';
import { usePersistente } from '../shared/hooks/usePersistente';
import {
  notificacionesDisponibles,
  pedirPermisoNotificaciones,
  prepararAudio,
} from '../shared/lib/avisos';
import { apiDetenciones } from '../features/detenciones/api';
import { ConfiguracionUmbrales } from '../features/detenciones/ConfiguracionUmbrales';
import { PanelAlertas } from '../features/detenciones/PanelAlertas';
import type { UmbralConfigurado } from '../features/detenciones/tipos';
import { useAlertasDetencion } from '../features/detenciones/useAlertasDetencion';
import { apiProcesos } from '../features/procesos/api';
import { SelectorProcesos } from '../features/procesos/SelectorProcesos';
import type { Proceso } from '../features/procesos/tipos';
import { apiViajes } from '../features/viajes/api';
import { FormularioViaje } from '../features/viajes/FormularioViaje';
import { TablaViajes } from '../features/viajes/TablaViajes';
import type { Viaje } from '../features/viajes/tipos';
import { useViajes } from '../features/viajes/useViajes';

type Modal = 'viaje' | 'umbrales' | null;

/**
 * Capa de aplicación del frontend: compone las features. Cada feature
 * (procesos, viajes, detenciones) vive en su carpeta y no conoce esta pantalla.
 */
export function App() {
  const [procesos, setProcesos] = useState<Proceso[]>([]);
  const [umbrales, setUmbrales] = useState<UmbralConfigurado[]>([]);
  const [seleccion, setSeleccion] = usePersistente<number[]>('coc.procesos.seleccionados', []);
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<number | null>(null);
  const [modal, setModal] = useState<Modal>(null);
  const [permiso, setPermiso] = useState<NotificationPermission | 'no-disponible'>(
    notificacionesDisponibles() ? Notification.permission : 'no-disponible',
  );

  useEffect(() => {
    Promise.all([apiProcesos.listar(), apiDetenciones.listarUmbrales()]).then(
      ([p, u]) => {
        setProcesos(p);
        setUmbrales(u);
      },
      (e: Error) => setErrorGeneral(`No se pudo conectar con la API: ${e.message}`),
    );
  }, []);

  // Solo ids que existan (por si se desactivó un proceso guardado en la selección).
  const seleccionValida = useMemo(
    () => seleccion.filter((id) => procesos.some((p) => p.id === id)),
    [seleccion, procesos],
  );

  const { viajes, desfaseMs, cargando, error, recargar } = useViajes(seleccionValida);
  const ahora = useAhora(desfaseMs);
  const { alertas, descartar, descartarDeViaje } = useAlertasDetencion(viajes, umbrales, ahora);

  const ejecutar = useCallback(
    async (viaje: Viaje, accion: () => Promise<unknown>) => {
      prepararAudio(); // el primer clic habilita el sonido de las alertas
      setOcupado(viaje.id);
      setErrorGeneral(null);
      try {
        await accion();
        await recargar();
      } catch (e) {
        setErrorGeneral((e as Error).message);
      } finally {
        setOcupado(null);
      }
    },
    [recargar],
  );

  const detener = (v: Viaje) => ejecutar(v, () => apiDetenciones.iniciar(v.id));

  const reanudar = (v: Viaje) =>
    ejecutar(v, async () => {
      if (!v.detencionActiva) return;
      const motivo = window.prompt(`¿Motivo de la detención de ${v.unidad.placa}? (opcional)`) ?? undefined;
      await apiDetenciones.finalizar(v.detencionActiva.id, motivo);
      descartarDeViaje(v.id);
    });

  const finalizar = (v: Viaje) => {
    if (!window.confirm(`¿Marcar el viaje de ${v.unidad.placa} como finalizado (llegó a destino)?`)) return;
    void ejecutar(v, async () => {
      await apiViajes.finalizar(v.id);
      descartarDeViaje(v.id);
    });
  };

  const detenidos = viajes.filter((v) => v.detencionActiva).length;

  return (
    <div className="app" onClick={prepararAudio}>
      <header className="cabecera">
        <div>
          <h1>🛰️ COC Panel</h1>
          <span className="cabecera__sub">Centro de Operaciones y Control · Monitoreo de viajes</span>
        </div>
        <div className="cabecera__lado">
          <span className="reloj mono">
            {new Date(ahora).toLocaleTimeString('es-HN', { hour12: false })}
          </span>
          {permiso === 'default' && (
            <button
              className="boton boton--secundario"
              onClick={async () => setPermiso(await pedirPermisoNotificaciones())}
            >
              🔔 Activar notificaciones
            </button>
          )}
          <button className="boton boton--secundario" onClick={() => setModal('umbrales')}>
            ⏱ Tiempos
          </button>
          <button className="boton" onClick={() => setModal('viaje')} disabled={procesos.length === 0}>
            ➕ Registrar viaje
          </button>
        </div>
      </header>

      <main className="contenido">
        {errorGeneral && (
          <p className="error error--barra" role="alert">
            {errorGeneral}
            <button className="boton boton--fantasma" onClick={() => setErrorGeneral(null)}>
              ✕
            </button>
          </p>
        )}

        <PanelAlertas alertas={alertas} onDescartar={descartar} />

        <SelectorProcesos procesos={procesos} seleccionados={seleccionValida} onCambiar={setSeleccion} />

        <section className="tarjeta">
          <div className="tarjeta__titulo">
            <h2>Viajes en ruta</h2>
            <span className="contadores">
              {viajes.length} viajes · <strong className={detenidos ? 'texto-peligro' : ''}>{detenidos} detenidos</strong>
              {cargando && ' · actualizando…'}
            </span>
          </div>
          {error && <p className="error">{error}</p>}
          {seleccionValida.length === 0 ? (
            <p className="vacio">Selecciona uno o más procesos (o un grupo) para ver sus viajes.</p>
          ) : (
            <TablaViajes
              viajes={viajes}
              umbrales={umbrales}
              ahora={ahora}
              ocupado={ocupado}
              onDetener={detener}
              onReanudar={reanudar}
              onFinalizar={finalizar}
            />
          )}
        </section>
      </main>

      {modal === 'viaje' && (
        <FormularioViaje
          procesos={procesos}
          procesoSugerido={seleccionValida.length === 1 ? seleccionValida[0]! : null}
          onCerrar={() => setModal(null)}
          onRegistrado={() => {
            setModal(null);
            void recargar();
          }}
        />
      )}

      {modal === 'umbrales' && (
        <ConfiguracionUmbrales
          procesos={procesos}
          umbrales={umbrales}
          onGuardado={(u) => setUmbrales(u)}
          onCerrar={() => setModal(null)}
        />
      )}
    </div>
  );
}
