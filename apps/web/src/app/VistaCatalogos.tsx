import { usePersistente } from '../shared/hooks/usePersistente';
import { VistaEmpresas } from '../features/empresas/VistaEmpresas';
import { VistaPlanteles } from '../features/planteles/VistaPlanteles';
import type { Proceso } from '../features/procesos/tipos';
import { VistaUnidades } from '../features/unidades/VistaUnidades';

type Seccion = 'unidades' | 'empresas' | 'planteles';

const SECCIONES: { id: Seccion; etiqueta: string }[] = [
  { id: 'unidades', etiqueta: '🚛 Unidades' },
  { id: 'empresas', etiqueta: '🏢 Empresas' },
  { id: 'planteles', etiqueta: '📍 Planteles' },
];

/** Catálogos: unidades, empresas de transporte y planteles. */
export function VistaCatalogos({ procesos }: { procesos: Proceso[] }) {
  const [seccion, setSeccion] = usePersistente<Seccion>('coc.catalogos.seccion', 'unidades');

  return (
    <>
      <div className="pestanas__lista" role="tablist">
        {SECCIONES.map((s) => (
          <button
            key={s.id}
            role="tab"
            aria-selected={seccion === s.id}
            className={`pestana ${seccion === s.id ? 'pestana--activa' : ''}`}
            onClick={() => setSeccion(s.id)}
          >
            {s.etiqueta}
          </button>
        ))}
      </div>
      {seccion === 'unidades' && <VistaUnidades procesos={procesos} />}
      {seccion === 'empresas' && <VistaEmpresas procesos={procesos} />}
      {seccion === 'planteles' && <VistaPlanteles procesos={procesos} />}
    </>
  );
}
