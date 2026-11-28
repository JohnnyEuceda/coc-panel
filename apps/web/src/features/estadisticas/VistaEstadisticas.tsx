import { useEffect } from 'react';
import { usePersistente } from '../../shared/hooks/usePersistente';
import { useCarga } from '../../shared/hooks/useCarga';
import {
  IconoActividad,
  IconoAlerta,
  IconoCalendario,
  IconoViaje,
  TAM_ICONO,
} from '../../shared/ui/iconos';
import { apiEstadisticas, PERIODOS, type Periodo } from './api';
import { GraficoBarras } from './GraficoBarras';

const REFRESCO_MS = 30_000;

/** Panel de estadísticas: indicadores, viajes por proceso y tabla detallada. */
export function VistaEstadisticas() {
  const { datos, error, recargar } = useCarga(() => apiEstadisticas.resumen());
  const [periodo, setPeriodo] = usePersistente<Periodo>('coc.estadisticas.periodo', 'mes');

  useEffect(() => {
    const intervalo = window.setInterval(() => void recargar(), REFRESCO_MS);
    return () => window.clearInterval(intervalo);
  }, [recargar]);

  const etiquetaPeriodo = PERIODOS.find((p) => p.id === periodo)?.etiqueta ?? '';
  const t = datos?.totales;

  return (
    <>
      <div className="tarjeta__titulo">
        <p className="nota">Viajes contados por hora de salida, sin cancelados. Se actualiza cada 30 segundos.</p>
        <div className="segmentado" role="group" aria-label="Periodo">
          {PERIODOS.map((p) => (
            <button key={p.id} aria-pressed={periodo === p.id} onClick={() => setPeriodo(p.id)}>
              {p.etiqueta}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="error">{error}</p>}

      {t && (
        <div className="kpis">
          <article className="kpi">
            <span className="kpi__cabecera">
              <IconoViaje size={TAM_ICONO} /> En ruta ahora
            </span>
            <span className="kpi__valor">{t.enRuta}</span>
          </article>
          <article className={`kpi ${t.detenidos > 0 ? 'kpi--critico' : ''}`}>
            <span className="kpi__cabecera">
              <IconoAlerta size={TAM_ICONO} /> Detenidos ahora
            </span>
            <span className="kpi__valor">{t.detenidos}</span>
            <span className="kpi__nota">{t.detenidos > 0 ? 'Requiere seguimiento' : 'Sin detenciones'}</span>
          </article>
          <article className="kpi">
            <span className="kpi__cabecera">
              <IconoActividad size={TAM_ICONO} /> Viajes · {etiquetaPeriodo.toLowerCase()}
            </span>
            <span className="kpi__valor">{t[periodo]}</span>
          </article>
          <article className="kpi">
            <span className="kpi__cabecera">
              <IconoCalendario size={TAM_ICONO} /> Viajes · este año
            </span>
            <span className="kpi__valor">{t.anio}</span>
            <span className="kpi__nota">
              Hoy {t.hoy} · Semana {t.semana} · Mes {t.mes}
            </span>
          </article>
        </div>
      )}

      {datos && (
        <section className="tarjeta">
          <div className="tarjeta__titulo">
            <h2>Viajes por proceso · {etiquetaPeriodo.toLowerCase()}</h2>
          </div>
          <GraficoBarras
            unidad="viajes"
            datos={datos.porProceso.map((p) => ({ id: p.id, etiqueta: p.nombre, color: p.color, valor: p[periodo] }))}
          />
        </section>
      )}

      {datos && (
        <section className="tarjeta">
          <div className="tarjeta__titulo">
            <h2>Detalle por proceso</h2>
          </div>
          <div className="tabla-contenedor">
            <table className="tabla">
              <thead>
                <tr>
                  <th>Proceso</th>
                  <th className="num">En ruta</th>
                  <th className="num">Detenidos</th>
                  <th className="num">Hoy</th>
                  <th className="num">Semana</th>
                  <th className="num">Mes</th>
                  <th className="num">Año</th>
                </tr>
              </thead>
              <tbody>
                {datos.porProceso.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <span className="con-icono">
                        <span className="punto" style={{ background: p.color }} aria-hidden />
                        {p.nombre}
                      </span>
                    </td>
                    <td className="num">{p.enRuta}</td>
                    <td className={`num ${p.detenidos > 0 ? 'texto-peligro' : ''}`}>{p.detenidos}</td>
                    <td className="num">{p.hoy}</td>
                    <td className="num">{p.semana}</td>
                    <td className="num">{p.mes}</td>
                    <td className="num">{p.anio}</td>
                  </tr>
                ))}
              </tbody>
              {t && (
                <tfoot>
                  <tr>
                    <th>Total</th>
                    <th className="num">{t.enRuta}</th>
                    <th className="num">{t.detenidos}</th>
                    <th className="num">{t.hoy}</th>
                    <th className="num">{t.semana}</th>
                    <th className="num">{t.mes}</th>
                    <th className="num">{t.anio}</th>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </section>
      )}
    </>
  );
}
