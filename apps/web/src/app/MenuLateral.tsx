import { IconoMarca, IconoMostrarMenu, IconoOcultarMenu, TAM_ICONO_MENU } from '../shared/ui/iconos';
import { useSesion } from '../features/acceso/sesion';
import { menuPara, type Vista } from './navegacion';

interface Props {
  vista: Vista;
  onElegir: (vista: Vista) => void;
  colapsado: boolean;
  onAlternar: () => void;
  /** Unidades detenidas ahora (se muestra junto a Monitoreo). */
  detenidos: number;
}

export const VERSION = 'v0.5.0';

/** Menú lateral ocultable: en modo colapsado solo muestra los iconos. Solo lista lo que el usuario puede usar. */
export function MenuLateral({ vista, onElegir, colapsado, onAlternar, detenidos }: Props) {
  const { usuario, puede } = useSesion();
  const menu = menuPara(usuario.esGlobal, puede);

  return (
    <aside className="menu" aria-label="Menú principal">
      <div className="menu__marca">
        <span className="menu__logo" aria-hidden>
          <IconoMarca size={19} strokeWidth={1.8} />
        </span>
        <span className="menu__marca-texto">
          <strong>COC Panel</strong>
          <span>{usuario.centroActivo.nombre}</span>
        </span>
      </div>

      <nav>
        {menu.map((g) => (
          <div key={g.grupo}>
            <div className="menu__grupo">{g.grupo}</div>
            {g.items.map((item) => {
              const Icono = item.icono;
              const activo = vista === item.id;
              return (
                <button
                  key={item.id}
                  className={`menu__item ${activo ? 'menu__item--activo' : ''}`}
                  onClick={() => onElegir(item.id)}
                  aria-current={activo ? 'page' : undefined}
                  title={colapsado ? item.etiqueta : undefined}
                >
                  <Icono size={TAM_ICONO_MENU} strokeWidth={1.75} />
                  <span className="menu__etiqueta">{item.etiqueta}</span>
                  {item.id === 'monitoreo' && detenidos > 0 && (
                    <span className="menu__contador" title={`${detenidos} unidades detenidas`}>
                      {detenidos}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="menu__pie">
        <button className="menu__item" onClick={onAlternar} title={colapsado ? 'Mostrar menú' : 'Ocultar menú'}>
          {colapsado ? (
            <IconoMostrarMenu size={TAM_ICONO_MENU} strokeWidth={1.75} />
          ) : (
            <IconoOcultarMenu size={TAM_ICONO_MENU} strokeWidth={1.75} />
          )}
          <span className="menu__etiqueta">Ocultar menú</span>
        </button>
        <span className="menu__version">{VERSION}</span>
      </div>
    </aside>
  );
}
