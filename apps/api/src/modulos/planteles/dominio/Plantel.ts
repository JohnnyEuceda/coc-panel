import { DatosInvalidos } from '../../../shared/dominio/errores';
import { textoOpcional, textoRequerido } from '../../../shared/dominio/validacion';

export const ROLES_PLANTEL = ['ORIGEN', 'DESTINO'] as const;
export type RolPlantel = (typeof ROLES_PLANTEL)[number];

/** En qué procesos participa el plantel y como qué (origen y/o destino). */
export interface RolEnProceso {
  readonly procesoId: number;
  readonly rol: RolPlantel;
}

/** Plantel (ubicación): granja, CD, planta, cliente, bodega externa, OPL... */
export interface Plantel {
  readonly id: number;
  readonly nombre: string;
  readonly tipo: { id: number; nombre: string } | null;
  readonly latitud: number | null;
  readonly longitud: number | null;
  readonly enlaceMapa: string | null;
  readonly comentarios: string | null;
  readonly activo: boolean;
  readonly roles: RolEnProceso[];
}

export interface DatosPlantel {
  readonly nombre: string;
  readonly tipoPlantelId: number;
  readonly latitud: number | null;
  readonly longitud: number | null;
  readonly enlaceMapa: string | null;
  readonly comentarios: string | null;
  readonly activo: boolean;
  readonly roles: readonly RolEnProceso[];
}

/**
 * Reglas del plantel:
 *  - nombre y tipo obligatorios;
 *  - debe ser origen o destino de al menos un proceso (se quitan duplicados);
 *  - latitud y longitud van juntas y dentro de rango;
 *  - el enlace del mapa debe empezar con http:// o https://.
 */
export function normalizarPlantel(d: DatosPlantel): DatosPlantel {
  const vistos = new Map<string, RolEnProceso>();
  for (const r of d.roles) vistos.set(`${r.procesoId}:${r.rol}`, { procesoId: r.procesoId, rol: r.rol });
  const roles = [...vistos.values()].sort((a, b) => a.procesoId - b.procesoId || a.rol.localeCompare(b.rol));
  if (roles.length === 0) {
    throw new DatosInvalidos('Marca al menos una casilla: el plantel debe ser origen o destino de algún proceso.');
  }

  const { latitud, longitud } = d;
  if ((latitud === null) !== (longitud === null)) {
    throw new DatosInvalidos('Escribe latitud y longitud juntas (o deja las dos vacías).');
  }
  if (latitud !== null && (latitud < -90 || latitud > 90)) {
    throw new DatosInvalidos('La latitud debe estar entre -90 y 90.');
  }
  if (longitud !== null && (longitud < -180 || longitud > 180)) {
    throw new DatosInvalidos('La longitud debe estar entre -180 y 180.');
  }

  const enlaceMapa = textoOpcional(d.enlaceMapa, 'El enlace del mapa', 500);
  if (enlaceMapa && !/^https?:\/\//i.test(enlaceMapa)) {
    throw new DatosInvalidos('El enlace del mapa debe empezar con http:// o https://');
  }

  return {
    nombre: textoRequerido(d.nombre, 'El nombre del plantel', 120),
    tipoPlantelId: d.tipoPlantelId,
    latitud,
    longitud,
    enlaceMapa,
    comentarios: textoOpcional(d.comentarios, 'Los comentarios', 1000),
    activo: d.activo,
    roles,
  };
}

export interface RepositorioPlanteles {
  listar(): Promise<Plantel[]>;
  crear(datos: DatosPlantel): Promise<number>;
  actualizar(id: number, datos: DatosPlantel): Promise<boolean>;
  eliminar(id: number): Promise<boolean>;
}
