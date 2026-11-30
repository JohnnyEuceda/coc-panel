import { useMemo, useState } from 'react';
import { useCarga } from '../../shared/hooks/useCarga';
import { EtiquetaEstado, InsigniaProceso } from '../../shared/ui/Estado';
import {
  IconoAnterior,
  IconoComentario,
  IconoEmpresas,
  IconoListaNegra,
  IconoMotoristas,
  IconoUnidades,
  TAM_ICONO,
} from '../../shared/ui/iconos';
import { useSesion } from '../acceso/sesion';
import { apiMotoristas } from '../motoristas/api';
import type { Proceso } from '../procesos/tipos';
import { apiUnidades } from '../unidades/api';
import type { Empresa } from './api';

interface Props {
  empresa: Empresa;
  procesos: Proceso[];
  onVolver: () => void;
  /** Se llama al activar/desactivar algo (para refrescar los conteos de la lista). */
  onCambio: () => void;
}

/**
 * Página de una empresa: sus motoristas y unidades. Si la empresa está
 * inactiva, todos quedaron inactivos y no se pueden activar hasta reactivarla.
 * Al reactivarla, se activan aquí uno por uno.
 */
export function DetalleEmpresa({ empresa, procesos, onVolver, onCambio }: Props) {
  const { puede } = useSesion();
  const motoristas = useCarga(() => apiMotoristas.listar());
  const unidades = useCarga(() => apiUnidades.listar());
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const porId = useMemo(() => new Map(procesos.map((p) => [p.id, p])), [procesos]);
  const editable = puede('catalogos.editar');

  const suyos = (motoristas.datos ?? []).filter((m) => m.empresa.id === empresa.id);
  const suyas = (unidades.datos ?? []).filter((u) => u.empresa.id === empresa.id);
  const motoristasActivos = suyos.filter((m) => m.activo).length;
  const unidadesActivas = suyas.filter((u) => u.activo).length;

  const cambiar = async (clave: string, accion: () => Promise<void>, recargar: () => Promise<void>) => {
    setOcupado(clave);
    setError(null);
    try {
      await accion();
      await recargar();
      onCambio();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setOcupado(null);
    }
  };

  const botonEstado = (clave: string, activo: boolean, onClick: () => void) =>
    editable && (
      <button
        className={`boton ${activo ? 'boton--fantasma' : ''}`}
        disabled={ocupado !== null || (!activo && !empresa.activo)}
        title={!activo && !empresa.activo ? 'Activa primero la empresa' : undefined}
        onClick={onClick}
      >
        {ocupado === clave ? '…' : activo ? 'Desactivar' : 'Activar'}
      </button>
    );

  return (
    <>
      <section className="tarjeta">
        <div className="tarjeta__titulo">
          <button className="boton boton--fantasma" onClick={onVolver}>
            <IconoAnterior size={TAM_ICONO} /> Empresas
          </button>
        </div>
        <div className="empresa-cabecera">
          <span className="empresa-cabecera__icono" aria-hidden>
            <IconoEmpresas size={22} />
          </span>
          <div className="empresa-cabecera__texto">
            <h2>
              {empresa.nombre} <EtiquetaEstado activo={empresa.activo} />
            </h2>
            <div className="insignias">
              {empresa.procesoIds.map((id) => {
                const p = porId.get(id);
                return p ? <InsigniaProceso key={id} nombre={p.nombre} color={p.color} /> : null;
              })}
            </div>
            {empresa.comentarios && (
              <p className="sub-linea">
                <IconoComentario size={12} /> {empresa.comentarios}
              </p>
            )}
          </div>
          <div className="empresa-cabecera__cifras">
            <div className="cifra-simple">
              <strong>{suyos.length}</strong>
              <span>motoristas · {motoristasActivos} activos</span>
            </div>
            <div className="cifra-simple">
              <strong>{suyas.length}</strong>
              <span>unidades · {unidadesActivas} activas</span>
            </div>
          </div>
        </div>
        {!empresa.activo && (suyos.length > 0 || suyas.length > 0) && (
          <p className="aviso">
            La empresa está inactiva: sus motoristas y unidades quedaron inactivos. Al reactivarla (en Editar),
            vuelve aquí para activarlos uno por uno.
          </p>
        )}
        {error && <p className="error">{error}</p>}
      </section>

      <section className="tarjeta">
        <div className="tarjeta__titulo">
          <h2 className="con-icono">
            <IconoMotoristas size={TAM_ICONO} /> Motoristas ({suyos.length})
          </h2>
        </div>
        {motoristas.error && <p className="error">{motoristas.error}</p>}
        {motoristas.datos && suyos.length === 0 && <p className="vacio">Esta empresa no tiene motoristas.</p>}
        {suyos.length > 0 && (
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>DNI</th>
                  <th>Teléfono</th>
                  <th>Procesos</th>
                  <th>Estado</th>
                  <th aria-label="Acciones" />
                </tr>
              </thead>
              <tbody>
                {suyos.map((m) => (
                  <tr key={m.id}>
                    <td>
                      <strong>{m.nombreCompleto}</strong>
                      {m.bloqueo && (
                        <small className="sub texto-peligro">
                          <IconoListaNegra size={12} /> Lista negra
                        </small>
                      )}
                    </td>
                    <td className="mono">{m.dni}</td>
                    <td>{m.telefono}</td>
                    <td>
                      <div className="insignias">
                        {m.procesoIds.map((id) => {
                          const p = porId.get(id);
                          return p ? <InsigniaProceso key={id} nombre={p.nombre} color={p.color} tenue /> : null;
                        })}
                      </div>
                    </td>
                    <td>
                      <EtiquetaEstado activo={m.activo} />
                    </td>
                    <td className="acciones">
                      {botonEstado(`m${m.id}`, m.activo, () =>
                        void cambiar(`m${m.id}`, () => apiMotoristas.cambiarActivo(m.id, !m.activo), motoristas.recargar),
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="tarjeta">
        <div className="tarjeta__titulo">
          <h2 className="con-icono">
            <IconoUnidades size={TAM_ICONO} /> Unidades ({suyas.length})
          </h2>
        </div>
        {unidades.error && <p className="error">{unidades.error}</p>}
        {unidades.datos && suyas.length === 0 && <p className="vacio">Esta empresa no tiene unidades.</p>}
        {suyas.length > 0 && (
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Placa</th>
                  <th>Registro</th>
                  <th>Tipo</th>
                  <th>Proceso</th>
                  <th>Estado</th>
                  <th aria-label="Acciones" />
                </tr>
              </thead>
              <tbody>
                {suyas.map((u) => (
                  <tr key={u.id}>
                    <td>
                      <strong>{u.placa}</strong>
                    </td>
                    <td className="mono">{u.registro ?? '—'}</td>
                    <td>{u.tipo.nombre}</td>
                    <td>
                      <InsigniaProceso nombre={u.proceso.nombre} color={u.proceso.color} tenue />
                    </td>
                    <td>
                      <EtiquetaEstado activo={u.activo} />
                    </td>
                    <td className="acciones">
                      {botonEstado(`u${u.id}`, u.activo, () =>
                        void cambiar(`u${u.id}`, () => apiUnidades.cambiarActivo(u.id, !u.activo), unidades.recargar),
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
