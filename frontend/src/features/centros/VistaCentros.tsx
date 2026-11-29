import { useState, type FormEvent } from 'react';
import { useCarga } from '../../shared/hooks/useCarga';
import { InterruptorActivo } from '../../shared/ui/Estado';
import { Modal } from '../../shared/ui/Modal';
import { IconoAgregar, IconoCentros, IconoEditar, TAM_ICONO } from '../../shared/ui/iconos';
import { useSesion } from '../acceso/sesion';
import { apiCentros, type Centro, type DatosCentro } from './api';

/** Solo el usuario global: alta y edición de centros de monitoreo (clientes del SaaS). */
export function VistaCentros() {
  const { usuario } = useSesion();
  const { datos, error, recargar } = useCarga(() => apiCentros.listar());
  const [editando, setEditando] = useState<Centro | 'nuevo' | null>(null);

  return (
    <section className="tarjeta">
      <div className="tarjeta__titulo">
        <p className="nota">
          Cada centro tiene sus propios procesos, catálogos, viajes y usuarios. Para trabajar en otro centro, elígelo
          en tu menú de usuario (arriba a la derecha). Un centro nuevo empieza vacío.
        </p>
        <button className="boton" onClick={() => setEditando('nuevo')}>
          <IconoAgregar size={TAM_ICONO} /> Nuevo centro
        </button>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="tabla-contenedor">
        <table className="tabla">
          <thead>
            <tr>
              <th>Centro</th>
              <th>País</th>
              <th className="num">Usuarios</th>
              <th>Estado</th>
              <th aria-label="Acciones" />
            </tr>
          </thead>
          <tbody>
            {datos?.map((c) => (
              <tr key={c.id}>
                <td>
                  <strong>{c.nombre}</strong>
                  {c.id === usuario.centroActivo.id && <span className="etiqueta">trabajando aquí</span>}
                </td>
                <td>{c.pais}</td>
                <td className="num">{c.usuarios}</td>
                <td>{c.activo ? 'Activo' : <span className="texto-peligro">Inactivo</span>}</td>
                <td className="acciones">
                  <button className="boton-icono" onClick={() => setEditando(c)} aria-label={`Editar ${c.nombre}`} title="Editar">
                    <IconoEditar size={TAM_ICONO} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editando && (
        <FormularioCentro
          centro={editando === 'nuevo' ? null : editando}
          onCerrar={() => setEditando(null)}
          onGuardado={() => {
            setEditando(null);
            void recargar();
          }}
        />
      )}
    </section>
  );
}

function FormularioCentro(props: { centro: Centro | null; onCerrar: () => void; onGuardado: () => void }) {
  const [d, setD] = useState<DatosCentro>({
    nombre: props.centro?.nombre ?? '',
    pais: props.centro?.pais ?? 'Honduras',
    activo: props.centro?.activo ?? true,
  });
  const [error, setError] = useState<string | null>(null);

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    try {
      if (props.centro) await apiCentros.actualizar(props.centro.id, d);
      else await apiCentros.crear(d);
      props.onGuardado();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <Modal
      titulo={props.centro ? props.centro.nombre : 'Nuevo centro de monitoreo'}
      icono={IconoCentros}
      onCerrar={props.onCerrar}
      ancho={520}
      pie={
        <>
          <button type="button" className="boton boton--fantasma" onClick={props.onCerrar}>
            Cancelar
          </button>
          <button className="boton" type="submit" form="form-centro">
            Guardar
          </button>
        </>
      }
    >
      <form id="form-centro" className="rejilla" onSubmit={enviar}>
        <label className="campo campo--ancho">
          <span>Nombre *</span>
          <input required maxLength={120} value={d.nombre} onChange={(e) => setD({ ...d, nombre: e.target.value })} autoFocus />
        </label>
        <label className="campo campo--ancho">
          <span>País *</span>
          <input required maxLength={60} value={d.pais} onChange={(e) => setD({ ...d, pais: e.target.value })} />
        </label>
        <div className="campo--ancho">
          <InterruptorActivo activo={d.activo} onCambiar={(activo) => setD({ ...d, activo })} />
          {!d.activo && <p className="aviso">Sus usuarios no podrán entrar y se cerrarán sus sesiones.</p>}
        </div>
      </form>
      {error && <p className="error">{error}</p>}
    </Modal>
  );
}
