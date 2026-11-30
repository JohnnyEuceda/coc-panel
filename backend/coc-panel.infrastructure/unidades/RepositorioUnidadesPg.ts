import type { Cifrador } from '../../coc-panel.applications/comun/Cifrador';
import type { BaseDeDatos } from '../persistencia/BaseDeDatos';
import type { AccesoGps, DatosUnidad, Unidad } from '../../coc-panel.domain/unidades/Unidad';
import type { ConsultaEmpresasUnidad, RepositorioUnidades } from '../../coc-panel.applications/unidades/contratos';

/**
 * Las credenciales GPS se guardan aquí (infraestructura): la contraseña se
 * cifra al escribir y se descifra solo al pedir el acceso de UNA unidad.
 * El listado nunca devuelve credenciales.
 */
export class RepositorioUnidadesPg implements RepositorioUnidades {
  constructor(
    private readonly db: BaseDeDatos,
    private readonly cifrador: Cifrador,
  ) {}

  listar(): Promise<Unidad[]> {
    return this.db.consultar<Unidad>(`
      SELECT u.id, u.placa, u.numero_registro AS registro, u.activo,
             json_build_object('id', t.id, 'nombre', t.nombre) AS tipo,
             json_build_object('id', e.id, 'nombre', e.nombre) AS empresa,
             json_build_object('id', p.id, 'nombre', p.nombre, 'color', p.color) AS proceso
      FROM unidad u
      JOIN tipo_unidad t ON t.id = u.tipo_unidad_id
      JOIN empresa e     ON e.id = u.empresa_id
      JOIN proceso p     ON p.id = u.proceso_id
      ORDER BY u.placa`);
  }
  async empresaDe(id: number): Promise<number | null> {
    const [fila] = await this.db.consultar<{ empresa_id: number }>('SELECT empresa_id FROM unidad WHERE id = $1', [id]);
    return fila ? fila.empresa_id : null;
  }

  async cambiarActivo(id: number, activo: boolean): Promise<boolean> {
    return (await this.db.consultar('UPDATE unidad SET activo = $2 WHERE id = $1 RETURNING id', [id, activo])).length > 0;
  }


  async obtenerAccesoGps(id: number): Promise<AccesoGps | null> {
    const [fila] = await this.db.consultar<{ plataforma: string | null; usuario: string | null; cifrada: string | null }>(
      `SELECT gps_plataforma AS plataforma, gps_usuario AS usuario, gps_contrasena_cifrada AS cifrada
       FROM unidad WHERE id = $1`,
      [id],
    );
    if (!fila) return null;
    return {
      plataforma: fila.plataforma,
      usuario: fila.usuario,
      contrasena: fila.cifrada ? this.cifrador.descifrar(fila.cifrada) : null,
    };
  }

  async crear(d: DatosUnidad): Promise<number> {
    const [fila] = await this.db.consultar<{ id: number }>(
      `INSERT INTO unidad (placa, numero_registro, tipo_unidad_id, empresa_id, proceso_id, activo,
                          gps_plataforma, gps_usuario, gps_contrasena_cifrada)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING id`,
      [d.placa, d.registro, d.tipoUnidadId, d.empresaId, d.procesoId, d.activo, ...this.gps(d)],
    );
    return fila!.id;
  }

  async actualizar(id: number, d: DatosUnidad): Promise<boolean> {
    const filas = await this.db.consultar(
      `UPDATE unidad
          SET placa = $2, numero_registro = $3, tipo_unidad_id = $4, empresa_id = $5, proceso_id = $6, activo = $7,
              gps_plataforma = $8, gps_usuario = $9, gps_contrasena_cifrada = $10
        WHERE id = $1 RETURNING id`,
      [id, d.placa, d.registro, d.tipoUnidadId, d.empresaId, d.procesoId, d.activo, ...this.gps(d)],
    );
    return filas.length > 0;
  }

  async eliminar(id: number): Promise<boolean> {
    return (await this.db.consultar('DELETE FROM unidad WHERE id = $1 RETURNING id', [id])).length > 0;
  }

  private gps(d: DatosUnidad): [string | null, string | null, string | null] {
    return [d.gps.plataforma, d.gps.usuario, d.gps.contrasena ? this.cifrador.cifrar(d.gps.contrasena) : null];
  }
}

export class ConsultaEmpresasUnidadPg implements ConsultaEmpresasUnidad {
  constructor(private readonly db: BaseDeDatos) {}

  async estaActiva(empresaId: number): Promise<boolean> {
    const [fila] = await this.db.consultar<{ activo: boolean }>('SELECT activo FROM empresa WHERE id = $1', [empresaId]);
    return fila?.activo === true;
  }

  async procesosDe(empresaId: number): Promise<number[] | null> {
    const [fila] = await this.db.consultar<{ procesos: number[] }>(
      `SELECT COALESCE((SELECT array_agg(proceso_id) FROM empresa_proceso WHERE empresa_id = e.id), '{}') AS procesos
       FROM empresa e WHERE e.id = $1`,
      [empresaId],
    );
    return fila ? fila.procesos : null;
  }
}
