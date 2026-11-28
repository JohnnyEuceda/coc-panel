import { IconoAgregar, IconoBorrar, IconoEditar, TAM_ICONO } from '../../shared/ui/iconos';
import type { Grupo } from './api';

export type PestanaActiva = 'todos' | number;

interface Props {
  grupos: Grupo[];
  activa: PestanaActiva;
  onElegir: (pestana: PestanaActiva) => void;
  onNueva: () => void;
  onRenombrar: (grupo: Grupo) => void;
  onEliminar: (grupo: Grupo) => void;
}

/** Pestañas: "Todos" + los grupos que crea el monitor + botón para crear otro. */
export function PestanasGrupos({ grupos, activa, onElegir, onNueva, onRenombrar, onEliminar }: Props) {
  const grupoActivo = typeof activa === 'number' ? grupos.find((g) => g.id === activa) : undefined;

  return (
    <div className="pestanas">
      <div className="pestanas__lista" role="tablist">
        <button
          role="tab"
          aria-selected={activa === 'todos'}
          className={`pestana ${activa === 'todos' ? 'pestana--activa' : ''}`}
          onClick={() => onElegir('todos')}
        >
          Todos
        </button>
        {grupos.map((g) => (
          <button
            key={g.id}
            role="tab"
            aria-selected={activa === g.id}
            className={`pestana ${activa === g.id ? 'pestana--activa' : ''}`}
            onClick={() => onElegir(g.id)}
            onDoubleClick={() => onRenombrar(g)}
            title="Doble clic para renombrar"
          >
            {g.nombre}
          </button>
        ))}
        <button className="pestana pestana--nueva" onClick={onNueva} title="Crear un grupo nuevo">
          <IconoAgregar size={TAM_ICONO} /> Nuevo grupo
        </button>
      </div>
      {grupoActivo && (
        <div className="pestanas__acciones">
          <button className="boton boton--fantasma" onClick={() => onRenombrar(grupoActivo)}>
            <IconoEditar size={TAM_ICONO} /> Renombrar
          </button>
          <button className="boton boton--fantasma" onClick={() => onEliminar(grupoActivo)}>
            <IconoBorrar size={TAM_ICONO} /> Eliminar grupo
          </button>
        </div>
      )}
    </div>
  );
}
