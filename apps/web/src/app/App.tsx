import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAhora } from '../shared/hooks/useAhora';
import { usePersistente } from '../shared/hooks/usePersistente';
import { useTema } from '../shared/hooks/useTema';
import { notificacionesDisponibles, pedirPermisoNotificaciones, prepararAudio } from '../shared/lib/avisos';
import { IconoAgregar, IconoCampana, IconoCerrar, IconoLuna, IconoSol, TAM_ICONO } from '../shared/ui/iconos';
import { apiDetenciones } from '../features/detenciones/api';
import type { UmbralConfigurado } from '../features/detenciones/tipos';
import { useAlertasDetencion } from '../features/detenciones/useAlertasDetencion';
import { VistaEmpresas } from '../features/empresas/VistaEmpresas';
import { VistaEstadisticas } from '../features/estadisticas/VistaEstadisticas';
import { apiGrupos, type Grupo } from '../features/grupos/api';
import type { PestanaActiva } from '../features/grupos/PestanasGrupos';
import { VistaMotoristas } from '../features/motoristas/VistaMotoristas';
import { VistaPlanteles } from '../features/planteles/VistaPlanteles';
import { apiProcesos } from '../features/procesos/api';
import type { Proceso } from '../features/procesos/tipos';
import { VistaUnidades } from '../features/unidades/VistaUnidades';
import { FormularioViaje } from '../features/viajes/FormularioViaje';
import { useViajes } from '../features/viajes/useViajes';
import { VistaHistorial } from '../features/viajes/VistaHistorial';
import { MenuUsuario } from '../features/acceso/MenuUsuario';
import { useSesion } from '../features/acceso/sesion';
import { VistaCentros } from '../features/centros/VistaCentros';
import { VistaRoles } from '../features/usuarios/VistaRoles';
import { VistaUsuarios } from '../features/usuarios/VistaUsuarios';
import { MenuLateral } from './MenuLateral';
import { ITEMS_MENU, MENU, menuPara, type Vista } from './navegacion';
import { VistaConfiguracion } from './VistaConfiguracion';
import { VistaMonitoreo } from './VistaMonitoreo';

/**
 * Capa de aplicación del frontend: menú lateral, barra superior, datos
 * compartidos (procesos, grupos, umbrales, viajes en ruta) y las vistas.
 * El sonido y la notificación de las alertas funcionan en cualquier vista;
 * las tarjetas de alerta se muestran solo en Monitoreo.
 */
