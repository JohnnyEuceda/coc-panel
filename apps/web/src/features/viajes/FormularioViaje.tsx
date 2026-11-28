import { useEffect, useState, type FormEvent } from 'react';
import { aDatetimeLocal } from '../../shared/lib/formato';
import type { Proceso } from '../procesos/tipos';
import { apiViajes } from './api';
import type { Catalogos } from './tipos';

interface Props {
  procesos: Proceso[];
  procesoSugerido: number | null;
  onRegistrado: () => void;
  onCerrar: () => void;
}

const vacio = { procesoId: '', unidadId: '', motoristaId: '', origenId: '', destinoId: '', observaciones: '' };

/** Registro rápido de un viaje (lo que hoy llega por llamada o WhatsApp del guardia). */
export function FormularioViaje({ procesos, procesoSugerido, onRegistrado, onCerrar }: Props) {
  const [catalogos, setCatalogos] = useState<Catalogos | null>(null);
  const [datos, setDatos] = useState({ ...vacio, procesoId: procesoSugerido ? String(procesoSugerido) : '' });
  const [salidaEn, setSalidaEn] = useState(() => aDatetimeLocal(new Date()));
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    apiViajes.catalogos().then(setCatalogos, (e: Error) => setError(e.message));
  }, []);

  const campo = (nombre: keyof typeof vacio) => ({
    value: datos[nombre],
    onChange: (e: { target: { value: string } }) => setDatos((d) => ({ ...d, [nombre]: e.target.value })),
  });

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      await apiViajes.registrar({
        procesoId: Number(datos.procesoId),
        unidadId: Number(datos.unidadId),
        motoristaId: Number(datos.motoristaId),
        origenId: Number(datos.origenId),
        destinoId: Number(datos.destinoId),
        salidaEn: new Date(salidaEn).toISOString(),
        observaciones: datos.observaciones.trim() || null,
      });
      onRegistrado();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="titulo-viaje">
      <form className="modal__contenido" onSubmit={enviar}>
        <header className="modal__cabecera">
          <h2 id="titulo-viaje">➕ Registrar viaje</h2>
          <button type="button" className="boton boton--fantasma" onClick={onCerrar} aria-label="Cerrar">
            ✕
          </button>
        </header>

        {!catalogos && !error && <p>Cargando catálogos…</p>}

        {catalogos && (
          <div className="rejilla">
            <label className="campo">
              <span>Proceso</span>
              <select required {...campo('procesoId')}>
                <option value="">Selecciona…</option>
                {procesos.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              <span>Unidad (placa)</span>
              <select required {...campo('unidadId')}>
                <option value="">Selecciona…</option>
                {catalogos.unidades.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.placa} · {u.tipo} · {u.proveedor}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              <span>Motorista</span>
              <select required {...campo('motoristaId')}>
                <option value="">Selecciona…</option>
                {catalogos.motoristas.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nombre} · {m.proveedor}
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              <span>Salida</span>
              <input type="datetime-local" required value={salidaEn} onChange={(e) => setSalidaEn(e.target.value)} />
            </label>
            <label className="campo">
              <span>Origen</span>
              <select required {...campo('origenId')}>
                <option value="">Selecciona…</option>
                {catalogos.ubicaciones.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nombre} ({u.tipo})
                  </option>
                ))}
              </select>
            </label>
            <label className="campo">
              <span>Destino</span>
              <select required {...campo('destinoId')}>
                <option value="">Selecciona…</option>
                {catalogos.ubicaciones.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.nombre} ({u.tipo})
                  </option>
                ))}
              </select>
            </label>
            <label className="campo campo--ancho">
              <span>Observaciones</span>
              <input type="text" maxLength={500} {...campo('observaciones')} />
            </label>
          </div>
        )}

        {error && <p className="error">{error}</p>}

        <footer className="modal__pie">
          <button type="button" className="boton boton--fantasma" onClick={onCerrar}>
            Cancelar
          </button>
          <button className="boton" type="submit" disabled={!catalogos || enviando}>
            {enviando ? 'Guardando…' : 'Registrar'}
          </button>
        </footer>
      </form>
    </div>
  );
}
