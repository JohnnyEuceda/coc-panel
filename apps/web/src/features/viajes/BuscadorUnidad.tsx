import { useMemo, useState } from 'react';
import { coincide } from '../../shared/lib/texto';
import { BotonIcono } from '../../shared/ui/BotonIcono';
import { IconoCerrar } from '../../shared/ui/iconos';
import type { OpcionUnidad } from './tipos';

interface Props {
  opciones: OpcionUnidad[];
  valor: number | null;
  onCambiar: (id: number | null) => void;
  deshabilitado?: boolean;
}

const MAX_RESULTADOS = 30;

const etiqueta = (u: OpcionUnidad) =>
  `${u.placa}${u.registro ? ` · Reg ${u.registro}` : ''} · ${u.tipo} · ${u.empresa}`;

/**
 * Busca la unidad por placa o registro interno: con escribir "1028" aparecen
 * todas las que lo contengan (TCB-1028, Reg 1028...). Flechas + Enter para elegir.
 */
export function BuscadorUnidad({ opciones, valor, onCambiar, deshabilitado }: Props) {
  const [texto, setTexto] = useState('');
  const [abierto, setAbierto] = useState(false);
  const [resaltado, setResaltado] = useState(0);

  const seleccionada = opciones.find((u) => u.id === valor) ?? null;
  const resultados = useMemo(
    () => opciones.filter((u) => coincide(texto, u.placa, u.registro)).slice(0, MAX_RESULTADOS),
    [opciones, texto],
  );

  const elegir = (u: OpcionUnidad) => {
    onCambiar(u.id);
    setTexto('');
    setAbierto(false);
  };

  if (seleccionada) {
    return (
      <div className="buscador buscador--elegido">
        <span>{etiqueta(seleccionada)}</span>
        <BotonIcono icono={IconoCerrar} etiqueta="Cambiar unidad" onClick={() => onCambiar(null)} />
      </div>
    );
  }

  return (
    <div className="buscador">
      <input
        type="search"
        placeholder={opciones.length ? 'Escribe placa o registro (ej. 1028)' : 'No hay unidades disponibles'}
        value={texto}
        disabled={deshabilitado || opciones.length === 0}
        onChange={(e) => {
          setTexto(e.target.value);
          setResaltado(0);
          setAbierto(true);
        }}
        onFocus={() => setAbierto(true)}
        onBlur={() => window.setTimeout(() => setAbierto(false), 150)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setResaltado((i) => Math.min(i + 1, resultados.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setResaltado((i) => Math.max(i - 1, 0));
          } else if (e.key === 'Enter') {
            e.preventDefault();
            const u = resultados[resaltado];
            if (u) elegir(u);
          } else if (e.key === 'Escape') {
            setAbierto(false);
          }
        }}
        aria-autocomplete="list"
        aria-expanded={abierto}
      />
      {abierto && (
        <ul className="buscador__lista" role="listbox">
          {resultados.length === 0 && <li className="buscador__vacio">Sin coincidencias</li>}
          {resultados.map((u, i) => (
            <li
              key={u.id}
              role="option"
              aria-selected={i === resaltado}
              className={i === resaltado ? 'buscador__opcion--activa' : ''}
              onMouseDown={(e) => {
                e.preventDefault();
                elegir(u);
              }}
              onMouseEnter={() => setResaltado(i)}
            >
              <strong>{u.placa}</strong>
              {u.registro && <span className="sub-linea"> · Reg {u.registro}</span>}
              <span className="sub-linea"> · {u.tipo} · {u.empresa}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
