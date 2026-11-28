import type { Consultor } from '../../../shared/infraestructura/db/BaseDeDatos';
import type { Proceso } from '../dominio/Proceso';
import type { RepositorioProcesos } from '../dominio/RepositorioProcesos';

interface FilaProceso {
  id: number;
  codigo: string;
  nombre: string;
  color: string;
  plantilla_bitacora: string | null;
  orden: number;
  grupo_id: number | null;
  grupo_codigo: string | null;
  grupo_nombre: string | null;
}

export class RepositorioProcesosPg implements RepositorioProcesos {
  constructor(private readonly db: Consultor) {}

  async listarActivos(): Promise<Proceso[]> {
    const filas = await this.db.consultar<FilaProceso>(`
      SELECT p.id, p.codigo, p.nombre, p.color, p.plantilla_bitacora, p.orden,
             g.id AS grupo_id, g.codigo AS grupo_codigo, g.nombre AS grupo_nombre
      FROM proceso p
      LEFT JOIN grupo_informe g ON g.id = p.grupo_informe_id
      WHERE p.activo
      ORDER BY g.orden NULLS LAST, p.orden, p.nombre`);

    return filas.map((f) => ({
      id: f.id,
      codigo: f.codigo,
      nombre: f.nombre,
      color: f.color,
      plantillaBitacora: f.plantilla_bitacora,
      orden: f.orden,
      grupo:
        f.grupo_id === null
          ? null
          : { id: f.grupo_id, codigo: f.grupo_codigo ?? '', nombre: f.grupo_nombre ?? '' },
    }));
  }
}
