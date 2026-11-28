import { useEffect, useMemo, useState } from 'react';
import { usePersistente } from '../shared/hooks/usePersistente';
import { apiDetenciones } from '../features/detenciones/api';
import type { UmbralConfigurado } from '../features/detenciones/tipos';
import { apiGrupos, type Grupo } from '../features/grupos/api';
import { PestanasGrupos, type PestanaActiva } from '../features/grupos/PestanasGrupos';
import { SelectorProcesos } from '../features/procesos/SelectorProcesos';
import type { Proceso } from '../features/procesos/tipos';
import { TarjetasResumen, type Resumen } from '../features/resumen/TarjetasResumen';
import { DialogoFinalizar } from '../features/viajes/DialogoFinalizar';
import { FormularioViaje } from '../features/viajes/FormularioViaje';
import { TablaViajes } from '../features/viajes/TablaViajes';
import type { Viaje } from '../features/viajes/tipos';

interface Props {
  procesos: Proceso[];
  grupos: Grupo[];
  setGrupos: (g: Grupo[]) => void;
  pestana: PestanaActiva;
  setPestana: (p: PestanaActiva) => void;
  viajes: Viaje[];
  umbrales: UmbralConfigurado[];
  resumen: Resumen | null;
  ahora: number;
  cargando: boolean;
  onCambio: () => Promise<void>;
  onDescartarAlertas: (viajeId: number) => void;
  onError: (mensaje: string) => void;
}

const MS_RESALTADO = 4000;

