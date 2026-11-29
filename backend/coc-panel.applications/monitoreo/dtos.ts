import { z } from 'zod';
import { listaIds } from '../comun/esquemas';

/** DTO del latido: procesos que el operador tiene en su pestaña de Monitoreo. */
export const esquemaLatido = z.object({ procesoIds: listaIds });
