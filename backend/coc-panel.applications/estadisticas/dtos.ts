import { z } from 'zod';
import { PERIODOS } from '../../coc-panel.domain/estadisticas/Estadisticas';

/** DTO de consulta: ?periodo=hoy|semana|mes|anio&mio=true|false */
export const esquemaConsultaEstadisticas = z
  .object({
    periodo: z.enum(PERIODOS).default('mes'),
    mio: z.enum(['true', 'false']).default('false'),
  })
  .transform((q) => ({ periodo: q.periodo, mio: q.mio === 'true' }));