/** Pantalla principal: resumen, pestañas de grupos, chips y viajes en ruta. */
export function VistaMonitoreo(p: Props) {
  const { procesos, grupos, pestana, viajes, umbrales, ahora } = p;
  const [ocultosEnTodos, setOcultosEnTodos] = usePersistente<number[]>('coc.todos.ocultos', []);
  const [resaltar, setResaltar] = useState(false);
  const [ocupado, setOcupado] = useState<number | null>(null);
  const [editando, setEditando] = useState<number | null>(null);
  const [finalizando, setFinalizando] = useState<Viaje | null>(null);
  const [verResumen, setVerResumen] = usePersistente('coc.resumen.visible', true);

  const activos = useMemo(() => procesos.filter((x) => x.activo), [procesos]);
  const grupo = typeof pestana === 'number' ? grupos.find((g) => g.id === pestana) : undefined;

  // Si la pestaña guardada ya no existe, volver a "Todos".
  const { setPestana } = p;
  useEffect(() => {
    if (typeof pestana === 'number' && !grupo) setPestana('todos');
  }, [pestana, grupo, setPestana]);

  const seleccionados = grupo
    ? grupo.procesoIds.filter((id) => activos.some((x) => x.id === id))
    : activos.filter((x) => !ocultosEnTodos.includes(x.id)).map((x) => x.id);

  const visibles = viajes.filter((v) => seleccionados.includes(v.proceso.id));
  const detenidos = visibles.filter((v) => v.detencionActiva).length;
  const conteos = useMemo(() => {
    const m = new Map<number, number>();
    for (const v of viajes) m.set(v.proceso.id, (m.get(v.proceso.id) ?? 0) + 1);
    return m;
  }, [viajes]);

  const alternarProceso = async (id: number) => {
    if (!grupo) {
      setOcultosEnTodos((o) => (o.includes(id) ? o.filter((x) => x !== id) : [...o, id]));
      return;
    }
    const nuevos = grupo.procesoIds.includes(id) ? grupo.procesoIds.filter((x) => x !== id) : [...grupo.procesoIds, id];
    p.setGrupos(grupos.map((g) => (g.id === grupo.id ? { ...g, procesoIds: nuevos } : g)));
    try {
      await apiGrupos.asignarProcesos(grupo.id, nuevos);
    } catch (e) {
      p.onError((e as Error).message);
      p.setGrupos(await apiGrupos.listar());
    }
  };

  const nuevoGrupo = async () => {
    const nombre = window.prompt('Nombre del nuevo grupo:', `Grupo ${grupos.length + 1}`);
    if (!nombre?.trim()) return;
    try {
      const creado = await apiGrupos.crear(nombre);
      p.setGrupos([...grupos, creado]);
      p.setPestana(creado.id);
      setResaltar(true);
      window.setTimeout(() => setResaltar(false), MS_RESALTADO);
    } catch (e) {
      p.onError((e as Error).message);
    }
  };

  const renombrar = async (g: Grupo) => {
    const nombre = window.prompt('Nuevo nombre del grupo:', g.nombre);
    if (!nombre?.trim() || nombre === g.nombre) return;
    try {
      await apiGrupos.renombrar(g.id, nombre);
      p.setGrupos(grupos.map((x) => (x.id === g.id ? { ...x, nombre: nombre.trim() } : x)));
    } catch (e) {
      p.onError((e as Error).message);
    }
  };

  const eliminarGrupo = async (g: Grupo) => {
    if (!window.confirm(`¿Eliminar el grupo "${g.nombre}"? Los procesos y viajes no se borran.`)) return;
    try {
      await apiGrupos.eliminar(g.id);
      p.setGrupos(grupos.filter((x) => x.id !== g.id));
      p.setPestana('todos');
    } catch (e) {
      p.onError((e as Error).message);
    }
  };

  const ejecutar = async (v: Viaje, accion: () => Promise<unknown>) => {
    setOcupado(v.id);
    try {
      await accion();
      await p.onCambio();
    } catch (e) {
      p.onError((e as Error).message);
    } finally {
      setOcupado(null);
    }
  };

  const reanudar = (v: Viaje) =>
    ejecutar(v, async () => {
      if (!v.detencionActiva) return;
      const motivo = window.prompt(`¿Motivo de la detención de ${v.unidad.placa}? (opcional)`);
      if (motivo === null) return; // canceló
      await apiDetenciones.finalizar(v.detencionActiva.id, motivo || undefined);
      p.onDescartarAlertas(v.id);
    });

  const sinProcesosEnGrupo = grupo && seleccionados.length === 0;

  return (
    <>
      <div className="barra-seccion">
        <button className="boton boton--fantasma" onClick={() => setVerResumen(!verResumen)}>
          {verResumen ? '▾ Ocultar resumen' : '▸ Ver resumen'}
        </button>
      </div>
      {verResumen && <TarjetasResumen resumen={p.resumen} procesoIds={seleccionados} />}

      <section className="tarjeta selector">
        <PestanasGrupos
          grupos={grupos}
          activa={pestana}
          onElegir={p.setPestana}
          onNueva={nuevoGrupo}
          onRenombrar={renombrar}
          onEliminar={eliminarGrupo}
        />
        {(resaltar || sinProcesosEnGrupo) && (
          <p className={`letrero ${resaltar ? 'letrero--animado' : ''}`}>
            👇 Selecciona los procesos de este grupo
          </p>
        )}
        {!grupo && <p className="nota">En "Todos" los chips solo filtran la vista. Crea un grupo para guardar una selección.</p>}
        <SelectorProcesos
          procesos={activos}
          seleccionados={seleccionados}
          onAlternar={(id) => void alternarProceso(id)}
          resaltar={resaltar}
          conteos={conteos}
        />
      </section>

      <section className="tarjeta">
        <div className="tarjeta__titulo">
          <h2>Viajes en ruta</h2>
          <span className="contadores">
            {visibles.length} viajes · <strong className={detenidos ? 'texto-peligro' : ''}>{detenidos} detenidos</strong>
            {p.cargando && ' · actualizando…'}
          </span>
        </div>
        <TablaViajes
          viajes={visibles}
          umbrales={umbrales}
          ahora={ahora}
          ocupado={ocupado}
          onDetener={(v) => ejecutar(v, () => apiDetenciones.iniciar(v.id))}
          onReanudar={reanudar}
          onEditar={(v) => setEditando(v.id)}
          onFinalizar={setFinalizando}
        />
      </section>

      {editando !== null && (
        <FormularioViaje
          procesos={procesos}
          viajeId={editando}
          onCerrar={() => setEditando(null)}
          onGuardado={() => {
            setEditando(null);
            void p.onCambio();
          }}
        />
      )}

      {finalizando && (
        <DialogoFinalizar
          viaje={finalizando}
          onCerrar={() => setFinalizando(null)}
          onFinalizado={() => {
            p.onDescartarAlertas(finalizando.id);
            setFinalizando(null);
            void p.onCambio();
          }}
        />
      )}
    </>
  );
}
