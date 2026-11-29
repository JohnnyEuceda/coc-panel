import { useEffect, useState, type FormEvent } from 'react';
import { formatearFechaHora } from '../../shared/lib/formato';
import { InterruptorActivo } from '../../shared/ui/Estado';
import { Modal } from '../../shared/ui/Modal';
import { IconoMotoristas } from '../../shared/ui/iconos';
import type { Empresa } from '../empresas/api';
import type { Proceso } from '../procesos/tipos';
import { apiMotoristas, type DatosMotorista, type Motorista, type RegistroBloqueo } from './api';

interface Props {
  motorista: Motorista | null;
  empresas: Empresa[];
  procesos: Proceso[];
  onGuardado: () => void;
  onCerrar: () => void;
}

const ID_FORM = 'form-motorista';

/** Alta / edición de motorista. Los procesos se eligen entre los que atiende su empresa. */
export function FormularioMotorista({ motorista, empresas, procesos, onGuardado, onCerrar }: Props) {
  const [d, setD] = useState<DatosMotorista>(() => ({
    nombre1: motorista?.nombre1 ?? '',
    nombre2: motorista?.nombre2 ?? '',
    apellido1: motorista?.apellido1 ?? '',
    apellido2: motorista?.apellido2 ?? '',
    dni: motorista?.dni ?? '',
    telefono: motorista?.telefono ?? '',
    empresaId: motorista?.empresa.id ?? 0,
    procesoIds: motorista?.procesoIds ?? [],
    activo: motorista?.activo ?? true,
    comentarios: motorista?.comentarios ?? '',
  }));
  const [historial, setHistorial] = useState<RegistroBloqueo[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    if (motorista) apiMotoristas.historialListaNegra(motorista.id).then(setHistorial, () => undefined);
  }, [motorista]);

  const cambiar = (cambio: Partial<DatosMotorista>) => setD((x) => ({ ...x, ...cambio }));
  const empresa = empresas.find((e) => e.id === d.empresaId);
  const procesosEmpresa = procesos.filter((p) => empresa?.procesoIds.includes(p.id));

  const elegirEmpresa = (empresaId: number) => {
    const nueva = empresas.find((e) => e.id === empresaId);
    // Conserva solo los procesos que la nueva empresa también atiende.
    cambiar({ empresaId, procesoIds: d.procesoIds.filter((id) => nueva?.procesoIds.includes(id)) });
  };

  const alternarProceso = (id: number) =>
    cambiar({ procesoIds: d.procesoIds.includes(id) ? d.procesoIds.filter((x) => x !== id) : [...d.procesoIds, id] });

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    if (d.procesoIds.length === 0) {
      setError('Asigna al menos un proceso.');
      return;
    }
    setEnviando(true);
    setError(null);
    const datos = {
      ...d,
      nombre2: d.nombre2?.trim() || null,
      apellido2: d.apellido2?.trim() || null,
      comentarios: d.comentarios?.trim() || null,
    };
    try {
      if (motorista) await apiMotoristas.actualizar(motorista.id, datos);
      else await apiMotoristas.crear(datos);
      onGuardado();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Modal
      titulo={motorista ? motorista.nombreCompleto : 'Nuevo motorista'}
      icono={IconoMotoristas}
      onCerrar={onCerrar}
      pie={
        <>
          <button type="button" className="boton boton--fantasma" onClick={onCerrar}>
            Cancelar
          </button>
          <button className="boton" type="submit" form={ID_FORM} disabled={enviando}>
            {enviando ? 'Guardando…' : 'Guardar'}
          </button>
        </>
      }
    >
      <form id={ID_FORM} className="rejilla" onSubmit={enviar}>
        <label className="campo">
          <span>Primer nombre *</span>
          <input required maxLength={40} value={d.nombre1} onChange={(e) => cambiar({ nombre1: e.target.value })} autoFocus />
        </label>
        <label className="campo">
          <span>Segundo nombre</span>
          <input maxLength={40} value={d.nombre2 ?? ''} onChange={(e) => cambiar({ nombre2: e.target.value })} />
        </label>
        <label className="campo">
          <span>Primer apellido *</span>
          <input required maxLength={40} value={d.apellido1} onChange={(e) => cambiar({ apellido1: e.target.value })} />
        </label>
        <label className="campo">
          <span>Segundo apellido</span>
          <input maxLength={40} value={d.apellido2 ?? ''} onChange={(e) => cambiar({ apellido2: e.target.value })} />
        </label>
        <label className="campo">
          <span>DNI *</span>
          <input required maxLength={20} value={d.dni} onChange={(e) => cambiar({ dni: e.target.value })} placeholder="0801-1990-12345" />
        </label>
        <label className="campo">
          <span>Teléfono *</span>
          <input required maxLength={20} value={d.telefono} onChange={(e) => cambiar({ telefono: e.target.value })} placeholder="9999-9999" />
        </label>
        <label className="campo campo--ancho">
          <span>Empresa para la que trabaja *</span>
          <select required value={d.empresaId || ''} onChange={(e) => elegirEmpresa(Number(e.target.value))}>
            <option value="">Selecciona…</option>
            {empresas
              .filter((e) => e.activo || e.id === d.empresaId)
              .map((e) => (
                <option key={e.id} value={e.id}>
                  {e.nombre}
                </option>
              ))}
          </select>
        </label>
        <fieldset className="campo campo--ancho grupo-casillas">
          <legend>Procesos autorizados * (al menos uno)</legend>
          {!empresa && <p className="nota">Elige primero la empresa.</p>}
          {empresa && procesosEmpresa.length === 0 && (
            <p className="aviso">Esta empresa no tiene procesos. Asígnaselos en Catálogos › Empresas.</p>
          )}
          {procesosEmpresa.map((p) => (
            <label key={p.id} className="casilla">
              <input type="checkbox" checked={d.procesoIds.includes(p.id)} onChange={() => alternarProceso(p.id)} />
              <span className="chip__punto" style={{ background: p.color }} />
              {p.nombre}
            </label>
          ))}
        </fieldset>
        <label className="campo campo--ancho">
          <span>Comentarios</span>
          <textarea
            rows={3}
            maxLength={2000}
            value={d.comentarios ?? ''}
            onChange={(e) => cambiar({ comentarios: e.target.value })}
            placeholder="Notas para el equipo: horarios, forma de contacto, observaciones…"
          />
        </label>
        <div className="campo--ancho">
          <InterruptorActivo activo={d.activo} onCambiar={(activo) => cambiar({ activo })} />
        </div>
      </form>

      {historial.length > 0 && (
        <details className="historial-bloqueos">
          <summary>Historial de lista negra ({historial.length})</summary>
          <ul>
            {historial.map((b) => (
              <li key={b.id}>
                <strong>{formatearFechaHora(b.bloqueadoEn)}</strong> — {b.motivo}
                {b.levantadoEn ? (
                  <span className="sub">
                    Levantado {formatearFechaHora(b.levantadoEn)}
                    {b.notaLevantamiento ? `: ${b.notaLevantamiento}` : ''}
                  </span>
                ) : (
                  <span className="texto-peligro"> (vigente)</span>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
      {error && <p className="error">{error}</p>}
    </Modal>
  );
}
