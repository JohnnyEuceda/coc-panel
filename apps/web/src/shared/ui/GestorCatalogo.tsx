import { useState } from 'react';
import type { ApiCatalogoSimple, ElementoCatalogo } from '../api/catalogoSimple';
import { useSesion } from '../../features/acceso/sesion';
import { BotonIcono } from './BotonIcono';
import { IconoAgregar, IconoAjustes, IconoBorrar, IconoEditar, TAM_ICONO } from './iconos';
import { Modal } from './Modal';

interface Props {
  titulo: string;
  elementos: ElementoCatalogo[];
  api: ApiCatalogoSimple;
  /** Se llama tras cada cambio para recargar la lista en el formulario. */
  onCambio: () => void | Promise<void>;
  onCerrar: () => void;
}

/**
 * Ventanita para administrar un catálogo simple (tipos de plantel, tipos de
 * unidad…) sin salir del formulario: agregar, renombrar y borrar si no está en uso.
 */
export function GestorCatalogo({ titulo, elementos, api, onCambio, onCerrar }: Props) {
  const { puede } = useSesion();
  const [nuevo, setNuevo] = useState('');
  const [editando, setEditando] = useState<{ id: number; nombre: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ejecutar = async (accion: () => Promise<unknown>) => {
    setError(null);
    try {
      await accion();
      await onCambio();
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  };

  const agregar = async () => {
    if (!nuevo.trim()) return;
    if (await ejecutar(() => api.crear(nuevo))) setNuevo('');
  };

  const guardarNombre = async () => {
    if (!editando) return;
    if (await ejecutar(() => api.renombrar(editando.id, editando.nombre))) setEditando(null);
  };

  return (
    <Modal titulo={titulo} icono={IconoAjustes} onCerrar={onCerrar} ancho={520}>
      <div className="fila-botones">
        <input
          className="entrada-flexible"
          type="text"
          maxLength={80}
          placeholder="Nombre del nuevo tipo"
          value={nuevo}
          onChange={(e) => setNuevo(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void agregar()}
          autoFocus
        />
        <button className="boton" onClick={() => void agregar()} disabled={!nuevo.trim()}>
          <IconoAgregar size={TAM_ICONO} /> Agregar
        </button>
      </div>

      <table className="tabla tabla--compacta">
        <tbody>
          {elementos.map((el) => (
            <tr key={el.id}>
              <td>
                {editando?.id === el.id ? (
                  <input
                    type="text"
                    maxLength={80}
                    value={editando.nombre}
                    onChange={(e) => setEditando({ id: el.id, nombre: e.target.value })}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void guardarNombre();
                      if (e.key === 'Escape') setEditando(null);
                    }}
                    autoFocus
                  />
                ) : (
                  el.nombre
                )}
              </td>
              <td className="nowrap">
                <span className="indicador">{el.enUso > 0 ? `${el.enUso} en uso` : 'Sin uso'}</span>
              </td>
              <td className="acciones">
                {editando?.id === el.id ? (
                  <button className="boton" onClick={() => void guardarNombre()}>
                    Guardar
                  </button>
                ) : (
                  <BotonIcono icono={IconoEditar} etiqueta="Renombrar" onClick={() => setEditando({ id: el.id, nombre: el.nombre })} />
                )}
                {puede('catalogos.borrar') && <BotonIcono
                  icono={IconoBorrar}
                  etiqueta={el.enUso > 0 ? 'En uso: no se puede borrar' : 'Borrar'}
                  peligro
                  disabled={el.enUso > 0}
                  onClick={() => {
                    if (window.confirm(`¿Borrar "${el.nombre}"?`)) void ejecutar(() => api.eliminar(el.id));
                  }}
                />}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {elementos.length === 0 && <p className="vacio">Todavía no hay tipos. Agrega el primero arriba.</p>}
      {error && <p className="error">{error}</p>}
    </Modal>
  );
}
