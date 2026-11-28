import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { aDatetimeLocal } from '../../shared/lib/formato';
import { compararTexto } from '../../shared/lib/texto';
import { Modal } from '../../shared/ui/Modal';
import { IconoEditar, IconoViaje } from '../../shared/ui/iconos';
import type { Proceso } from '../procesos/tipos';
import { apiViajes } from './api';
import { BuscadorUnidad } from './BuscadorUnidad';
import type { EstadoViaje, OpcionesViaje } from './tipos';

interface Props {
  procesos: Proceso[];
  /** Si viene, se edita ese viaje; si no, es un viaje nuevo. */
  viajeId?: number;
  procesoSugerido?: number | null;
  onGuardado: () => void;
  onCerrar: () => void;
}

interface Campos {
  procesoId: number | null;
  motoristaId: number | null;
  unidadId: number | null;
  origenId: number | null;
  destinoId: number | null;
  salida: string;
  llegada: string;
  observaciones: string;
  observacionFinal: string;
}

const ID_FORM = 'form-viaje';

/**
 * Nuevo viaje o edición. Al elegir el proceso solo aparecen sus motoristas,
 * unidades, orígenes y destinos. Motorista y unidad se filtran entre sí por empresa.
 */
export function FormularioViaje({ procesos, viajeId, procesoSugerido, onGuardado, onCerrar }: Props) {
  const editando = viajeId !== undefined;
  const [estado, setEstado] = useState<EstadoViaje>('EN_RUTA');
  const [campos, setCampos] = useState<Campos>({
    procesoId: procesoSugerido ?? null,
    motoristaId: null,
    unidadId: null,
    origenId: null,
    destinoId: null,
    salida: aDatetimeLocal(new Date()),
    llegada: '',
    observaciones: '',
    observacionFinal: '',
  });
  const [cargado, setCargado] = useState(!editando);
  const [opciones, setOpciones] = useState<OpcionesViaje | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  const cambiar = (cambio: Partial<Campos>) => setCampos((c) => ({ ...c, ...cambio }));

  // Edición: cargar el viaje.
  useEffect(() => {
    if (viajeId === undefined) return;
    apiViajes.obtener(viajeId).then(
      (v) => {
        setEstado(v.estado);
        setCampos({
          procesoId: v.procesoId,
          motoristaId: v.motoristaId,
          unidadId: v.unidadId,
          origenId: v.origenId,
          destinoId: v.destinoId,
          salida: aDatetimeLocal(new Date(v.salidaEn)),
          llegada: v.llegadaEn ? aDatetimeLocal(new Date(v.llegadaEn)) : '',
          observaciones: v.observaciones ?? '',
          observacionFinal: v.observacionFinal ?? '',
        });
        setCargado(true);
      },
      (e: Error) => setError(e.message),
    );
  }, [viajeId]);

  // Opciones del proceso elegido (al editar, incluye los valores actuales aunque hoy no cumplan).
  useEffect(() => {
    if (!cargado || campos.procesoId === null) {
      setOpciones(null);
      return;
    }
    let vigente = true;
    const incluir = editando
      ? {
          motoristaId: campos.motoristaId ?? undefined,
          unidadId: campos.unidadId ?? undefined,
          origenId: campos.origenId ?? undefined,
          destinoId: campos.destinoId ?? undefined,
        }
      : {};
    apiViajes.opciones(campos.procesoId, incluir).then(
      (o) => {
        if (!vigente) return;
        setOpciones(o);
        // Limpiar lo que ya no pertenece al proceso.
        setCampos((c) => ({
          ...c,
          motoristaId: o.motoristas.some((m) => m.id === c.motoristaId) ? c.motoristaId : null,
          unidadId: o.unidades.some((u) => u.id === c.unidadId) ? c.unidadId : null,
          origenId: o.origenes.some((u) => u.id === c.origenId) ? c.origenId : null,
          destinoId: o.destinos.some((u) => u.id === c.destinoId) ? c.destinoId : null,
        }));
      },
      (e: Error) => vigente && setError(e.message),
    );
    return () => {
      vigente = false;
    };
    // Solo al cambiar de proceso (o al terminar de cargar el viaje).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cargado, campos.procesoId]);

  const procesosOrdenados = useMemo(
    () => procesos.filter((p) => p.activo || p.id === campos.procesoId).sort((a, b) => compararTexto(a.nombre, b.nombre)),
    [procesos, campos.procesoId],
  );

  // Un motorista solo conduce unidades de su empresa (y viceversa).
  const unidadElegida = opciones?.unidades.find((u) => u.id === campos.unidadId) ?? null;
  const motoristaElegido = opciones?.motoristas.find((m) => m.id === campos.motoristaId) ?? null;
  const motoristas = (opciones?.motoristas ?? []).filter((m) => !unidadElegida || m.empresaId === unidadElegida.empresaId);
  const unidades = (opciones?.unidades ?? []).filter((u) => !motoristaElegido || u.empresaId === motoristaElegido.empresaId);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const { procesoId, motoristaId, unidadId, origenId, destinoId } = campos;
    if (!procesoId || !motoristaId || !unidadId || !origenId || !destinoId) {
      setError('Completa proceso, motorista, unidad, origen y destino.');
      return;
    }
    setEnviando(true);
    setError(null);
    const datos = {
      procesoId,
      motoristaId,
      unidadId,
      origenId,
      destinoId,
      salidaEn: new Date(campos.salida).toISOString(),
      observaciones: campos.observaciones.trim() || null,
    };
    try {
      if (viajeId !== undefined) {
        await apiViajes.actualizar(viajeId, {
          ...datos,
          llegadaEn: estado === 'FINALIZADO' && campos.llegada ? new Date(campos.llegada).toISOString() : null,
          observacionFinal: campos.observacionFinal.trim() || null,
        });
      } else {
        await apiViajes.registrar(datos);
      }
      onGuardado();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  const sinOpciones = opciones !== null && (opciones.motoristas.length === 0 || opciones.unidades.length === 0);

  return (
    <Modal
      titulo={editando ? `Editar viaje #${viajeId}` : 'Nuevo viaje'}
      icono={editando ? IconoEditar : IconoViaje}
      onCerrar={onCerrar}
      ancho={820}
      pie={
        <>
          <button type="button" className="boton boton--fantasma" onClick={onCerrar}>
            Cancelar
          </button>
          <button className="boton" type="submit" form={ID_FORM} disabled={!cargado || enviando}>
            {enviando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Iniciar viaje'}
          </button>
        </>
      }
    >
      {!cargado && !error && <p>Cargando viaje…</p>}
      {cargado && (
        <form id={ID_FORM} className="rejilla" onSubmit={enviar}>
          <label className="campo campo--ancho">
            <span>Proceso</span>
            <select
              required
              value={campos.procesoId ?? ''}
              onChange={(e) => cambiar({ procesoId: e.target.value ? Number(e.target.value) : null })}
              autoFocus={!editando}
            >
              <option value="">Selecciona el proceso…</option>
              {procesosOrdenados.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nombre}
                </option>
              ))}
            </select>
          </label>

          {campos.procesoId !== null && opciones === null && <p className="nota campo--ancho">Cargando opciones…</p>}
          {sinOpciones && (
            <p className="aviso campo--ancho">
              Este proceso no tiene motoristas o unidades disponibles. Regístralos en Motoristas y Catálogos.
            </p>
          )}

          {opciones && (
            <>
              <label className="campo">
                <span>Unidad (placa o registro)</span>
                <BuscadorUnidad opciones={unidades} valor={campos.unidadId} onCambiar={(unidadId) => cambiar({ unidadId })} />
                {motoristaElegido && <small className="nota">Solo unidades de {motoristaElegido.empresa}</small>}
              </label>
              <label className="campo">
                <span>Motorista</span>
                <select
                  required
                  value={campos.motoristaId ?? ''}
                  onChange={(e) => cambiar({ motoristaId: e.target.value ? Number(e.target.value) : null })}
                >
                  <option value="">Selecciona…</option>
                  {motoristas.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nombre} · {m.empresa}
                    </option>
                  ))}
                </select>
                {unidadElegida && <small className="nota">Solo motoristas de {unidadElegida.empresa}</small>}
              </label>
              <label className="campo">
                <span>Origen</span>
                <select
                  required
                  value={campos.origenId ?? ''}
                  onChange={(e) => cambiar({ origenId: e.target.value ? Number(e.target.value) : null })}
                >
                  <option value="">Selecciona…</option>
                  {opciones.origenes.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nombre}
                    </option>
                  ))}
                </select>
              </label>
              <label className="campo">
                <span>Destino</span>
                <select
                  required
                  value={campos.destinoId ?? ''}
                  onChange={(e) => cambiar({ destinoId: e.target.value ? Number(e.target.value) : null })}
                >
                  <option value="">Selecciona…</option>
                  {opciones.destinos.map((u) => (
                    <option key={u.id} value={u.id} disabled={u.id === campos.origenId}>
                      {u.nombre}
                    </option>
                  ))}
                </select>
              </label>
            </>
          )}

          <label className="campo">
            <span>Salida</span>
            <input type="datetime-local" required value={campos.salida} onChange={(e) => cambiar({ salida: e.target.value })} />
          </label>
          {estado === 'FINALIZADO' && (
            <label className="campo">
              <span>Llegada</span>
              <input type="datetime-local" required value={campos.llegada} onChange={(e) => cambiar({ llegada: e.target.value })} />
            </label>
          )}
          <label className="campo campo--ancho">
            <span>Observaciones</span>
            <input
              type="text"
              maxLength={500}
              value={campos.observaciones}
              onChange={(e) => cambiar({ observaciones: e.target.value })}
            />
          </label>
          {estado === 'FINALIZADO' && (
            <label className="campo campo--ancho">
              <span>Comentario final</span>
              <input
                type="text"
                maxLength={500}
                value={campos.observacionFinal}
                onChange={(e) => cambiar({ observacionFinal: e.target.value })}
              />
            </label>
          )}
        </form>
      )}
      {error && <p className="error">{error}</p>}
    </Modal>
  );
}
