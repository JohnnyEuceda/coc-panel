import { pedir } from '../../shared/api/http';

export interface Unidad {
  id: number;
  placa: string;
  registro: string | null;
  tipo: { id: number; nombre: string };
  empresa: { id: number; nombre: string };
  proceso: { id: number; nombre: string; color: string };
  activo: boolean;
}

/** Acceso a la plataforma GPS (opcional). No aparece en el listado. */
export interface AccesoGps {
  plataforma: string;
  usuario: string;
  contrasena: string;
}

export interface DatosUnidad {
  placa: string;
  registro: string;
  tipoUnidadId: number;
  empresaId: number;
  procesoId: number;
  activo: boolean;
  gps: AccesoGps;
}

export const ACCESO_GPS_VACIO: AccesoGps = { plataforma: '', usuario: '', contrasena: '' };

const vacioANulo = (texto: string) => (texto.trim() === '' ? null : texto);

export const apiUnidades = {
  listar: () => pedir<Unidad[]>('/unidades'),
  cambiarActivo: (id: number, activo: boolean) =>
    pedir<void>(`/unidades/${id}/activo`, { metodo: 'PUT', cuerpo: { activo } }),

  /** Solo para el formulario de edición: trae la contraseña descifrada. */
  accesoGps: async (id: number): Promise<AccesoGps> => {
    const a = await pedir<{ plataforma: string | null; usuario: string | null; contrasena: string | null }>(
      `/unidades/${id}/acceso-gps`,
    );
    return { plataforma: a.plataforma ?? '', usuario: a.usuario ?? '', contrasena: a.contrasena ?? '' };
  },

  guardar: (id: number | null, d: DatosUnidad) => {
    const cuerpo = {
      ...d,
      registro: d.registro.trim() || null,
      gps: {
        plataforma: vacioANulo(d.gps.plataforma),
        usuario: vacioANulo(d.gps.usuario),
        contrasena: d.gps.contrasena === '' ? null : d.gps.contrasena,
      },
    };
    return id === null
      ? pedir<{ id: number }>('/unidades', { metodo: 'POST', cuerpo })
      : pedir<void>(`/unidades/${id}`, { metodo: 'PUT', cuerpo });
  },

  eliminar: (id: number) => pedir<void>(`/unidades/${id}`, { metodo: 'DELETE' }),
};
