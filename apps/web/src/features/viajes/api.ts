import { pedir } from '../../shared/api/http';
import type {
  ComentarioViaje,
  DatosViaje,
  FiltroHistorial,
  OpcionesViaje,
  PaginaHistorial,
  RespuestaViajes,
  ViajeEditable,
} from './tipos';

function query(parametros: Record<string, string | number | undefined>): string {
  const q = new URLSearchParams();
  for (const [clave, valor] of Object.entries(parametros)) {
    if (valor !== undefined && valor !== '') q.set(clave, String(valor));
  }
  return q.toString();
}

export const apiViajes = {
  listarEnRuta: (procesoIds: number[]) =>
    pedir<RespuestaViajes>(`/viajes?estado=EN_RUTA&procesoIds=${procesoIds.join(',')}`),

  historial: (f: FiltroHistorial, pagina: number, limite: number) =>
    pedir<PaginaHistorial>(
      `/viajes/historial?${query({
        procesoIds: f.procesoId,
        motoristaId: f.motoristaId,
        empresaId: f.empresaId,
        unidad: f.unidad.trim(),
        salidaDesde: f.salidaDesde,
        llegadaHasta: f.llegadaHasta,
        detenciones: f.detenciones,
        operadorId: f.operadorId,
        pagina,
        limite,
      })}`,
    ),

  obtener: (id: number) => pedir<ViajeEditable>(`/viajes/${id}`),

  registrar: (viaje: DatosViaje) => pedir<{ id: number }>('/viajes', { metodo: 'POST', cuerpo: viaje }),

  actualizar: (id: number, viaje: DatosViaje) => pedir<void>(`/viajes/${id}`, { metodo: 'PUT', cuerpo: viaje }),

  finalizar: (id: number, observacionFinal: string | null) =>
    pedir<void>(`/viajes/${id}/finalizar`, { metodo: 'POST', cuerpo: { observacionFinal } }),

  eliminar: (id: number) => pedir<void>(`/viajes/${id}`, { metodo: 'DELETE' }),

  comentarios: (id: number) => pedir<ComentarioViaje[]>(`/viajes/${id}/comentarios`),

  agregarComentario: (id: number, texto: string) =>
    pedir<ComentarioViaje>(`/viajes/${id}/comentarios`, { metodo: 'POST', cuerpo: { texto } }),

  /** Opciones válidas para un proceso. Al editar, se incluyen los valores actuales. */
  opciones: (procesoId: number, incluir: Partial<Record<'motoristaId' | 'unidadId' | 'origenId' | 'destinoId', number>> = {}) =>
    pedir<OpcionesViaje>(`/catalogos/viaje?${query({ procesoId, ...incluir })}`),
};
