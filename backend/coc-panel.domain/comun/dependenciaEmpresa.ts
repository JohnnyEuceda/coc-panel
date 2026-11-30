import { Conflicto } from './errores';

/**
 * Regla de negocio: motoristas y unidades dependen de su empresa de transporte.
 *  - Si la empresa se DESACTIVA, todos sus motoristas y unidades quedan inactivos.
 *  - Al REACTIVAR la empresa, NO se reactivan solos: se activan uno por uno.
 *  - No se puede activar un motorista o unidad mientras su empresa esté inactiva.
 */
export function debeDesactivarDependientes(empresaActivaAntes: boolean, empresaActivaAhora: boolean): boolean {
  return empresaActivaAntes && !empresaActivaAhora;
}

export function validarActivoConEmpresa(activo: boolean, empresaActiva: boolean, que: 'El motorista' | 'La unidad'): void {
  if (activo && !empresaActiva) {
    throw new Conflicto(`${que} no se puede activar porque su empresa está inactiva. Activa primero la empresa.`);
  }
}