export function App() {
  const [tema, alternarTema] = useTema();
  const { usuario, puede } = useSesion();
  const vistasPermitidas = useMemo(
    () => menuPara(usuario.esGlobal, puede).flatMap((g) => g.items.map((i) => i.id)),
    [usuario, puede],
  );
  const [vistaElegida, setVista] = useState<Vista>('monitoreo');
  // Si el rol no permite la vista elegida, se muestra la primera permitida.
  const vista: Vista = vistasPermitidas.includes(vistaElegida) ? vistaElegida : (vistasPermitidas[0] ?? 'configuracion');
  const veMonitoreo = puede('monitoreo.ver');
  const [menuColapsado, setMenuColapsado] = usePersistente('coc.menu.colapsado', false);
  const [pestana, setPestana] = useState<PestanaActiva>('todos');
  const [procesos, setProcesos] = useState<Proceso[]>([]);
  const [grupos, setGrupos] = useState<Grupo[]>([]);
  const [umbrales, setUmbrales] = useState<UmbralConfigurado[]>([]);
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

  useEffect(() => {
    void cargarProcesos();
    if (veMonitoreo) apiGrupos.listar().then(setGrupos, () => undefined);
    apiDetenciones.listarUmbrales().then(setUmbrales, () => undefined);
  }, [cargarProcesos, veMonitoreo]);

  const idsActivos = useMemo(
    () => (veMonitoreo ? procesos.filter((p) => p.activo).map((p) => p.id) : []),
    [procesos, veMonitoreo],
  );
  const { viajes, desfaseMs, cargando, error, recargar } = useViajes(idsActivos);
  const ahora = useAhora(desfaseMs);
  const { alertas, descartar, descartarDeViaje } = useAlertasDetencion(viajes, umbrales, ahora);
  const detenidos = viajes.filter((v) => v.detencionActiva).length;

  const procesoSugerido = typeof pestana === 'number' ? grupos.find((g) => g.id === pestana)?.procesoIds : undefined;
  const titulo = ITEMS_MENU.find((i) => i.id === vista);
  const IconoTitulo = titulo?.icono;
  const grupoActual = MENU.find((g) => g.items.some((i) => i.id === vista))?.grupo;

  return (
    <div className={`app ${menuColapsado ? 'app--menu-colapsado' : ''}`} onClick={prepararAudio}>
      <MenuLateral
        vista={vista}
        onElegir={setVista}
        colapsado={menuColapsado}
        onAlternar={() => setMenuColapsado(!menuColapsado)}
        detenidos={detenidos}
      />

      <div className="principal">
        <header className="barra-superior">
          <div className="barra-superior__titulo">
            <span className="barra-superior__grupo">{grupoActual}</span>
            <h1>
              {IconoTitulo && <IconoTitulo size={20} strokeWidth={1.75} />}
              {titulo?.etiqueta}
            </h1>
          </div>
          <div className="barra-superior__lado">
            <span className="reloj mono">{new Date(ahora).toLocaleTimeString('es-HN', { hour12: false })}</span>
            {permiso === 'default' && (
              <button
                className="boton-icono"
                onClick={async () => setPermiso(await pedirPermisoNotificaciones())}
                title="Activar notificaciones de Windows"
                aria-label="Activar notificaciones"
              >
                <IconoCampana size={TAM_ICONO} />
              </button>
            )}
            <button
              className="boton-icono"
              onClick={alternarTema}
              title={tema === 'claro' ? 'Modo noche' : 'Modo día'}
              aria-label="Cambiar tema"
            >
              {tema === 'claro' ? <IconoLuna size={TAM_ICONO} /> : <IconoSol size={TAM_ICONO} />}
            </button>
            {puede('viajes.crear') && (
              <button className="boton" onClick={() => setNuevoViaje(true)} disabled={procesos.length === 0}>
                <IconoAgregar size={TAM_ICONO} /> Nuevo viaje
              </button>
            )}
            {/* Logo CMI: gris en modo día, blanco en modo noche; el naranja no cambia. */}
            <img className="logo-cmi logo-cmi--dia" src="/cmi-logo.png" alt="CMI · Corporación Multi Inversiones" />
            <img className="logo-cmi logo-cmi--noche" src="/cmi-logo-blanco.png" alt="CMI · Corporación Multi Inversiones" />
            <MenuUsuario />
          </div>
        </header>

        <main className="contenido">
          {(errorGeneral || error) && (
            <p className="error error--barra" role="alert">
              {errorGeneral ?? error}
              <button className="boton-icono" onClick={() => setErrorGeneral(null)} aria-label="Cerrar">
                <IconoCerrar size={TAM_ICONO} />
              </button>
            </p>
          )}

          {vista === 'monitoreo' && (
            <VistaMonitoreo
              procesos={procesos}
              grupos={grupos}
              setGrupos={setGrupos}
              pestana={pestana}
              setPestana={setPestana}
              viajes={viajes}
              umbrales={umbrales}
              alertas={alertas}
              onDescartarAlerta={descartar}
              ahora={ahora}
              cargando={cargando}
              onCambio={recargar}
              onDescartarAlertas={descartarDeViaje}
              onError={setErrorGeneral}
            />
          )}
          {vista === 'estadisticas' && <VistaEstadisticas />}
          {vista === 'historial' && <VistaHistorial procesos={procesos} onCambio={() => void recargar()} />}
          {vista === 'motoristas' && <VistaMotoristas procesos={procesos} />}
          {vista === 'unidades' && <VistaUnidades procesos={procesos} />}
          {vista === 'empresas' && <VistaEmpresas procesos={procesos} />}
          {vista === 'planteles' && <VistaPlanteles procesos={procesos} />}
          {vista === 'usuarios' && <VistaUsuarios />}
          {vista === 'roles' && <VistaRoles />}
          {vista === 'centros' && <VistaCentros />}
          {vista === 'configuracion' && (
            <VistaConfiguracion
              procesos={procesos}
              umbrales={umbrales}
              onProcesosCambiados={async () => {
                await cargarProcesos();
                await recargar();
              }}
              onUmbralesGuardados={setUmbrales}
            />
          )}
        </main>
      </div>

      {nuevoViaje && (
        <FormularioViaje
          procesos={procesos}
          procesoSugerido={procesoSugerido?.length === 1 ? procesoSugerido[0] : null}
          onCerrar={() => setNuevoViaje(false)}
          onGuardado={() => {
            setNuevoViaje(false);
            void recargar();
          }}
        />
      )}
    </div>
  );
}
