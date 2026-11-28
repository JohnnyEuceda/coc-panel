import type { Consultor } from '../../../shared/infraestructura/db/BaseDeDatos';
import type {
  Catalogos,
  OpcionMotorista,
  OpcionUbicacion,
  OpcionUnidad,
  RepositorioCatalogos,
} from '../dominio/Catalogos';

export class RepositorioCatalogosPg implements RepositorioCatalogos {
  constructor(private readonly db: Consultor) {}

  async obtener(): Promise<Catalogos> {
    const [motoristas, unidades, ubicaciones] = await Promise.all([
      this.db.consultar<OpcionMotorista>(`
        SELECT m.id, m.nombre, p.nombre AS proveedor
        FROM motorista m JOIN proveedor p ON p.id = m.proveedor_id
        WHERE m.activo ORDER BY m.nombre`),
      this.db.consultar<OpcionUnidad>(`
        SELECT u.id, u.placa, t.nombre AS tipo, p.nombre AS proveedor
        FROM unidad u
        JOIN tipo_unidad t ON t.id = u.tipo_unidad_id
        JOIN proveedor p   ON p.id = u.proveedor_id
        WHERE u.activo ORDER BY u.placa`),
      this.db.consultar<OpcionUbicacion>(`
        SELECT u.id, u.nombre, t.nombre AS tipo
        FROM ubicacion u JOIN tipo_ubicacion t ON t.id = u.tipo_ubicacion_id
        WHERE u.activo ORDER BY t.nombre, u.nombre`),
    ]);
    return { motoristas, unidades, ubicaciones };
  }
}
