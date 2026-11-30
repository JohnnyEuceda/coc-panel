import { pedir } from '../../shared/api/http';

export interface Motorista {
  id: number;
  nombre1: string;
  nombre2: string | null;
  apellido1: string;
  apellido2: string | null;
  nombreCompleto: string;
  dni: string;
  telefono: string;
  empresa: { id: number; nombre: string };
  procesoIds: number[];
  activo: boolean;
  /** Notas libres del equipo sobre el motorista. */
  comentarios: string | null;
  /** null = no está en lista negra */
  bloqueo: { id: number; motivo: string; bloqueadoEn: string } | null;
}

export interface DatosMotorista {
  nombre1: string;
  nombre2: string | null;
  apellido1: string;
  apellido2: string | null;
  dni: string;
  telefono: string;
  empresaId: number;
  procesoIds: number[];
  activo: boolean;
  comentarios: string | null;
}

export interface RegistroBloqueo {
  id: number;
  motivo: string;
  bloqueadoEn: string;
  levantadoEn: string | null;
  notaLevantamiento: string | null;
}

export const apiMotoristas = {
  listar: () => pedir<Motorista[]>('/motoristas'),
  crear: (d: DatosMotorista) => pedir<{ id: number }>('/motoristas', { metodo: 'POST', cuerpo: d }),
  actualizar: (id: number, d: DatosMotorista) => pedir<void>(`/motoristas/${id}`, { metodo: 'PUT', cuerpo: d }),
  eliminar: (id: number) => pedir<void>(`/motoristas/${id}`, { metodo: 'DELETE' }),
  cambiarActivo: (id: number, activo: boolean) =>
    pedir<void>(`/motoristas/${id}/activo`, { metodo: 'PUT', cuerpo: { activo } }),
  ponerEnListaNegra: (id: number, motivo: string) =>
    pedir<void>(`/motoristas/${id}/lista-negra`, { metodo: 'POST', cuerpo: { motivo } }),
  quitarDeListaNegra: (id: number, nota: string | null) =>
    pedir<void>(`/motoristas/${id}/lista-negra/levantar`, { metodo: 'POST', cuerpo: { nota } }),
  historialListaNegra: (id: number) => pedir<RegistroBloqueo[]>(`/motoristas/${id}/lista-negra`),
};
